import { pgTable, uuid, text, timestamp, date, index, integer } from "drizzle-orm/pg-core";
import { organisations } from "./01-tenants.js";
import { userAccounts } from "./02-identity.js";

export const privacyRequests = pgTable(
  "privacy_request",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    dataSubjectRef: text("data_subject_ref").notNull(),
    requestType: text("request_type", { enum: ["access", "correction", "deletion", "objection", "withdrawal"] }).notNull(),
    identityVerification: text("identity_verification", { enum: ["pending", "verified", "failed"] }).notNull().default("pending"),
    status: text("status", { enum: ["open", "in_progress", "fulfilled", "rejected"] }).notNull().default("open"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
    dueBy: timestamp("due_by", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    outcome: text("outcome"),
    handledBy: uuid("handled_by").references(() => userAccounts.id, { onDelete: "set null" }),
    notes: text("notes"),
  },
  (t) => ({ orgIdx: index("privacy_request_org_idx").on(t.orgId) }),
);

export const consentRecords = pgTable(
  "consent_record",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    dataSubjectRef: text("data_subject_ref").notNull(),
    purpose: text("purpose").notNull(),
    noticeVersion: text("notice_version").notNull(),
    legalBasis: text("legal_basis", { enum: ["consent", "contract", "legal_obligation", "legitimate_interest"] }).notNull(),
    state: text("state", { enum: ["granted", "withdrawn"] }).notNull().default("granted"),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
    source: text("source", { enum: ["ui", "import", "paper"] }).notNull().default("ui"),
    withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
  },
  (t) => ({ orgIdx: index("consent_record_org_idx").on(t.orgId) }),
);

export const retentionRules = pgTable(
  "retention_rule",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").references(() => organisations.id, { onDelete: "restrict" }),
    dataCategory: text("data_category").notNull(),
    retentionDays: integer("retention_days").notNull(),
    legalBasis: text("legal_basis"),
    approvedBy: uuid("approved_by").references(() => userAccounts.id, { onDelete: "set null" }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ orgIdx: index("retention_rule_org_idx").on(t.orgId) }),
);
