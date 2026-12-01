import { Injectable } from "@nestjs/common";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "../../database/db.js";
import { collectionEvents, eventQuantities } from "../../database/schema/04-collections.js";
import { transferLines, receiptConfirmations, reconciliationExceptions } from "../../database/schema/06-transfers.js";
import { recoveryConfirmations } from "../../database/schema/07-recovery.js";
import { transfers } from "../../database/schema/06-transfers.js";
import { materialVersions, materials } from "../../database/schema/03-catalogue.js";

@Injectable()
export class ReportingService {
  private orgFilter(orgId: string | null, col: any) {
    return orgId ? eq(col, orgId) : undefined;
  }

  async m1Submitted(orgId: string | null, from: string, to: string) {
    const rows = await db.select({ total: sql<string>`COALESCE(SUM(${eventQuantities.submittedQuantity}),0)` })
      .from(collectionEvents)
      .innerJoin(eventQuantities, eq(eventQuantities.eventId, collectionEvents.id))
      .where(and(
        orgId ? eq(collectionEvents.orgId, orgId) : undefined,
        gte(collectionEvents.occurredAt, new Date(from)),
        lte(collectionEvents.occurredAt, new Date(to)),
        sql`${collectionEvents.status} <> 'draft' AND ${collectionEvents.status} <> 'cancelled_reversed'`,
      ));
    return { metric: "M1", label: "Submitted material (kg) — as submitted at collection site", value: Number(rows[0]?.total ?? 0), unit: "kg", basis: "measured" };
  }

  async m2Accepted(orgId: string | null, checkpoint: "collection" | "downstream", from: string, to: string) {
    if (checkpoint === "collection") {
      const rows = await db.select({ total: sql<string>`COALESCE(SUM(${eventQuantities.acceptedQuantity}),0)` })
        .from(collectionEvents)
        .innerJoin(eventQuantities, eq(eventQuantities.eventId, collectionEvents.id))
        .where(and(
          orgId ? eq(collectionEvents.orgId, orgId) : undefined,
          gte(collectionEvents.occurredAt, new Date(from)),
          lte(collectionEvents.occurredAt, new Date(to)),
          sql`${eventQuantities.acceptedQuantity} IS NOT NULL`,
        ));
      return { metric: "M2", checkpoint: "collection_site", value: Number(rows[0]?.total ?? 0), unit: "kg", basis: "measured" };
    }
    const rows = await db.select({ total: sql<string>`COALESCE(SUM(${receiptConfirmations.acceptedAmount}),0)` })
      .from(receiptConfirmations)
      .innerJoin(transfers, eq(transfers.id, receiptConfirmations.transferId))
      .where(and(
        orgId ? eq(transfers.orgId, orgId) : undefined,
        gte(transfers.dispatchedAt, new Date(from)),
        lte(transfers.dispatchedAt, new Date(to)),
      ));
    return { metric: "M2", checkpoint: "downstream_facility", value: Number(rows[0]?.total ?? 0), unit: "kg", basis: "measured" };
  }

  async m3DownstreamConfirmed(orgId: string | null, from: string, to: string) {
    const rows = await db.select({ total: sql<string>`COALESCE(SUM(${recoveryConfirmations.confirmedAmount}),0)` })
      .from(recoveryConfirmations)
      .innerJoin(transfers, eq(transfers.id, recoveryConfirmations.transferId))
      .where(and(
        orgId ? eq(transfers.orgId, orgId) : undefined,
        gte(transfers.dispatchedAt, new Date(from)),
        lte(transfers.dispatchedAt, new Date(to)),
        eq(recoveryConfirmations.outcome, "recycled"),
      ));
    // unknown count: transfers dispatched in period with no recovery confirmation
    const unknownRows = await db.select({ n: sql<string>`COUNT(*)` })
      .from(transfers)
      .leftJoin(recoveryConfirmations, eq(recoveryConfirmations.transferId, transfers.id))
      .where(and(
        orgId ? eq(transfers.orgId, orgId) : undefined,
        gte(transfers.dispatchedAt, new Date(from)),
        lte(transfers.dispatchedAt, new Date(to)),
        sql`${recoveryConfirmations.id} IS NULL`,
      ));
    return { metric: "M3", label: "Downstream-confirmed recovery (kg) — only from recovery_confirmation evidence; unknown ≠ 0", value: Number(rows[0]?.total ?? 0), unknownTransfers: Number(unknownRows[0]?.n ?? 0), unit: "kg", basis: "measured" };
  }

