import { BadRequestException, Body, Controller, Get, Post, UnauthorizedException } from "@nestjs/common";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../../database/db.js";
import { userAccounts } from "../../database/schema/02-identity.js";
import { mfaRecoveryCodes } from "../../database/schema/10-mfa.js";
import { MfaService } from "./mfa.service.js";
import { CurrentUser } from "./decorators/current-user.decorator.js";

@Controller("auth/mfa/manage")
export class MfaController {
  constructor(private mfa: MfaService) {}

  @Get("status")
  async status(@CurrentUser() u: any) {
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.id, u.sub)).limit(1);
    if (!user) throw new UnauthorizedException();
    const remaining = await db
      .select({ id: mfaRecoveryCodes.id })
      .from(mfaRecoveryCodes)
      .where(and(eq(mfaRecoveryCodes.userId, u.sub), isNull(mfaRecoveryCodes.usedAt)));
    return { mfaEnabled: user.mfaEnabled, recoveryCodesRemaining: remaining.length };
  }

  @Post("enrol")
  async enrol(@CurrentUser() u: any) {
    const user = await db.select().from(userAccounts).where(eq(userAccounts.id, u.sub)).limit(1);
    if (user.length === 0) throw new UnauthorizedException();
    const { secret, otpauthUrl } = this.mfa.generateSecret(user[0].contactEmail ?? user[0].id);
    await db.update(userAccounts).set({ mfaSecret: secret }).where(eq(userAccounts.id, user[0].id));
    return { otpauthUrl, secret }; // user scans; not yet enabled until /enable verifies
  }

  @Post("enable")
  async enable(@Body() body: { code: string }, @CurrentUser() u: any) {
    const [user] = await db.select().from(userAccounts).where(eq(userAccounts.id, u.sub)).limit(1);
    if (!user?.mfaSecret) throw new BadRequestException("call /enrol first");
    if (!(await this.mfa.verify(body.code, user.mfaSecret))) throw new BadRequestException("invalid code");
    await db.update(userAccounts).set({ mfaEnabled: true }).where(eq(userAccounts.id, user.id));
    const { plaintext, hashes } = this.mfa.generateRecoveryCodes(8);
    await db.delete(mfaRecoveryCodes).where(eq(mfaRecoveryCodes.userId, user.id));
    await db.insert(mfaRecoveryCodes).values(hashes.map((h) => ({ userId: user.id, codeHash: h })));
    return { mfaEnabled: true, recoveryCodes: plaintext }; // shown once
  }

  @Post("recovery")
  async recovery(@Body() body: { code: string }, @CurrentUser() u: any) {
    // Verify + consume a one-time recovery code (for use in place of TOTP).
    const hash = this.mfa.hashRecoveryCode(body.code);
    const [row] = await db.select().from(mfaRecoveryCodes).where(and(eq(mfaRecoveryCodes.userId, u.sub), eq(mfaRecoveryCodes.codeHash, hash))).limit(1);
    if (!row || row.usedAt) throw new BadRequestException("invalid or used recovery code");
    await db.update(mfaRecoveryCodes).set({ usedAt: new Date() }).where(eq(mfaRecoveryCodes.id, row.id));
    return { consumed: true };
  }
}
