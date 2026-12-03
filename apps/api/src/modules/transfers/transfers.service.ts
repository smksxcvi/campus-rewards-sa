import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { transfers, transferLines, receiptConfirmations, reconciliationExceptions } from "../../database/schema/06-transfers.js";
import { recoveryConfirmations } from "../../database/schema/07-recovery.js";
import { collectionEvents } from "../../database/schema/04-collections.js";
import { sites, organisations } from "../../database/schema/01-tenants.js";
import { materialVersions } from "../../database/schema/03-catalogue.js";
import { AuditService } from "../audit/audit.service.js";
import { nonNegativeNumber, positiveNumber, Principal, resolveOrgId } from "../../common/authorization.js";

interface TransferLineInput {
  collectionEventId?: string;
  materialVersionId: string;
  declaredQuantity: string;
  unit?: string;
}

@Injectable()
export class TransfersService {
  constructor(private audit?: AuditService) {}

  async listForUser(user: Principal) {
    if (user.roles.includes("platform_admin")) return db.select().from(transfers);
    if (!user.orgId) return [];
    return db.select().from(transfers).where(eq(transfers.orgId, user.orgId));
  }

  async inboxForUser(user: Principal) {
    if (user.roles.includes("platform_admin")) return db.select().from(transfers);
    if (!user.orgId) return [];
    return db.select().from(transfers).where(eq(transfers.receiverOrgId, user.orgId));
  }

  async findById(id: string, user: Principal) {
    const [t] = await db.select().from(transfers).where(eq(transfers.id, id)).limit(1);
    if (!t) throw new NotFoundException("transfer not found");
    const allowed = user.roles.includes("platform_admin") || t.orgId === user.orgId || t.receiverOrgId === user.orgId;
    if (!allowed) throw new ForbiddenException();
    const lines = await db.select().from(transferLines).where(eq(transferLines.transferId, id));
    const [receipt] = await db
      .select()
      .from(receiptConfirmations)
      .where(eq(receiptConfirmations.transferId, id))
      .limit(1);
    const exceptions = await db
      .select()
      .from(reconciliationExceptions)
      .where(eq(reconciliationExceptions.transferId, id));
    const [recovery] = await db
      .select()
      .from(recoveryConfirmations)
      .where(eq(recoveryConfirmations.transferId, id))
      .limit(1);
    return { ...t, lines, receipt: receipt ?? null, reconciliationExceptions: exceptions, recovery: recovery ?? null };
  }

  async create(
    input: {
      orgId?: string;
      sourceSiteId: string;
      receiverOrgId: string;
      receiverSiteId?: string;
      dispatchedAt: string;
      proofReference?: string;
      idempotencyKey?: string;
      lines: TransferLineInput[];
    },
    user: Principal,
  ) {
    const orgId = resolveOrgId(user, input.orgId);
    if (input.idempotencyKey) {
      const [existing] = await db.select().from(transfers).where(eq(transfers.idempotencyKey, input.idempotencyKey)).limit(1);
      if (existing) {
        if (existing.orgId !== orgId) throw new ForbiddenException("idempotency key belongs to another organisation");
        return existing;
      }
    }

    const [sourceSite] = await db.select().from(sites).where(eq(sites.id, input.sourceSiteId)).limit(1);
    if (!sourceSite || sourceSite.orgId !== orgId) throw new BadRequestException("source site not found in this organisation");

    const [receiverOrg] = await db.select().from(organisations).where(eq(organisations.id, input.receiverOrgId)).limit(1);
    if (!receiverOrg) throw new BadRequestException("receiver organisation not found");

    if (input.receiverSiteId) {
      const [receiverSite] = await db.select().from(sites).where(eq(sites.id, input.receiverSiteId)).limit(1);
      if (!receiverSite || receiverSite.orgId !== input.receiverOrgId) {
        throw new BadRequestException("receiver site not found in the receiver organisation");
      }
    }

    const dispatchedAt = new Date(input.dispatchedAt);
    if (Number.isNaN(dispatchedAt.getTime())) throw new BadRequestException("dispatchedAt must be a valid date");
    if (!input.lines || input.lines.length === 0) throw new BadRequestException("transfer requires at least one line");

    const lines = [] as { collectionEventId: string | null; materialVersionId: string; declaredQuantity: string; unit: string }[];
    for (const line of input.lines) {
      const declared = positiveNumber(line.declaredQuantity, "declaredQuantity");
      const [material] = await db.select().from(materialVersions).where(eq(materialVersions.id, line.materialVersionId)).limit(1);
      if (!material) throw new BadRequestException("material version not found");
      if (line.collectionEventId) {
        const [event] = await db.select().from(collectionEvents).where(eq(collectionEvents.id, line.collectionEventId)).limit(1);
        if (!event || event.orgId !== orgId) throw new BadRequestException("collection event not found in this organisation");
        if (!["accepted", "partially_accepted", "transferred"].includes(event.status)) {
          throw new BadRequestException("only accepted material can be dispatched");
        }
      }
      lines.push({
        collectionEventId: line.collectionEventId ?? null,
        materialVersionId: line.materialVersionId,
        declaredQuantity: declared.toString(),
        unit: line.unit ?? "kg",
      });
    }

    const [transfer] = await db
      .insert(transfers)
      .values({
        orgId,
        sourceSiteId: input.sourceSiteId,
        receiverOrgId: input.receiverOrgId,
        receiverSiteId: input.receiverSiteId ?? null,
        dispatchedAt,
        proofReference: input.proofReference ?? null,
        status: "dispatched",
        createdBy: user.sub,
        idempotencyKey: input.idempotencyKey ?? null,
      })
      .returning();

    await db.insert(transferLines).values(
      lines.map((line) => ({
        transferId: transfer.id,
        collectionEventId: line.collectionEventId,
        materialVersionId: line.materialVersionId,
        declaredQuantity: line.declaredQuantity,
        unit: line.unit,
      })),
    );

    await this.audit?.log({
      orgId,
      actorId: user.sub,
      action: "transfer.create",
      objectType: "transfer",
      objectId: transfer.id,
      beforeAfter: { declaredTotal: lines.reduce((sum, line) => sum + Number(line.declaredQuantity), 0), lineCount: lines.length },
    });
    return transfer;
  }

