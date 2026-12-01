import { pgTable, uuid, text, timestamp, date, boolean, integer, jsonb, index, uniqueIndex } from "drizzle-orm/pg-core";
import { organisations } from "./01-tenants.js";

export const materials = pgTable(
  "material",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").references(() => organisations.id, { onDelete: "restrict" }),
    materialCode: text("material_code").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ codeUq: uniqueIndex("material_code_uq").on(t.materialCode) }),
);

export const materialVersions = pgTable(
  "material_version",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    materialId: uuid("material_id").notNull().references(() => materials.id, { onDelete: "restrict" }),
    version: integer("version").notNull(),
    displayLabel: text("display_label").notNull(),
    family: text("family").notNull(),
    acceptedForms: text("accepted_forms").array().notNull().default([]),
    rejectedForms: text("rejected_forms").array().notNull().default([]),
    standardUnit: text("standard_unit", { enum: ["kg", "unit", "litre"] }).notNull().default("kg"),
    contaminationRule: text("contamination_rule"),
    reportingCategory: text("reporting_category"),
    effectiveFrom: date("effective_from").notNull(),
    effectiveTo: date("effective_to"),
    approvalStatus: text("approval_status", { enum: ["draft", "active", "retired"] }).notNull().default("draft"),
    approvedBy: uuid("approved_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    materialVersionUq: uniqueIndex("material_version_uq").on(t.materialId, t.version),
    materialIdx: index("material_version_material_idx").on(t.materialId),
  }),
);
