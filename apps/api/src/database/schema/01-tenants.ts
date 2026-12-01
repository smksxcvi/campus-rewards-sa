import { pgTable, uuid, text, varchar, timestamp, date, boolean, integer, jsonb, numeric, index, uniqueIndex } from "drizzle-orm/pg-core";

export const organisations = pgTable(
  "organisation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    legalName: text("legal_name").notNull(),
    displayName: text("display_name").notNull(),
    orgType: text("org_type", { enum: ["institution", "recycler", "brand", "crsa", "buyback", "other"] }).notNull(),
    status: text("status", { enum: ["active", "suspended", "inactive"] }).notNull().default("active"),
    contractTier: text("contract_tier"),
    permittedScopes: text("permitted_scopes").array().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    legalNameIdx: index("organisation_legal_name_idx").on(t.legalName),
  }),
);

export const sites = pgTable(
  "site",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    siteCode: text("site_code").notNull(),
    name: text("name").notNull(),
    siteType: text("site_type"),
    locationCoarse: text("location_coarse"),
    activeFrom: date("active_from"),
    activeTo: date("active_to"),
    responsibleOperatorId: uuid("responsible_operator_id"),
    status: text("status", { enum: ["active", "inactive"] }).notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    orgSiteCodeUq: uniqueIndex("site_org_code_uq").on(t.orgId, t.siteCode),
    orgIdx: index("site_org_idx").on(t.orgId),
  }),
);

export const programmes = pgTable(
  "programme",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    contractRef: text("contract_ref"),
    validFrom: date("valid_from"),
    validTo: date("valid_to"),
    status: text("status", { enum: ["active", "expired", "terminated"] }).notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ orgIdx: index("programme_org_idx").on(t.orgId) }),
);
