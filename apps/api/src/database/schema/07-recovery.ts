import { pgTable, uuid, text, timestamp, numeric, index } from "drizzle-orm/pg-core";
import { transfers } from "./06-transfers.js";
import { organisations } from "./01-tenants.js";

export const recoveryConfirmations = pgTable(
  "recovery_confirmation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transferId: uuid("transfer_id").notNull().references(() => transfers.id, { onDelete: "cascade" }).unique(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    outcome: text("outcome", { enum: ["accepted", "processed", "recycled", "rejected", "unknown"] }).notNull(),
    confirmedAmount: numeric("confirmed_amount", { precision: 18, scale: 6 }),
    weightUnit: text("weight_unit").notNull().default("kg"),
    proofReference: text("proof_reference"),
    confirmedBy: uuid("confirmed_by"),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }).notNull().defaultNow(),
    note: text("note"),
  },
  (t) => ({ transferIdx: index("recovery_confirmation_transfer_idx").on(t.transferId) }),
);
