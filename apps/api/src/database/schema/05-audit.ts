import { pgTable, uuid, text, timestamp, boolean, jsonb, index } from "drizzle-orm/pg-core";
import { organisations, sites } from "./01-tenants.js";
import { userAccounts } from "./02-identity.js";

export const auditEvents = pgTable(
  "audit_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").references(() => organisations.id, { onDelete: "restrict" }),
    actorId: uuid("actor_id").references(() => userAccounts.id, { onDelete: "set null" }),
    actorType: text("actor_type", { enum: ["user", "service", "system"] }).notNull().default("user"),
    action: text("action").notNull(),
    objectType: text("object_type").notNull(),
    objectId: uuid("object_id"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    success: boolean("success").notNull().default(true),
    failureReason: text("failure_reason"),
    reason: text("reason"),
    correlationId: text("correlation_id"),
    beforeAfter: jsonb("before_after"),
    sourceIp: text("source_ip"),
  },
  (t) => ({
    orgOccurredIdx: index("audit_event_org_occurred_idx").on(t.orgId, t.occurredAt),
    objectIdx: index("audit_event_object_idx").on(t.objectType, t.objectId),
  }),
);