  async confirmReceipt(
    transferId: string,
    input: {
      receiverOrgId?: string;
      receivedWeight: string;
      weightUnit?: string;
      acceptedAmount: string;
      rejectedAmount?: string;
      qualityCategory?: string;
      contaminationCategory?: string;
      proofReference?: string;
      discrepancyReason?: string;
      receivingPartyId?: string;
    },
    user: Principal,
  ) {
    const receiverOrgId = resolveOrgId(user, input.receiverOrgId);
    const [transfer] = await db.select().from(transfers).where(eq(transfers.id, transferId)).limit(1);
    if (!transfer) throw new NotFoundException("transfer not found");
    if (transfer.receiverOrgId !== receiverOrgId) throw new ForbiddenException("only the receiver can confirm receipt");

    const [existing] = await db.select().from(receiptConfirmations).where(eq(receiptConfirmations.transferId, transferId)).limit(1);
    if (existing) return existing;
    if (transfer.status !== "dispatched") throw new BadRequestException("this transfer is not awaiting receipt");

    const received = nonNegativeNumber(input.receivedWeight, "receivedWeight");
    const accepted = nonNegativeNumber(input.acceptedAmount, "acceptedAmount");
    const rejected = nonNegativeNumber(input.rejectedAmount ?? "0", "rejectedAmount");
    if (accepted + rejected > received + 1e-9) {
      throw new BadRequestException("acceptedAmount + rejectedAmount cannot exceed receivedWeight");
    }

    const [receipt] = await db
      .insert(receiptConfirmations)
      .values({
        transferId,
        receiverOrgId,
        receivedWeight: received.toString(),
        weightUnit: input.weightUnit ?? "kg",
        acceptedAmount: accepted.toString(),
        rejectedAmount: rejected.toString(),
        qualityCategory: input.qualityCategory ?? null,
        contaminationCategory: input.contaminationCategory ?? null,
        receivingPartyId: input.receivingPartyId ?? user.sub,
        proofReference: input.proofReference ?? null,
        discrepancyReason: input.discrepancyReason ?? null,
      })
      .returning();

    const lines = await db.select().from(transferLines).where(eq(transferLines.transferId, transferId));
    const declared = lines.reduce((sum, line) => sum + Number(line.declaredQuantity), 0);
    const variance = declared - received;
    if (Math.abs(variance) > 1e-9) {
      await db.insert(reconciliationExceptions).values({
        transferId,
        orgId: transfer.orgId,
        declaredQty: declared.toString(),
        receivedQty: received.toString(),
        variance: variance.toString(),
        unit: input.weightUnit ?? "kg",
        status: "open",
      });
    }

    await db.update(transfers).set({ status: "confirmed", receivedAt: new Date() }).where(eq(transfers.id, transferId));
    await this.audit?.log({
      orgId: transfer.orgId,
      actorId: user.sub,
      action: "transfer.receipt",
      objectType: "transfer",
      objectId: transferId,
      beforeAfter: { receivedWeight: received, acceptedAmount: accepted, rejectedAmount: rejected, variance },
    });
    return receipt;
  }

  async confirmRecovery(
    transferId: string,
    input: {
      orgId?: string;
      outcome: "accepted" | "processed" | "recycled" | "rejected" | "unknown";
      confirmedAmount?: string;
      weightUnit?: string;
      proofReference?: string;
      confirmedBy?: string;
      note?: string;
    },
    user: Principal,
  ) {
    const orgId = resolveOrgId(user, input.orgId);
    const [transfer] = await db.select().from(transfers).where(eq(transfers.id, transferId)).limit(1);
    if (!transfer) throw new NotFoundException("transfer not found");
    if (transfer.receiverOrgId !== orgId) throw new ForbiddenException("only the receiver can confirm recovery");
    if (transfer.status !== "confirmed") throw new BadRequestException("receipt must be confirmed before recovery");

    const [existing] = await db.select().from(recoveryConfirmations).where(eq(recoveryConfirmations.transferId, transferId)).limit(1);
    if (existing) return existing;

    const validOutcomes = ["accepted", "processed", "recycled", "rejected", "unknown"];
    if (!validOutcomes.includes(input.outcome)) throw new BadRequestException("invalid recovery outcome");
    const confirmedAmount = input.confirmedAmount === undefined ? null : nonNegativeNumber(input.confirmedAmount, "confirmedAmount");

    const [recovery] = await db
      .insert(recoveryConfirmations)
      .values({
        transferId,
        orgId,
        outcome: input.outcome,
        confirmedAmount: confirmedAmount === null ? null : confirmedAmount.toString(),
        weightUnit: input.weightUnit ?? "kg",
        proofReference: input.proofReference ?? null,
        confirmedBy: input.confirmedBy ?? user.sub,
        note: input.note ?? null,
      })
      .returning();

    await this.audit?.log({
      orgId,
      actorId: user.sub,
      action: "transfer.recovery_confirmation",
      objectType: "transfer",
      objectId: transferId,
      beforeAfter: { outcome: input.outcome, confirmedAmount },
    });
    return recovery;
  }
}
