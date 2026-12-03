import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "../../database/db.js";
import { rewardRuleVersions, rewardLedgerEntries, rewardCatalogue, redemptions } from "../../database/schema/08-rewards.js";
import { collectionEvents, eventQuantities } from "../../database/schema/04-collections.js";
import { participantProfiles } from "../../database/schema/02-identity.js";
import { AuditService } from "../audit/audit.service.js";
import { nonNegativeNumber, Principal, requireText, resolveOrgId } from "../../common/authorization.js";

@Injectable()
export class RewardsService {
  constructor(private audit?: AuditService) {}

  async getBalance(participantRef: string, requestedOrgId: string | undefined, user: Principal): Promise<number> {
    const orgId = resolveOrgId(user, requestedOrgId);
    await this.assertParticipant(participantRef, orgId);
    const rows = await db
      .select({ total: sql<string>`COALESCE(SUM(${rewardLedgerEntries.value}),0)` })
      .from(rewardLedgerEntries)
      .where(and(eq(rewardLedgerEntries.participantRef, participantRef), eq(rewardLedgerEntries.orgId, orgId)));
    return Number(rows[0]?.total ?? 0);
  }

  async listLedger(participantRef: string, requestedOrgId: string | undefined, user: Principal) {
    const orgId = resolveOrgId(user, requestedOrgId);
    await this.assertParticipant(participantRef, orgId);
    return db
      .select()
      .from(rewardLedgerEntries)
      .where(and(eq(rewardLedgerEntries.participantRef, participantRef), eq(rewardLedgerEntries.orgId, orgId)));
  }

  async awardPoints(
    input: { orgId?: string; participantRef: string; sourceEventId: string; ruleCode: string },
    user: Principal,
  ) {
    const orgId = resolveOrgId(user, input.orgId);
    const sourceEventId = requireText(input.sourceEventId, "sourceEventId");
    const ruleCode = requireText(input.ruleCode, "ruleCode");

    const [existing] = await db
      .select()
      .from(rewardLedgerEntries)
      .where(eq(rewardLedgerEntries.sourceEventId, sourceEventId))
      .limit(1);
    if (existing) {
      if (existing.orgId !== orgId) throw new ConflictException("source event already awarded in another organisation");
      return existing;
    }

    const [event] = await db.select().from(collectionEvents).where(eq(collectionEvents.id, sourceEventId)).limit(1);
    if (!event || event.orgId !== orgId) throw new NotFoundException("source event not found in this organisation");
    if (!["accepted", "partially_accepted"].includes(event.status)) {
      throw new BadRequestException("points can only be awarded for accepted material");
    }
    const [quantity] = await db.select().from(eventQuantities).where(eq(eventQuantities.eventId, sourceEventId)).limit(1);
    if (!quantity?.acceptedQuantity) throw new BadRequestException("source event has no accepted quantity");

    await this.assertParticipant(input.participantRef, orgId);

    const [rule] = await db
      .select()
      .from(rewardRuleVersions)
      .where(and(eq(rewardRuleVersions.ruleCode, ruleCode), eq(rewardRuleVersions.approvalStatus, "active")))
      .orderBy(desc(rewardRuleVersions.version))
      .limit(1);
    if (!rule) throw new BadRequestException("reward rule is not active");
    const now = new Date();
    if (rule.effectiveFrom > now) throw new BadRequestException("reward rule is not yet effective");
    if (rule.effectiveTo && rule.effectiveTo < now) throw new BadRequestException("reward rule has expired");

    const calculation = rule.calculation as { pointsPerKg?: unknown; flatPoints?: unknown };
    const accepted = Number(quantity.acceptedQuantity);
    let points: number;
    if (typeof calculation.flatPoints === "number") {
      points = calculation.flatPoints;
    } else if (typeof calculation.pointsPerKg === "number") {
      points = accepted * calculation.pointsPerKg;
    } else {
      throw new BadRequestException("reward rule has no supported calculation");
    }
    if (!Number.isFinite(points) || points <= 0) throw new BadRequestException("reward calculation produced no payable points");

    try {
      const [entry] = await db
        .insert(rewardLedgerEntries)
        .values({
          orgId,
          participantRef: input.participantRef,
          rewardRuleVersionId: rule.id,
          sourceEventId,
          entryType: "earned",
          value: points.toString(),
          actorId: user.sub,
          reason: `awarded by rule ${ruleCode} v${rule.version}`,
        })
        .returning();
      await this.audit?.log({
        orgId,
        actorId: user.sub,
        action: "reward.award",
        objectType: "reward_ledger_entry",
        objectId: entry.id,
        beforeAfter: { points, ruleCode, sourceEventId },
      });
      return entry;
    } catch (error) {
      const [duplicate] = await db
        .select()
        .from(rewardLedgerEntries)
        .where(eq(rewardLedgerEntries.sourceEventId, sourceEventId))
        .limit(1);
      if (duplicate) return duplicate;
      throw error;
    }
  }

  async listCatalogue(orgId: string | undefined, user: Principal) {
    const scopedOrgId = resolveOrgId(user, orgId);
    return db
      .select()
      .from(rewardCatalogue)
      .where(or(eq(rewardCatalogue.orgId, scopedOrgId), isNull(rewardCatalogue.orgId)));
  }

