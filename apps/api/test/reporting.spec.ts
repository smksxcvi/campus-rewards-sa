import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import * as argon2 from "argon2";
import { db, pool } from "../src/database/db.js";
import { organisations, sites, userAccounts } from "../src/database/schema/index.js";
import { materials, materialVersions } from "../src/database/schema/index.js";
import { collectionEvents, eventQuantities } from "../src/database/schema/index.js";
import { ReportingService } from "../src/modules/reporting/reporting.service.js";

describe("reporting M1–M4 smoke (tenant-scoped)", () => {
  const svc = new ReportingService();
  let orgId: string;
  let siteId: string;
  let mvId: string;
  let userId: string;
  const from = "2026-01-01T00:00:00Z";
  const to = "2026-12-31T23:59:59Z";

  beforeAll(async () => {
    const [org] = await db.insert(organisations).values({ legalName: "Rep Org (test)", displayName: "R", orgType: "institution", status: "active", permittedScopes: [] }).returning();
    orgId = org.id;
    const [site] = await db.insert(sites).values({ orgId, siteCode: "R-1", name: "R site", status: "active" }).returning();
    siteId = site.id;
    const [mat] = await db.insert(materials).values({ orgId, materialCode: "PET-R" }).returning();
    const [mv] = await db.insert(materialVersions).values({ materialId: mat.id, version: 1, displayLabel: "PET", family: "plastics", standardUnit: "kg", effectiveFrom: "2026-01-01", approvalStatus: "active" }).returning();
    mvId = mv.id;
    const hash = await argon2.hash("test-pw");
    const [u] = await db.insert(userAccounts).values({ orgId, role: "org_admin", accountStatus: "active", authProvider: "embedded", contactEmail: `r-${Date.now()}@t.invalid`, passwordHash: hash }).returning();
    userId = u.id;
    const [ev] = await db.insert(collectionEvents).values({ orgId, siteId, materialVersionId: mvId, occurredAt: new Date("2026-06-15"), sourceChannel: "manual", measurementMethod: "manual", status: "accepted", recordVersion: 1 }).returning();
    await db.insert(eventQuantities).values({ eventId: ev.id, submittedQuantity: "100", acceptedQuantity: "96", rejectedQuantity: "4", quantityUnit: "kg", weightUnit: "kg" });
  });

  afterAll(async () => {
    await db.delete(eventQuantities);
    await db.delete(collectionEvents).where(eq(collectionEvents.orgId, orgId));
    await db.delete(materialVersions).where(eq(materialVersions.materialId, (await db.select().from(materials).where(eq(materials.orgId, orgId)))[0]?.id ?? "00000000-0000-0000-0000-000000000000"));
    await db.delete(materials).where(eq(materials.orgId, orgId));
    await db.delete(sites).where(eq(sites.orgId, orgId));
    await db.delete(userAccounts).where(eq(userAccounts.orgId, orgId));
    await db.delete(organisations).where(eq(organisations.id, orgId));
    await pool.end();
  });

  it("M1 submitted = 100", async () => { expect((await svc.m1Submitted(orgId, from, to)).value).toBe(100); });
  it("M2 accepted (collection) = 96", async () => { expect((await svc.m2Accepted(orgId, "collection", from, to)).value).toBe(96); });
  it("M4 rejected = 4", async () => { expect((await svc.m4Rejected(orgId, from, to)).value).toBe(4); });
  it("M3 downstream-confirmed = 0 (no recovery_confirmation) with unknowns reported", async () => {
    const r = await svc.m3DownstreamConfirmed(orgId, from, to);
    expect(r.value).toBe(0);
    expect(r.unknownTransfers).toBeGreaterThanOrEqual(0);
  });
  it("M7 material mix has PET-R row", async () => {
    const r = await svc.m7MaterialMix(orgId, from, to);
    expect(r.rows.some((x: any) => x.key === "PET-R")).toBe(true);
  });
  it("tenant isolation: other org gets 0", async () => {
    const r = await svc.m1Submitted("00000000-0000-0000-0000-000000000000", from, to);
    expect(r.value).toBe(0);
  });
});
