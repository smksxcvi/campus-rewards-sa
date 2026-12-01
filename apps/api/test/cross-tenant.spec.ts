import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import * as argon2 from "argon2";
import { db, pool } from "../src/database/db.js";
import { organisations, sites, userAccounts } from "../src/database/schema/index.js";
import { materials, materialVersions } from "../src/database/schema/index.js";
import { collectionEvents } from "../src/database/schema/index.js";
import { OrganisationsService } from "../src/modules/organisations/organisations.service.js";
import { CollectionsService } from "../src/modules/collections/collections.service.js";
import { ForbiddenException } from "@nestjs/common";

describe("cross-tenant isolation (E1.7)", () => {
  const orgSvc = new OrganisationsService();
  const collSvc = new CollectionsService();
  let orgAId: string;
  let orgBId: string;
  let userA: { sub: string; orgId: string; roles: string[] };
  let userB: { sub: string; orgId: string; roles: string[] };

  beforeAll(async () => {
    const [a] = await db.insert(organisations).values({ legalName: "Tenant A (test)", displayName: "A", orgType: "institution", status: "active", permittedScopes: [] }).returning();
    const [b] = await db.insert(organisations).values({ legalName: "Tenant B (test)", displayName: "B", orgType: "institution", status: "active", permittedScopes: [] }).returning();
    orgAId = a.id;
    orgBId = b.id;
    const hash = await argon2.hash("test-pw");
    const [ua] = await db.insert(userAccounts).values({ orgId: orgAId, role: "org_admin", accountStatus: "active", authProvider: "embedded", contactEmail: `a-${Date.now()}@t.invalid`, passwordHash: hash }).returning();
    const [ub] = await db.insert(userAccounts).values({ orgId: orgBId, role: "org_admin", accountStatus: "active", authProvider: "embedded", contactEmail: `b-${Date.now()}@t.invalid`, passwordHash: hash }).returning();
    userA = { sub: ua.id, orgId: orgAId, roles: ["org_admin"] };
    userB = { sub: ub.id, orgId: orgBId, roles: ["org_admin"] };
  });

  afterAll(async () => {
    await db.delete(collectionEvents).where(eq(collectionEvents.orgId, orgBId));
    await db.delete(materialVersions).where(eq(materialVersions.materialId, (await db.select().from(materials).where(eq(materials.orgId, orgBId)))[0]?.id ?? "00000000-0000-0000-0000-000000000000"));
    await db.delete(materials).where(eq(materials.orgId, orgBId));
    await db.delete(sites).where(eq(sites.orgId, orgBId));
    await db.delete(userAccounts).where(eq(userAccounts.orgId, orgAId));
    await db.delete(userAccounts).where(eq(userAccounts.orgId, orgBId));
    await db.delete(organisations).where(eq(organisations.id, orgAId));
    await db.delete(organisations).where(eq(organisations.id, orgBId));
    await pool.end();
  });

  it("org A cannot read org B by id (no existence leak)", async () => {
    await expect(orgSvc.findById(orgBId, userA)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("org B cannot read org A by id", async () => {
    await expect(orgSvc.findById(orgAId, userB)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("org A list excludes org B", async () => {
    const list = await orgSvc.listForUser(userA);
    expect(list.map((o: any) => o.id)).not.toContain(orgBId);
    expect(list.map((o: any) => o.id)).toContain(orgAId);
  });

  it("org A collection list excludes org B events", async () => {
    const [siteB] = await db.insert(sites).values({ orgId: orgBId, siteCode: "B-1", name: "B site", status: "active" }).returning();
    const [matB] = await db.insert(materials).values({ orgId: orgBId, materialCode: "PET-TEST-B" }).returning();
    const [mvB] = await db.insert(materialVersions).values({ materialId: matB.id, version: 1, displayLabel: "PET", family: "plastics", standardUnit: "kg", effectiveFrom: "2026-01-01", approvalStatus: "active" }).returning();
    await db.insert(collectionEvents).values({ orgId: orgBId, siteId: siteB.id, materialVersionId: mvB.id, occurredAt: new Date(), sourceChannel: "manual", measurementMethod: "manual", status: "submitted", recordVersion: 1 });
    const aList = await collSvc.listForUser(userA);
    expect(aList.every((e: any) => e.orgId === orgAId)).toBe(true);
    // cleanup of the event
    await db.delete(collectionEvents).where(eq(collectionEvents.orgId, orgBId));
  });
});
