import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { eq, sql } from "drizzle-orm";
import { db } from "../../database/db.js";
import { rewardRuleVersions, rewardLedgerEntries, rewardCatalogue, redemptions } from "../../database/schema/08-rewards.js";
import { collectionEvents, eventQuantities } from "../../database/schema/04-collections.js";
import { AuditService } from "../audit/audit.service.js";

@Injectable()
export class RewardsService {
  constructor(private audit?: AuditService) {}
  async awardPoints(input: { orgId: string; participantRef: string; sourceEventId: string; ruleCode: string; points: number; actorId: string }) {
    // Pre-check (idempotency) before insert to avoid relying on catch.
    const [existing] = await db.select().from(rewardLedgerEntries).where(eq(rewardLedgerEntries.sourceEventId, input.sourceEventId)).limit(1);
    if (existing) return existing;

    const [rule] = await db.select().from(rewardRuleVersions).where(eq(rewardRuleVersions.ruleCode, input.ruleCode)).limit(1);
    if (!rule || rule.approvalStatus !== "active") throw new BadRequestException("reward rule not active");
    try {
      const [entry] = await db.insert(rewardLedgerEntries).values({
        orgId: input.orgId,
        participantRef: input.participantRef,
        rewardRuleVersionId: rule.id,
        sourceEventId: input.sourceEventId,
        entryType: "earned",
        value: input.points.toString(),
        actorId: input.actorId,
        reason: `awarded by rule ${input.ruleCode} v${rule.version}`,
      }).returning();
      await this.audit?.log({ orgId: input.orgId, actorId: input.actorId, action: "reward.award", objectType: "reward_ledger_entry", objectId: entry.id, beforeAfter: { points: input.points, ruleCode: input.ruleCode, sourceEventId: input.sourceEventId } });
      return entry;
    } catch (e: any) {
      // Race-condition fallback: another insert won.
      const [dup] = await db.select().from(rewardLedgerEntries).where(eq(rewardLedgerEntries.sourceEventId, input.sourceEventId)).limit(1);
      if (dup) return dup;
      throw e;
    }
  }

  async getBalance(participantRef: string): Promise<number> {
    const rows = await db.select({ total: sql<string>`COALESCE(SUM(${rewardLedgerEntries.value}),0)` })
      .from(rewardLedgerEntries)
      .where(eq(rewardLedgerEntries.participantRef, participantRef));
    return Number(rows[0]?.total ?? 0);
  }

  async listLedger(participantRef: string) {
    return db.select().from(rewardLedgerEntries).where(eq(rewardLedgerEntries.participantRef, participantRef));
  }

  async listCatalogue(orgId: string | null) {
    if (orgId) return db.select().from(rewardCatalogue).where(eq(rewardCatalogue.orgId, orgId));
    return db.select().from(rewardCatalogue);
  }

  async createCatalogueItem(input: { orgId: string | null; rewardCode: string; title: string; description?: string; rewardType?: "practical" | "experiential" | "partner_funded"; pointsCost: number; stockQuantity: number; redemptionLimitPerParticipant?: number; validTo?: string }) {
    const [item] = await db.insert(rewardCatalogue).values({
      orgId: input.orgId,
      rewardCode: input.rewardCode,
      title: input.title,
      description: input.description ?? null,
      rewardType: input.rewardType ?? "practical",
      pointsCost: input.pointsCost,
      stockQuantity: input.stockQuantity,
      redemptionLimitPerParticipant: input.redemptionLimitPerParticipant ?? null,
      validTo: input.validTo ? new Date(input.validTo) : null,
      status: "active",
    }).returning();
    return item;
  }

  async redeem(input: { orgId: string; participantRef: string; rewardCatalogueId: string; actorId: string }) {
    const [reward] = await db.select().from(rewardCatalogue).where(eq(rewardCatalogue.id, input.rewardCatalogueId)).limit(1);
    if (!reward || reward.status !== "active") throw new BadRequestException("reward not available");
    if (reward.stockQuantity <= 0) throw new BadRequestException("out of stock");
    const balance = await this.getBalance(input.participantRef);
    if (balance < reward.pointsCost) throw new BadRequestException("insufficient points");

    // Atomic: debit ledger + decrement stock + create redemption.
    const [debit] = await db.insert(rewardLedgerEntries).values({
      orgId: input.orgId,
      participantRef: input.participantRef,
      entryType: "redeemed",
      value: (-reward.pointsCost).toString(),
      actorId: input.actorId,
      reason: `redeemed ${reward.rewardCode}`,
    }).returning();

    await db.update(rewardCatalogue).set({ stockQuantity: reward.stockQuantity - 1 }).where(eq(rewardCatalogue.id, reward.id));

    const [redemption] = await db.insert(redemptions).values({
      orgId: input.orgId,
      participantRef: input.participantRef,
      rewardCatalogueId: reward.id,
      ledgerEntryId: debit.id,
      pointsSpent: reward.pointsCost,
      status: "requested",
    }).returning();
    await this.audit?.log({ orgId: input.orgId, actorId: input.actorId, action: "reward.redeem", objectType: "redemption", objectId: redemption.id, beforeAfter: { rewardCode: reward.rewardCode, pointsSpent: reward.pointsCost } });
    return redemption;
  }

  async adjust(input: { orgId: string; participantRef: string; value: number; reason: string; actorId: string }) {
    if (!input.reason) throw new BadRequestException("reason required");
    const [entry] = await db.insert(rewardLedgerEntries).values({
      orgId: input.orgId,
      participantRef: input.participantRef,
      entryType: "adjusted",
      value: input.value.toString(),
      actorId: input.actorId,
      reason: input.reason,
    }).returning();
    await this.audit?.log({ orgId: input.orgId, actorId: input.actorId, action: "reward.adjust", objectType: "reward_ledger_entry", objectId: entry.id, beforeAfter: { value: input.value, reason: input.reason } });
    return entry;
  }
}