  async createCatalogueItem(
    input: {
      orgId?: string;
      rewardCode: string;
      title: string;
      description?: string;
      rewardType?: "practical" | "experiential" | "partner_funded";
      pointsCost: number;
      stockQuantity: number;
      redemptionLimitPerParticipant?: number;
      validTo?: string;
    },
    user: Principal,
  ) {
    const orgId = resolveOrgId(user, input.orgId);
    const pointsCost = nonNegativeNumber(input.pointsCost, "pointsCost");
    const stockQuantity = nonNegativeNumber(input.stockQuantity, "stockQuantity");
    const validTo = input.validTo ? new Date(input.validTo) : null;
    if (validTo && Number.isNaN(validTo.getTime())) throw new BadRequestException("validTo must be a valid date");
    try {
      const [item] = await db
        .insert(rewardCatalogue)
        .values({
          orgId,
          rewardCode: requireText(input.rewardCode, "rewardCode"),
          title: requireText(input.title, "title"),
          description: input.description ?? null,
          rewardType: input.rewardType ?? "practical",
          pointsCost,
          stockQuantity,
          redemptionLimitPerParticipant: input.redemptionLimitPerParticipant ?? null,
          validTo,
          status: "active",
        })
        .returning();
      return item;
    } catch (error) {
      if ((error as { code?: string })?.code === "23505") {
        throw new ConflictException("rewardCode already exists");
      }
      throw error;
    }
  }

  async redeem(
    input: { orgId?: string; participantRef: string; rewardCatalogueId: string; actorId?: string },
    user: Principal,
  ) {
    const orgId = resolveOrgId(user, input.orgId);
    await this.assertParticipant(input.participantRef, orgId);

    return db.transaction(async (tx) => {
      const [reward] = await tx
        .select()
        .from(rewardCatalogue)
        .where(and(eq(rewardCatalogue.id, input.rewardCatalogueId), or(eq(rewardCatalogue.orgId, orgId), isNull(rewardCatalogue.orgId))))
        .for("update");
      if (!reward || reward.status !== "active") throw new BadRequestException("reward not available");
      const now = new Date();
      if (reward.validTo && reward.validTo < now) throw new BadRequestException("reward has expired");

      if (reward.redemptionLimitPerParticipant) {
        const [count] = await tx
          .select({ n: sql<number>`count(*)` })
          .from(redemptions)
          .where(
            and(
              eq(redemptions.orgId, orgId),
              eq(redemptions.participantRef, input.participantRef),
              eq(redemptions.rewardCatalogueId, reward.id),
              inArray(redemptions.status, ["requested", "fulfilled"]),
            ),
          );
        if (Number(count?.n ?? 0) >= reward.redemptionLimitPerParticipant) {
          throw new BadRequestException("redemption limit reached for this participant");
        }
      }

      const [updated] = await tx
        .update(rewardCatalogue)
        .set({ stockQuantity: sql`${rewardCatalogue.stockQuantity} - 1` })
        .where(and(eq(rewardCatalogue.id, reward.id), gt(rewardCatalogue.stockQuantity, 0)))
        .returning();
      if (!updated) throw new BadRequestException("out of stock");

      const [balance] = await tx
        .select({ total: sql<string>`COALESCE(SUM(${rewardLedgerEntries.value}),0)` })
        .from(rewardLedgerEntries)
        .where(and(eq(rewardLedgerEntries.participantRef, input.participantRef), eq(rewardLedgerEntries.orgId, orgId)));
      if (Number(balance?.total ?? 0) < reward.pointsCost) throw new BadRequestException("insufficient points");

      const [debit] = await tx
        .insert(rewardLedgerEntries)
        .values({
          orgId,
          participantRef: input.participantRef,
          entryType: "redeemed",
          value: (-reward.pointsCost).toString(),
          actorId: user.sub,
          reason: `redeemed ${reward.rewardCode}`,
        })
        .returning();

      const [redemption] = await tx
        .insert(redemptions)
        .values({
          orgId,
          participantRef: input.participantRef,
          rewardCatalogueId: reward.id,
          ledgerEntryId: debit.id,
          pointsSpent: reward.pointsCost,
          status: "requested",
        })
        .returning();

      await this.audit?.log({
        orgId,
        actorId: user.sub,
        action: "reward.redeem",
        objectType: "redemption",
        objectId: redemption.id,
        beforeAfter: { rewardCode: reward.rewardCode, pointsSpent: reward.pointsCost },
      });
      return redemption;
    });
  }

  async adjust(
    input: { orgId?: string; participantRef: string; value: number; reason: string },
    user: Principal,
  ) {
    const orgId = resolveOrgId(user, input.orgId);
    await this.assertParticipant(input.participantRef, orgId);
    const value = Number(input.value);
    if (!Number.isFinite(value) || value === 0) throw new BadRequestException("value must be a non-zero number");
    const reason = requireText(input.reason, "reason");

    const [entry] = await db
      .insert(rewardLedgerEntries)
      .values({
        orgId,
        participantRef: input.participantRef,
        entryType: "adjusted",
        value: value.toString(),
        actorId: user.sub,
        reason,
      })
      .returning();
    await this.audit?.log({
      orgId,
      actorId: user.sub,
      action: "reward.adjust",
      objectType: "reward_ledger_entry",
      objectId: entry.id,
      beforeAfter: { value, reason },
    });
    return entry;
  }

  private async assertParticipant(participantRef: string, orgId: string) {
    const [participant] = await db
      .select()
      .from(participantProfiles)
      .where(and(eq(participantProfiles.id, participantRef), eq(participantProfiles.orgId, orgId)))
      .limit(1);
    if (!participant) throw new NotFoundException("participant not found in this organisation");
    if (participant.status !== "active") throw new BadRequestException("participant is not active");
  }
}
