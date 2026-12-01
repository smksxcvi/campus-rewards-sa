import { Injectable, ForbiddenException, NotFoundException, BadRequestException } from "@nestjs/common";
import { eq, sql } from "drizzle-orm";
import { db } from "../../database/db.js";
import { transfers, transferLines, receiptConfirmations, reconciliationExceptions } from "../../database/schema/06-transfers.js";
import { recoveryConfirmations } from "../../database/schema/07-recovery.js";
import { collectionEvents, eventQuantities } from "../../database/schema/04-collections.js";
import { AuditService } from "../audit/audit.service.js";

@Injectable()
export class TransfersService {
  constructor(private audit?: AuditService) {}
  async listForUser(user: { orgId: string | null; roles: string[] }) {
    if (user.roles.includes("platform_admin")) return db.select().from(transfers);
    if (!user.orgId) return [];
    return db.select().from(transfers).where(eq(transfers.orgId, user.orgId));
  }

  async inboxForUser(user: { orgId: string | null; roles: string[] }) {
    if (user.roles.includes("platform_admin")) return db.select().from(transfers);
    if (!user.orgId) return [];
    return db.select().from(transfers).where(eq(transfers.receiverOrgId, user.orgId));
  }

  async findById(id: string, user: { orgId: string | null; roles: string[] }) {
    const [t] = await db.select().from(transfers).where(eq(transfers.id, id)).limit(1);
    if (!t) throw new NotFoundException("transfer not found");
    const allowed = user.roles.includes("platform_admin") || t.orgId === user.orgId || t.receiverOrgId === user.orgId;
    if (!allowed) throw new ForbiddenException();
    const lines = await db.select().from(transferLines).where(eq(transferLines.transferId, id));
    return { ...t, lines };
  }

  async create(input: { orgId: string; sourceSiteId: string; receiverOrgId: string; receiverSiteId?: string; dispatchedAt: string; proofReference?: string; idempotencyKey?: string; lines: { collectionEventId?: string; materialVersionId: string; declaredQuantity: string; unit?: string }[] }, actorId: string) {
    if (input.idempotencyKey) {
      const [existing] = await db.select().from(transfers).where(eq(transfers.idempotencyKey, input.idempotencyKey)).limit(1);
      if (existing) return existing;
    }
    if (!input.lines || input.lines.length === 0) throw new BadRequestException("transfer requires at least one line");
    const [t] = await db.insert(transfers).values({
      orgId: input.orgId,
      sourceSiteId: input.sourceSiteId,
      receiverOrgId: input.receiverOrgId,
      receiverSiteId: input.receiverSiteId ?? null,
      dispatchedAt: new Date(input.dispatchedAt),
      proofReference: input.proofReference ?? null,
      status: "dispatched",
      createdBy: actorId,
      idempotencyKey: input.idempotencyKey ?? null,
    }).returning();
    await db.insert(transferLines).values(input.lines.map((l) => ({
      transferId: t.id,
      collectionEventId: l.collectionEventId ?? null,
      materialVersionId: l.materialVersionId,
      declaredQuantity: l.declaredQuantity,
      unit: l.unit ?? "kg",
    })));
    await this.audit?.log({ orgId: input.orgId, actorId: actorId, action: "transfer.create", objectType: "transfer", objectId: t.id, beforeAfter: { declaredTotal: input.lines.reduce((s, l) => s + Number(l.declaredQuantity), 0), lineCount: input.lines.length } });
    return t;
  }

  async confirmReceipt(transferId: string, input: { receiverOrgId: string; receivedWeight: string; weightUnit?: string; acceptedAmount: string; rejectedAmount?: string; qualityCategory?: string; contaminationCategory?: string; proofReference?: string; discrepancyReason?: string; receivingPartyId?: string }) {
    const [t] = await db.select().from(transfers).where(eq(transfers.id, transferId)).limit(1);
    if (!t) throw new NotFoundException("transfer not found");
    if (t.receiverOrgId !== input.receiverOrgId) throw new ForbiddenException();
    const [existing] = await db.select().from(receiptConfirmations).where(eq(receiptConfirmations.transferId, transferId)).limit(1);
    if (existing) return existing;

    const [receipt] = await db.insert(receiptConfirmations).values({
      transferId,
      receiverOrgId: input.receiverOrgId,
      receivedWeight: input.receivedWeight,
      weightUnit: input.weightUnit ?? "kg",
      acceptedAmount: input.acceptedAmount,
      rejectedAmount: input.rejectedAmount ?? "0",
      qualityCategory: input.qualityCategory ?? null,
      contaminationCategory: input.contaminationCategory ?? null,
      receivingPartyId: input.receivingPartyId ?? null,
      proofReference: input.proofReference ?? null,
      discrepancyReason: input.discrepancyReason ?? null,
    }).returning();

    const lines = await db.select().from(transferLines).where(eq(transferLines.transferId, transferId));
    const declared = lines.reduce((s, l) => s + Number(l.declaredQuantity), 0);
    const received = Number(input.receivedWeight);
    const variance = declared - received;
    if (Math.abs(variance) > 1e-9) {
      await db.insert(reconciliationExceptions).values({
        transferId,
        orgId: t.orgId,
        declaredQty: declared.toString(),
        receivedQty: received.toString(),
        variance: variance.toString(),
        unit: input.weightUnit ?? "kg",
        status: "open",
      });
    }
    await db.update(transfers).set({ status: "confirmed", receivedAt: new Date() }).where(eq(transfers.id, transferId));
    await this.audit?.log({ orgId: t.orgId, actorId: input.receivingPartyId ?? null, action: "transfer.receipt", objectType: "transfer", objectId: transferId, beforeAfter: { receivedWeight: input.receivedWeight, acceptedAmount: input.acceptedAmount, rejectedAmount: input.rejectedAmount ?? "0", variance: (Number(input.receivedWeight) - 0) } });
    return receipt;
  }

  async confirmRecovery(transferId: string, input: { orgId: string; outcome: "accepted" | "processed" | "recycled" | "rejected" | "unknown"; confirmedAmount?: string; weightUnit?: string; proofReference?: string; confirmedBy?: string; note?: string }) {
    const [t] = await db.select().from(transfers).where(eq(transfers.id, transferId)).limit(1);
    if (!t) throw new NotFoundException("transfer not found");
    if (t.receiverOrgId !== input.orgId && !input.orgId) throw new ForbiddenException();
    const [existing] = await db.select().from(recoveryConfirmations).where(eq(recoveryConfirmations.transferId, transferId)).limit(1);
    if (existing) return existing;
    const [rc] = await db.insert(recoveryConfirmations).values({
      transferId,
      orgId: input.orgId,
      outcome: input.outcome,
      confirmedAmount: input.confirmedAmount ?? null,
      weightUnit: input.weightUnit ?? "kg",
      proofReference: input.proofReference ?? null,
      confirmedBy: input.confirmedBy ?? null,
      note: input.note ?? null,
    }).returning();
    await this.audit?.log({ orgId: input.orgId, actorId: input.confirmedBy ?? null, action: "transfer.recovery_confirmation", objectType: "transfer", objectId: transferId, beforeAfter: { outcome: input.outcome, confirmedAmount: input.confirmedAmount } });
    return rc;
  }
}
