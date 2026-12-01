import { pgTable, uuid, text, timestamp, date, numeric, boolean, jsonb, index, uniqueIndex, integer } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organisations, sites, programmes } from "./01-tenants.js";
import { userAccounts } from "./02-identity.js";
import { materialVersions } from "./03-catalogue.js";

export const collectionEvents = pgTable(
  "collection_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "restrict" }),
    programmeId: uuid("programme_id").references(() => programmes.id, { onDelete: "set null" }),
    materialVersionId: uuid("material_version_id").notNull().references(() => materialVersions.id, { onDelete: "restrict" }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    receivedBySystemAt: timestamp("received_by_system_at", { withTimezone: true }).notNull().defaultNow(),
    sourceChannel: text("source_channel", { enum: ["manual", "csv", "api", "device"] }).notNull().default("manual"),
    submitterId: uuid("submitter_id").references(() => userAccounts.id, { onDelete: "set null" }),
    verifierId: uuid("verifier_id").references(() => userAccounts.id, { onDelete: "set null" }),
    measurementMethod: text("measurement_method", { enum: ["manual", "scale", "device", "rvm", "import", "api"] }).notNull().default("manual"),
    deviceId: text("device_id"),
    status: text("status", {
      enum: ["draft", "submitted", "pending_verification", "accepted", "partially_accepted", "rejected", "transferred", "downstream_confirmed", "cancelled_reversed"],
    }).notNull().default("draft"),
    reasonCodes: text("reason_codes").array().notNull().default([]),
    evidencePrimaryId: uuid("evidence_primary_id"),
    idempotencyKey: text("idempotency_key"),
    sourceSystemRef: text("source_system_ref"),
    recordVersion: integer("record_version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    updatedBy: uuid("updated_by").references(() => userAccounts.id, { onDelete: "set null" }),
    reversalOfId: uuid("reversal_of_id"),
    reversalReason: text("reversal_reason"),
  },
  (t) => ({
    orgOccurredIdx: index("collection_event_org_occurred_idx").on(t.orgId, t.occurredAt),
    orgStatusIdx: index("collection_event_org_status_idx").on(t.orgId, t.status),
    idempotencyUq: uniqueIndex("collection_event_idempotency_uq").on(t.idempotencyKey).where(sql`idempotency_key IS NOT NULL`),
  }),
);

export const eventQuantities = pgTable(
  "event_quantity",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id").notNull().references(() => collectionEvents.id, { onDelete: "cascade" }).unique(),
    grossWeight: numeric("gross_weight", { precision: 18, scale: 6 }),
    tareWeight: numeric("tare_weight", { precision: 18, scale: 6 }),
    netWeight: numeric("net_weight", { precision: 18, scale: 6 }),
    weightUnit: text("weight_unit").notNull().default("kg"),
    submittedQuantity: numeric("submitted_quantity", { precision: 18, scale: 6 }).notNull(),
    acceptedQuantity: numeric("accepted_quantity", { precision: 18, scale: 6 }),
    rejectedQuantity: numeric("rejected_quantity", { precision: 18, scale: 6 }).notNull().default("0"),
    quantityUnit: text("quantity_unit").notNull().default("kg"),
    measurementConfidence: text("measurement_confidence", { enum: ["manual", "device", "derived"] }).notNull().default("manual"),
    qualityCategory: text("quality_category"),
    contaminationPct: numeric("contamination_pct", { precision: 6, scale: 3 }),
  },
  (t) => ({ eventIdx: index("event_quantity_event_idx").on(t.eventId) }),
);

export const eventStatusHistory = pgTable(
  "event_status_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id").notNull().references(() => collectionEvents.id, { onDelete: "cascade" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    actorId: uuid("actor_id").references(() => userAccounts.id, { onDelete: "set null" }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    reasonCode: text("reason_code"),
    note: text("note"),
  },
  (t) => ({ eventIdx: index("event_status_history_event_idx").on(t.eventId) }),
);

export const eventCorrections = pgTable(
  "event_correction",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id").notNull().references(() => collectionEvents.id, { onDelete: "cascade" }),
    correctedField: text("corrected_field").notNull(),
    oldValue: text("old_value"),
    newValue: text("new_value"),
    actorId: uuid("actor_id").notNull().references(() => userAccounts.id, { onDelete: "restrict" }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    reason: text("reason").notNull(),
    approvedBy: uuid("approved_by").references(() => userAccounts.id, { onDelete: "set null" }),
  },
  (t) => ({ eventIdx: index("event_correction_event_idx").on(t.eventId) }),
);

export const evidenceAttachments = pgTable(
  "evidence_attachment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    eventId: uuid("event_id").references(() => collectionEvents.id, { onDelete: "cascade" }),
    transferId: uuid("transfer_id"),
    attachmentType: text("attachment_type", { enum: ["photo", "doc", "ticket"] }).notNull(),
    objectKey: text("object_key").notNull(),
    checksumSha256: text("checksum_sha256").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    contentType: text("content_type").notNull(),
    uploadedBy: uuid("uploaded_by").notNull().references(() => userAccounts.id, { onDelete: "restrict" }),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
    accessClassification: text("access_classification", { enum: ["internal", "confidential", "restricted"] }).notNull().default("internal"),
    retentionDate: date("retention_date"),
    malwareScanStatus: text("malware_scan_status", { enum: ["pending", "clean", "blocked"] }).notNull().default("pending"),
    scannedAt: timestamp("scanned_at", { withTimezone: true }),
  },
  (t) => ({ orgIdx: index("evidence_attachment_org_idx").on(t.orgId) }),
);