  async m4Rejected(orgId: string | null, from: string, to: string) {
    const rows = await db.select({ total: sql<string>`COALESCE(SUM(${eventQuantities.rejectedQuantity}),0)` })
      .from(collectionEvents)
      .innerJoin(eventQuantities, eq(eventQuantities.eventId, collectionEvents.id))
      .where(and(
        orgId ? eq(collectionEvents.orgId, orgId) : undefined,
        gte(collectionEvents.occurredAt, new Date(from)),
        lte(collectionEvents.occurredAt, new Date(to)),
      ));
    return { metric: "M4", label: "Rejected/contaminated quantity (kg)", value: Number(rows[0]?.total ?? 0), unit: "kg", basis: "measured" };
  }

  async m5Variance(orgId: string | null, from: string, to: string) {
    const rows = await db.select({
      declared: sql<string>`COALESCE(SUM(${reconciliationExceptions.declaredQty}),0)`,
      received: sql<string>`COALESCE(SUM(${reconciliationExceptions.receivedQty}),0)`,
      variance: sql<string>`COALESCE(SUM(${reconciliationExceptions.variance}),0)`,
      open: sql<string>`COUNT(*) FILTER (WHERE ${reconciliationExceptions.status}='open')`,
    }).from(reconciliationExceptions)
      .where(and(
        orgId ? eq(reconciliationExceptions.orgId, orgId) : undefined,
        gte(reconciliationExceptions.createdAt, new Date(from)),
        lte(reconciliationExceptions.createdAt, new Date(to)),
      ));
    const r = rows[0];
    return { metric: "M5", label: "Transfer reconciliation variance (kg)", declared: Number(r?.declared ?? 0), received: Number(r?.received ?? 0), variance: Number(r?.variance ?? 0), openExceptions: Number(r?.open ?? 0), unit: "kg", basis: "measured" };
  }

  async m6Completeness(orgId: string | null, from: string, to: string) {
    // numerator: transfers with receipt_confirmation present; denominator: transfers dispatched in period
    const denomRows = await db.select({ n: sql<string>`COUNT(*)` }).from(transfers)
      .where(and(orgId ? eq(transfers.orgId, orgId) : undefined, gte(transfers.dispatchedAt, new Date(from)), lte(transfers.dispatchedAt, new Date(to))));
    const numRows = await db.select({ n: sql<string>`COUNT(*)` }).from(transfers)
      .innerJoin(receiptConfirmations, eq(receiptConfirmations.transferId, transfers.id))
      .where(and(orgId ? eq(transfers.orgId, orgId) : undefined, gte(transfers.dispatchedAt, new Date(from)), lte(transfers.dispatchedAt, new Date(to))));
    const denom = Number(denomRows[0]?.n ?? 0);
    const num = Number(numRows[0]?.n ?? 0);
    return { metric: "M6", label: "Chain-of-custody completeness", numerator: num, denominator: denom, value: denom === 0 ? null : num / denom, unit: "%", basis: "measured", note: "missing fields counted as incomplete; reported in exceptions list" };
  }

  async m7MaterialMix(orgId: string | null, from: string, to: string) {
    const rows = await db.select({
      family: materials.materialCode,
      total: sql<string>`COALESCE(SUM(${eventQuantities.submittedQuantity}),0)`,
    }).from(collectionEvents)
      .innerJoin(eventQuantities, eq(eventQuantities.eventId, collectionEvents.id))
      .innerJoin(materialVersions, eq(materialVersions.id, collectionEvents.materialVersionId))
      .innerJoin(materials, eq(materials.id, materialVersions.materialId))
      .where(and(
        orgId ? eq(collectionEvents.orgId, orgId) : undefined,
        gte(collectionEvents.occurredAt, new Date(from)),
        lte(collectionEvents.occurredAt, new Date(to)),
        sql`${collectionEvents.status} <> 'draft' AND ${collectionEvents.status} <> 'cancelled_reversed'`,
      ))
      .groupBy(materials.materialCode);
    return { metric: "M7", label: "Material mix (kg by material code)", rows: rows.map((r) => ({ key: r.family, value: Number(r.total) })), unit: "kg", basis: "measured" };
  }
}
