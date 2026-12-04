import { pgTable, uuid, text, timestamp, index } from "drizzle-orm/pg-core";

/**
 * Public partnership enquiries. Deliberately holds only what the enquirer
 * chooses to submit: no tracking identifiers, cookies or inferred data.
 */
export const enquiries = pgTable(
  "enquiry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    organisation: text("organisation"),
    enquiryType: text("enquiry_type", {
      enum: ["university", "brand", "recovery_partner", "student", "general"],
    }).notNull(),
    message: text("message").notNull(),
    status: text("status", { enum: ["new", "in_progress", "closed"] }).notNull().default("new"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    createdIdx: index("enquiry_created_idx").on(t.createdAt),
    statusIdx: index("enquiry_status_idx").on(t.status),
  }),
);
