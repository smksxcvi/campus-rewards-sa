import { pgTable, uuid, text, timestamp, index } from "drizzle-orm/pg-core";
import { userAccounts } from "./02-identity.js";

export const mfaRecoveryCodes = pgTable(
  "mfa_recovery_code",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => userAccounts.id, { onDelete: "cascade" }),
    codeHash: text("code_hash").notNull(), // hashed (Argon2id or sha256 salted); never plaintext
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ userIdx: index("mfa_recovery_code_user_idx").on(t.userId) }),
);
