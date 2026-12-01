import { pgTable, uuid, text, timestamp, numeric, index, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organisations, sites } from "./01-tenants.js";
import { collectionEvents } from "./04-collections.js";
import { materialVersions } from "./03-catalogue.js";

export const transfers = pgTable(
  "transfer",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    sourceSiteId: uuid("source_site_id").notNull().references(() => sites.id, { onDelete: "restrict" }),
    receiverOrgId: uuid("receiver_org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    receiverSiteId: uuid("receiver_site_id").references(() => sites.id, { onDelete: "set null" }),
    dispatchedAt: timestamp("dispatched_at", { withTimezone: true }).notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }),
    proofReference: text("proof_reference"),
    status: text("status", { enum: ["dispatched", "received", "confirmed", "exception"] }).notNull().default("dispatched"),
    createdBy: uuid("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    idempotencyKey: text("idempotency_key"),
  },
  (t) => ({
    orgIdx: index("transfer_org_idx").on(t.orgId),
    receiverIdx: index("transfer_receiver_idx").on(t.receiverOrgId),
    idempotencyUq: uniqueIndex("transfer_idempotency_uq").on(t.idempotencyKey).where(sql`idempotency_key IS NOT NULL`),
  }),
);

export const transferLines = pgTable(
  "transfer_line",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transferId: uuid("transfer_id").notNull().references(() => transfers.id, { onDelete: "cascade" }),
    collectionEventId: uuid("collection_event_id").references(() => collectionEvents.id, { onDelete: "set null" }),
    materialVersionId: uuid("material_version_id").notNull().references(() => materialVersions.id, { onDelete: "restrict" }),
    declaredQuantity: numeric("declared_quantity", { precision: 18, scale: 6 }).notNull(),
    unit: text("unit").notNull().default("kg"),
  },
  (t) => ({ transferIdx: index("transfer_line_transfer_idx").on(t.transferId) }),
);

export const receiptConfirmations = pgTable(
  "receipt_confirmation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transferId: uuid("transfer_id").notNull().references(() => transfers.id, { onDelete: "cascade" }).unique(),
    receiverOrgId: uuid("receiver_org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    receivedWeight: numeric("received_weight", { precision: 18, scale: 6 }).notNull(),
    weightUnit: text("weight_unit").notNull().default("kg"),
    acceptedAmount: numeric("accepted_amount", { precision: 18, scale: 6 }).notNull(),
    rejectedAmount: numeric("rejected_amount", { precision: 18, scale: 6 }).notNull().default("0"),
    qualityCategory: text("quality_category"),
    contaminationCategory: text("contamination_category"),
    receivingPartyId: uuid("receiving_party_id"),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }).notNull().defaultNow(),
    proofReference: text("proof_reference"),
    discrepancyReason: text("discrepancy_reason"),
  },
  (t) => ({ transferIdx: index("receipt_confirmation_transfer_idx").on(t.transferId) }),
);

export const reconciliationExceptions = pgTable(
  "reconciliation_exception",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transferId: uuid("transfer_id").notNull().references(() => transfers.id, { onDelete: "cascade" }),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    declaredQty: numeric("declared_qty", { precision: 18, scale: 6 }).notNull(),
    receivedQty: numeric("received_qty", { precision: 18, scale: 6 }).notNull(),
    variance: numeric("variance", { precision: 18, scale: 6 }).notNull(),
    unit: text("unit").notNull().default("kg"),
    status: text("status", { enum: ["open", "investigating", "resolved", "written_off"] }).notNull().default("open"),
    resolutionNote: text("resolution_note"),
    assignedTo: uuid("assigned_to"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => ({ transferIdx: index("reconciliation_exception_transfer_idx").on(t.transferId) }),
);
