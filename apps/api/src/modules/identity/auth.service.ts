import { Injectable, UnauthorizedException, ForbiddenException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { eq } from "drizzle-orm";
import * as argon2 from "argon2";
import { db } from "../../database/db.js";
import { userAccounts } from "../../database/schema/02-identity.js";
import { MfaService } from "./mfa.service.js";

const PRIVILEGED_ROLES = new Set(["platform_admin", "org_admin"]);

// Demo/dev convenience only: privileged roles may sign in without MFA when the
// environment is not production. Never enable this explicitly in production.
const DEV_MFA_BYPASS =
  process.env.ALLOW_DEV_MFA_BYPASS === "true" || process.env.NODE_ENV !== "production";

@Injectable()
export class AuthService {
  constructor(private jwt: JwtService, private mfa: MfaService) {}

  async login(email: string, password: string) {
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.contactEmail, email)).limit(1);
    // Uniform failure (no account enumeration).
    if (!user || !user.passwordHash || user.accountStatus !== "active") {
      throw new UnauthorizedException("invalid credentials");
    }
    // Lockout check.
    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) throw new UnauthorizedException("invalid credentials");
    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok) {
      const failed = (user.failedLoginCount ?? 0) + 1;
      const lockedUntil = failed >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : user.lockedUntil ?? null;
      await db.update(userAccounts).set({ failedLoginCount: failed, lockedUntil }).where(eq(userAccounts.id, user.id));
      throw new UnauthorizedException("invalid credentials");
    }
    // success: reset failure counter
    await db.update(userAccounts).set({ failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() }).where(eq(userAccounts.id, user.id));

    if (user.mfaEnabled || (PRIVILEGED_ROLES.has(user.role) && !DEV_MFA_BYPASS)) {
      // Privileged roles must have MFA enrolled in production; never silently skip.
      if (!user.mfaEnabled) throw new ForbiddenException("mfa enrolment required for this role");
      const mfaToken = this.jwt.sign({ sub: user.id, purpose: "mfa" }, { expiresIn: "5m" });
      return { mfaRequired: true, mfaToken };
    }

    return this.issueTokens(user);
  }

  async verifyMfa(mfaToken: string, code: string) {
    let payload: { sub: string; purpose: string };
    try {
      payload = this.jwt.verify(mfaToken);
    } catch {
      throw new UnauthorizedException("invalid or expired mfa token");
    }
    if (payload.purpose !== "mfa") throw new UnauthorizedException("invalid mfa token");
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.id, payload.sub)).limit(1);
    if (!user) throw new UnauthorizedException("invalid mfa token");
    // MFA secret is stored on user row in a column added later; for now accept a stub column check.
    const secret = (user as { mfaSecret?: string | null }).mfaSecret ?? null;
    if (!secret || !this.mfa.verify(code, secret)) throw new UnauthorizedException("invalid mfa code");
    return this.issueTokens(user);
  }

  private issueTokens(user: typeof userAccounts.$inferSelect) {
    const payload = {
      sub: user.id,
      orgId: user.orgId ?? null,
      roles: [user.role],
      siteIds: user.siteAssignments ?? [],
      mfaComplete: user.mfaEnabled,
    };
    const accessToken = this.jwt.sign(payload, { expiresIn: "15m" });
    const refreshToken = this.jwt.sign({ sub: user.id, purpose: "refresh" }, { expiresIn: "14d" });
    return { accessToken, refreshToken, user: { id: user.id, orgId: user.orgId, role: user.role } };
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string; purpose: string };
    try {
      payload = this.jwt.verify(refreshToken);
    } catch {
      throw new UnauthorizedException("invalid refresh token");
    }
    if (payload.purpose !== "refresh") throw new UnauthorizedException("invalid refresh token");
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.id, payload.sub)).limit(1);
    if (!user || user.accountStatus !== "active") throw new UnauthorizedException("invalid refresh token");
    // Session revocation: reject tokens issued before sessions were revoked.
    const iat = (payload as { iat?: number }).iat;
    const iatMs = typeof iat === "number" ? iat * 1000 : 0;
    const revokedAt = user.sessionsRevokedAt ? new Date(user.sessionsRevokedAt).getTime() : 0;
    if (revokedAt && iatMs < revokedAt) throw new UnauthorizedException("session revoked");
    return this.issueTokens(user);
  }
}
