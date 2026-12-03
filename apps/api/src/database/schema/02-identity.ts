import { pgTable, uuid, text, timestamp, boolean, integer, jsonb, index, uniqueIndex } from "drizzle-orm/pg-core";
import { organisations, sites } from "./01-tenants.js";

export const userAccounts = pgTable(
  "user_account",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").references(() => organisations.id, { onDelete: "restrict" }),
    role: text("role", {
      enum: ["platform_admin", "org_admin", "collector", "verifier", "transfers_officer", "finance_reporter"],
    }).notNull(),
    siteAssignments: uuid("site_assignments").array().notNull().default([]),
    accountStatus: text("account_status", { enum: ["invited", "active", "disabled"] }).notNull().default("invited"),
    authProvider: text("auth_provider").notNull().default("embedded"),
    authSubject: text("auth_subject"),
    mfaEnabled: boolean("mfa_enabled").notNull().default(false),
    mfaSecret: text("mfa_secret"), // restricted; TOTP secret, at-rest encrypted by DB
    failedLoginCount: integer("failed_login_count").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    sessionsRevokedAt: timestamp("sessions_revoked_at", { withTimezone: true }),
    contactEmail: text("contact_email"),
    passwordHash: text("password_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  },
  (t) => ({
    orgIdx: index("user_account_org_idx").on(t.orgId),
    emailUq: uniqueIndex("user_account_contact_email_uq").on(t.contactEmail),
  }),
);

export const orgScopeGrants = pgTable(
  "org_scope_grant",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull().references(() => userAccounts.id, { onDelete: "cascade" }),
    scopeType: text("scope_type", { enum: ["org", "site", "programme", "data_category"] }).notNull(),
    scopeRefId: uuid("scope_ref_id"),
    permissions: text("permissions").array().notNull().default([]),
    validFrom: timestamp("valid_from", { withTimezone: true }).notNull().defaultNow(),
    validTo: timestamp("valid_to", { withTimezone: true }),
    grantedBy: uuid("granted_by").references(() => userAccounts.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ userIdx: index("org_scope_grant_user_idx").on(t.userId) }),
);

export const participantProfiles = pgTable(
  "participant_profile",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
    pseudonymousRef: text("pseudonymous_ref").notNull(),
    institutionMembershipRef: text("institution_membership_ref"),
    rewardEligible: boolean("reward_eligible").notNull().default(true),
    contactPreference: text("contact_preference"),
    privacyPreferences: jsonb("privacy_preferences").$type<Record<string, unknown>>().default({}),
    status: text("status", { enum: ["active", "suspended", "deleted"] }).notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ orgIdx: index("participant_profile_org_idx").on(t.orgId) }),
);
