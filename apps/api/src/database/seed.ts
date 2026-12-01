import { eq } from "drizzle-orm";
import * as argon2 from "argon2";
import { db, pool } from "./db.js";
import { organisations, sites, programmes, userAccounts, materials, materialVersions } from "./schema/index.js";

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("seed:synthetic refuses to run in production");
  }

  // Idempotent: skip if already seeded.
  const existing = await db.select().from(organisations).where(eq(organisations.legalName, "University of Pretoria (synthetic pilot)")).limit(1);
  if (existing.length > 0) {
    console.log("Seed already present — skipping.");
    await pool.end();
    return;
  }

  const [org] = await db.insert(organisations).values({
    legalName: "University of Pretoria (synthetic pilot)",
    displayName: "UP (synthetic)",
    orgType: "institution",
    contractTier: "pilot",
    permittedScopes: ["collections", "transfers", "reports"],
  }).returning();

  const [site] = await db.insert(sites).values({
    orgId: org.id,
    siteCode: "UP-HAT-01",
    name: "Hatfield campus — collection point 1 (synthetic)",
    siteType: "campus_collection_point",
    locationCoarse: "Hatfield, Pretoria (coarse)",
    status: "active",
  }).returning();

  await db.insert(programmes).values({
    orgId: org.id,
    name: "UP PET/HDPE/metal pilot (synthetic)",
    contractRef: "SYNTH-UP-2026-001",
    status: "active",
  });

  // Materials (PET, HDPE #2, metal) — versioned catalogue.
  for (const m of [
    { code: "PET", label: "PET bottles", family: "plastics" },
    { code: "HDPE2", label: "HDPE #2", family: "plastics" },
    { code: "METAL", label: "Metal packaging", family: "metals" },
  ]) {
    const [mat] = await db.insert(materials).values({ orgId: org.id, materialCode: m.code }).returning();
    await db.insert(materialVersions).values({
      materialId: mat.id,
      version: 1,
      displayLabel: m.label,
      family: m.family,
      acceptedForms: ["clean", "rinsed"],
      rejectedForms: ["contaminated", "mixed"],
      standardUnit: "kg",
      reportingCategory: m.code.toLowerCase(),
      effectiveFrom: new Date("2026-01-01"),
      approvalStatus: "active",
    });
  }

  const passwordHash = await argon2.hash("DevOnly!ChangeMe-2026", { type: argon2.argon2id });
  await db.insert(userAccounts).values([
    { orgId: null, role: "platform_admin", accountStatus: "active", authProvider: "embedded", contactEmail: "platform.admin@crsa.invalid", passwordHash, mfaEnabled: false },
    { orgId: org.id, role: "org_admin", accountStatus: "active", authProvider: "embedded", contactEmail: "up.admin@crsa.invalid", passwordHash, mfaEnabled: false, siteAssignments: [site.id] },
    { orgId: org.id, role: "collector", accountStatus: "active", authProvider: "embedded", contactEmail: "collector@crsa.invalid", passwordHash, siteAssignments: [site.id] },
    { orgId: org.id, role: "verifier", accountStatus: "active", authProvider: "embedded", contactEmail: "verifier@crsa.invalid", passwordHash, siteAssignments: [site.id] },
  ]);

  console.log("Seeded synthetic UP pilot organisation, site, catalogue and users.");
  console.log("Dev password for all seeded accounts: DevOnly!ChangeMe-2026 (NEVER use in production)");
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
