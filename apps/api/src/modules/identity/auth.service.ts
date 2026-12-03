import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { eq } from "drizzle-orm";
import * as argon2 from "argon2";
import { db } from "../../database/db.js";
import { userAccounts } from "../../database/schema/02-identity.js";
import { mfaRecoveryCodes } from "../../database/schema/10-mfa.js";
import { AuditService } from "../audit/audit.service.js";
import { MfaService } from "./mfa.service.js";

const PRIVILEGED_ROLES = new Set(["platform_admin", "org_admin"]);
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
const ACCESS_TTL_SECONDS = Number(process.env.ACCESS_TOKEN_TTL_MINUTES ?? 15) * 60;
const REFRESH_TTL_SECONDS = Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 14) * 24 * 60 * 60;

// Demo/dev convenience only. Production always requires MFA enrolment for
// privileged roles, regardless of this flag.
const DEV_MFA_BYPASS =
  process.env.NODE_ENV !== "production" && process.env.ALLOW_DEV_MFA_BYPASS !== "false";

@Injectable()
export class AuthService {
  constructor(
    private jwt: JwtService,
    private mfa: MfaService,
    private audit: AuditService,
  ) {}

  async login(email: string, password: string) {
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.contactEmail, email)).limit(1);
    // Uniform failure (no account enumeration).
    if (!user || !user.passwordHash || user.accountStatus !== "active") {
      await this.recordLogin(user, false, "invalid_credentials");
      throw new UnauthorizedException("invalid credentials");
    }
    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      await this.recordLogin(user, false, "account_locked");
      throw new UnauthorizedException("invalid credentials");
    }

    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok) {
      const failedLoginCount = user.failedLoginCount + 1;
      const lockedUntil =
        failedLoginCount >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null;
      await db
        .update(userAccounts)
        .set({ failedLoginCount, lockedUntil, updatedAt: new Date() })
        .where(eq(userAccounts.id, user.id));
      await this.recordLogin(user, false, lockedUntil ? "account_locked" : "invalid_credentials");
      throw new UnauthorizedException("invalid credentials");
    }

    await db
      .update(userAccounts)
      .set({ failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(userAccounts.id, user.id));
    await this.recordLogin(user, true);

    if (user.mfaEnabled) {
      return { mfaRequired: true, mfaToken: this.signPurpose(user.id, "mfa", 5 * 60) };
    }

    if (PRIVILEGED_ROLES.has(user.role) && !DEV_MFA_BYPASS) {
      // First sign-in for a privileged account: issue a short-lived token that
      // may only be used to enrol, never to call the API.
      return { mfaEnrolmentRequired: true, enrolToken: this.signPurpose(user.id, "mfa_enrol", 10 * 60) };
    }

    return this.issueTokens(user);
  }

  async verifyMfa(mfaToken: string, code: string) {
    const payload = this.verifyPurpose(mfaToken, "mfa");
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.id, payload.sub)).limit(1);
    if (!user || user.accountStatus !== "active") throw new UnauthorizedException("invalid mfa token");
    if (!user.mfaSecret || !(await this.mfa.verify(code, user.mfaSecret))) {
      await this.recordLogin(user, false, "invalid_mfa_code");
      throw new UnauthorizedException("invalid mfa code");
    }
    await this.markLogin(user.id);
    await this.recordLogin(user, true);
    return this.issueTokens(user);
  }

  async verifyRecovery(mfaToken: string, code: string) {
    const payload = this.verifyPurpose(mfaToken, "mfa");
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.id, payload.sub)).limit(1);
    if (!user || user.accountStatus !== "active") throw new UnauthorizedException("invalid mfa token");

    const hash = this.mfa.hashRecoveryCode(code.trim());
    const [row] = await db
      .select()
      .from(mfaRecoveryCodes)
      .where(eq(mfaRecoveryCodes.userId, user.id))
      .limit(20)
      .then((rows) => rows.filter((candidate) => candidate.codeHash === hash && !candidate.usedAt));
    if (!row) throw new UnauthorizedException("invalid or used recovery code");

    await db.update(mfaRecoveryCodes).set({ usedAt: new Date() }).where(eq(mfaRecoveryCodes.id, row.id));
    await this.markLogin(user.id);
    await this.recordLogin(user, true);
    return this.issueTokens(user);
  }

  async enrolMfa(enrolToken: string) {
    const payload = this.verifyPurpose(enrolToken, "mfa_enrol");
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.id, payload.sub)).limit(1);
    if (!user || user.accountStatus !== "active") throw new UnauthorizedException("invalid enrolment token");
    if (user.mfaEnabled) throw new BadRequestException("MFA is already enabled for this account");

    const { secret, otpauthUrl } = this.mfa.generateSecret(user.contactEmail ?? user.id);
    await db.update(userAccounts).set({ mfaSecret: secret, updatedAt: new Date() }).where(eq(userAccounts.id, user.id));
    return { otpauthUrl, secret };
  }

  async activateMfa(enrolToken: string, code: string) {
    const payload = this.verifyPurpose(enrolToken, "mfa_enrol");
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.id, payload.sub)).limit(1);
    if (!user || user.accountStatus !== "active") throw new UnauthorizedException("invalid enrolment token");
    if (user.mfaEnabled) throw new BadRequestException("MFA is already enabled for this account");
    if (!user.mfaSecret) throw new BadRequestException("start enrolment first");
    if (!(await this.mfa.verify(code, user.mfaSecret))) throw new BadRequestException("invalid authenticator code");

    const { plaintext, hashes } = this.mfa.generateRecoveryCodes(8);
    await db.transaction(async (tx) => {
      await tx.update(userAccounts).set({ mfaEnabled: true, updatedAt: new Date() }).where(eq(userAccounts.id, user.id));
      await tx.delete(mfaRecoveryCodes).where(eq(mfaRecoveryCodes.userId, user.id));
      await tx.insert(mfaRecoveryCodes).values(hashes.map((hash) => ({ userId: user.id, codeHash: hash })));
    });
    await this.audit.log({
      orgId: user.orgId,
      actorId: user.id,
      action: "auth.mfa.activate",
      objectType: "user_account",
      objectId: user.id,
    });
    return { ...this.issueTokens(user), recoveryCodes: plaintext };
  }

  async refresh(refreshToken: string) {
    const payload = this.verifyPurpose(refreshToken, "refresh");
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.id, payload.sub)).limit(1);
    if (!user || user.accountStatus !== "active") throw new UnauthorizedException("invalid refresh token");
    if (user.sessionsRevokedAt && payload.iat !== undefined && payload.iat * 1000 < user.sessionsRevokedAt.getTime()) {
      throw new UnauthorizedException("session revoked");
    }
    return this.issueTokens(user);
  }

  async logout(userId: string, orgId: string | null = null) {
    await db
      .update(userAccounts)
      .set({ sessionsRevokedAt: new Date(), updatedAt: new Date() })
      .where(eq(userAccounts.id, userId));
    await this.audit.log({
      orgId,
      actorId: userId,
      action: "auth.logout",
      objectType: "user_account",
      objectId: userId,
    });
  }

  /**
   * Revoke the session that a refresh token belongs to. Invalid or expired
   * tokens are ignored so that sign-out always succeeds and clears the cookie.
   */
  async logoutWithRefresh(refreshToken: string | undefined) {
    if (!refreshToken) return;
    try {
      const payload = this.verifyPurpose(refreshToken, "refresh");
      const [user] = await db.select().from(userAccounts).where(eq(userAccounts.id, payload.sub)).limit(1);
      await this.logout(payload.sub, user?.orgId ?? null);
    } catch {
      // Already invalid: nothing to revoke.
    }
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.id, userId)).limit(1);
    if (!user || !user.passwordHash || user.accountStatus !== "active") {
      throw new UnauthorizedException("account is not available");
    }
    if (!(await argon2.verify(user.passwordHash, currentPassword))) {
      throw new UnauthorizedException("current password is incorrect");
    }
    if (currentPassword === newPassword) {
      throw new BadRequestException("the new password must differ from the current password");
    }
    const passwordHash = await argon2.hash(newPassword);
    await db
      .update(userAccounts)
      .set({ passwordHash, sessionsRevokedAt: new Date(), updatedAt: new Date() })
      .where(eq(userAccounts.id, userId));
    await this.audit.log({
      orgId: user.orgId,
      actorId: userId,
      action: "auth.password.change",
      objectType: "user_account",
      objectId: userId,
    });
  }

  private issueTokens(user: typeof userAccounts.$inferSelect) {
    const payload = {
      sub: user.id,
      orgId: user.orgId ?? null,
      roles: [user.role],
      siteIds: user.siteAssignments ?? [],
      mfaComplete: user.mfaEnabled,
    };
    const accessToken = this.jwt.sign(payload, { expiresIn: ACCESS_TTL_SECONDS });
    const refreshToken = this.jwt.sign({ sub: user.id, purpose: "refresh" }, { expiresIn: REFRESH_TTL_SECONDS });
    return { accessToken, refreshToken, user: { id: user.id, orgId: user.orgId, role: user.role } };
  }

  private signPurpose(userId: string, purpose: string, expiresInSeconds: number): string {
    return this.jwt.sign({ sub: userId, purpose }, { expiresIn: expiresInSeconds });
  }

  private verifyPurpose(token: string, purpose: string): { sub: string; purpose: string; iat?: number } {
    let payload: { sub?: string; purpose?: string; iat?: number };
    try {
      payload = this.jwt.verify(token);
    } catch {
      throw new UnauthorizedException(`invalid or expired ${purpose} token`);
    }
    if (!payload?.sub || payload.purpose !== purpose) throw new UnauthorizedException(`invalid ${purpose} token`);
    return payload as { sub: string; purpose: string; iat?: number };
  }

  private async markLogin(userId: string) {
    await db
      .update(userAccounts)
      .set({ failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(userAccounts.id, userId));
  }

  private async recordLogin(
    user: typeof userAccounts.$inferSelect | undefined,
    success: boolean,
    failureReason?: string,
  ) {
    await this.audit.log({
      orgId: user?.orgId ?? null,
      actorId: user?.id ?? null,
      action: "auth.login",
      objectType: "user_account",
      objectId: user?.id ?? null,
      success,
      failureReason: failureReason ?? null,
    });
  }
}
