import { pgTable, uuid, text, timestamp, numeric, integer, jsonb, index, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organisations } from "./01-tenants.js";
import { userAccounts } from "./02-identity.js";
import { collectionEvents } from "./04-collections.js";

export const rewardRuleVersions = pgTable(
  "reward_rule_version",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ruleCode: text("rule_code").notNull(),
    version: integer("version").notNull(),
    triggerEvent: text("trigger_event").notNull(),
    calculation: jsonb("calculation").$type<Record<string, unknown>>().notNull().default({}),
    fundingSourceRef: text("funding_source_ref"),
    eligibility: jsonb("eligibility").$type<Record<string, unknown>>().default({}),
    effectiveFrom: timestamp("effective_from", { withTimezone: true }).notNull(),
    effectiveTo: timestamp("effective_to", { withTimezone: true }),
    approvalStatus: text("approval_status", { enum: ["draft", "active", "retired"] }).notNull().default("draft"),
    approvedBy: uuid("approved_by").references(() => userAccounts.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ codeVersionUq: uniqueIndex("reward_rule_version_code_version_uq").on(t.ruleCode, t.version) }),
);

export const rewardLedgerEntries = pgTable(
  "reward_ledger_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    participantRef: uuid("participant_ref").notNull(),
    rewardRuleVersionId: uuid("reward_rule_version_id").references(() => rewardRuleVersions.id, { onDelete: "set null" }),
    sourceEventId: uuid("source_event_id").references(() => collectionEvents.id, { onDelete: "set null" }),
    entryType: text("entry_type", { enum: ["earned", "pending", "redeemed", "expired", "adjusted", "reversed"] }).notNull(),
    value: numeric("value", { precision: 18, scale: 6 }).notNull(),
    currency: text("currency").notNull().default("ZAR"),
    actorId: uuid("actor_id").references(() => userAccounts.id, { onDelete: "set null" }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    reversalOfId: uuid("reversal_of_id"),
    reason: text("reason"),
  },
  (t) => ({
    participantIdx: index("reward_ledger_participant_idx").on(t.participantRef, t.occurredAt),
    orgIdx: index("reward_ledger_org_idx").on(t.orgId),
    sourceEventUq: uniqueIndex("reward_ledger_source_event_uq").on(t.sourceEventId).where(sql`source_event_id IS NOT NULL AND entry_type = 'earned'`),
  }),
);

export const rewardCatalogue = pgTable(
  "reward_catalogue",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").references(() => organisations.id, { onDelete: "restrict" }),
    rewardCode: text("reward_code").notNull(),
    version: integer("version").notNull().default(1),
    title: text("title").notNull(),
    description: text("description"),
    rewardType: text("reward_type", { enum: ["practical", "experiential", "partner_funded"] }).notNull().default("practical"),
    pointsCost: integer("points_cost").notNull(),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    redemptionLimitPerParticipant: integer("redemption_limit_per_participant"),
    validFrom: timestamp("valid_from", { withTimezone: true }).notNull().defaultNow(),
    validTo: timestamp("valid_to", { withTimezone: true }),
    status: text("status", { enum: ["draft", "active", "retired"] }).notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ codeVersionUq: uniqueIndex("reward_catalogue_code_version_uq").on(t.rewardCode, t.version) }),
);

export const redemptions = pgTable(
  "redemption",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    participantRef: uuid("participant_ref").notNull(),
    rewardCatalogueId: uuid("reward_catalogue_id").notNull().references(() => rewardCatalogue.id, { onDelete: "restrict" }),
    ledgerEntryId: uuid("ledger_entry_id").references(() => rewardLedgerEntries.id, { onDelete: "set null" }),
    pointsSpent: integer("points_spent").notNull(),
    status: text("status", { enum: ["requested", "fulfilled", "cancelled", "expired"] }).notNull().default("requested"),
    fulfilledBy: uuid("fulfilled_by").references(() => userAccounts.id, { onDelete: "set null" }),
    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
    fulfilledAt: timestamp("fulfilled_at", { withTimezone: true }),
    fulfilmentNote: text("fulfilment_note"),
  },
  (t) => ({ participantIdx: index("redemption_participant_idx").on(t.participantRef) }),
);
