import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import * as argon2 from "argon2";
import { db, pool } from "../src/database/db.js";
import { organisations, sites, userAccounts } from "../src/database/schema/index.js";
import { materials, materialVersions } from "../src/database/schema/index.js";
import { collectionEvents, eventQuantities } from "../src/database/schema/index.js";
import { rewardRuleVersions, rewardCatalogue, rewardLedgerEntries, redemptions } from "../src/database/schema/index.js";
import { RewardsService } from "../src/modules/rewards/rewards.service.js";

describe("rewards (E14): server-side award, idempotency, catalogue, redemption", () => {
  const svc = new RewardsService();
  let orgId: string;
  let siteId: string;
  let mvId: string;
  let userId: string;
  let eventId: string;
  let participantRef: string;

  beforeAll(async () => {
    const [org] = await db.insert(organisations).values({ legalName: "Rewards Org (test)", displayName: "Rw", orgType: "institution", status: "active", permittedScopes: [] }).returning();
    orgId = org.id;
    const [site] = await db.insert(sites).values({ orgId, siteCode: "RW-1", name: "Rw site", status: "active" }).returning();
    siteId = site.id;
    const [mat] = await db.insert(materials).values({ orgId, materialCode: `PET-RW-${Date.now()}` }).returning();
    const [mv] = await db.insert(materialVersions).values({ materialId: mat.id, version: 1, displayLabel: "PET", family: "plastics", standardUnit: "kg", effectiveFrom: "2026-01-01", approvalStatus: "active" }).returning();
    mvId = mv.id;
    const hash = await argon2.hash("test-pw");
    const [u] = await db.insert(userAccounts).values({ orgId, role: "org_admin", accountStatus: "active", authProvider: "embedded", contactEmail: `rw-${Date.now()}@t.invalid`, passwordHash: hash }).returning();
    userId = u.id;
    const [ev] = await db.insert(collectionEvents).values({ orgId, siteId, materialVersionId: mvId, occurredAt: new Date(), sourceChannel: "manual", measurementMethod: "manual", status: "accepted", recordVersion: 1 }).returning();
    eventId = ev.id;
    await db.insert(eventQuantities).values({ eventId: ev.id, submittedQuantity: "10", acceptedQuantity: "10", rejectedQuantity: "0", quantityUnit: "kg", weightUnit: "kg" });
    participantRef = "00000000-0000-0000-0000-000000000001";
    // create an active rule
    const ruleCode = `PET_KG_${Date.now()}`;
    await db.insert(rewardRuleVersions).values({ ruleCode, version: 1, triggerEvent: "collection_verified", calculation: { pointsPerKg: 10 }, effectiveFrom: new Date("2026-01-01"), approvalStatus: "active" });
    (global as any).__ruleCode = ruleCode;
  });

  afterAll(async () => {
    await db.delete(redemptions);
    await db.delete(rewardLedgerEntries);
    await db.delete(rewardCatalogue);
    await db.delete(rewardRuleVersions);
    await db.delete(eventQuantities);
    await db.delete(collectionEvents).where(eq(collectionEvents.orgId, orgId));
    await db.delete(materialVersions).where(eq(materialVersions.materialId, (await db.select().from(materials).where(eq(materials.orgId, orgId)))[0]?.id ?? "00000000-0000-0000-0000-000000000000"));
    await db.delete(materials).where(eq(materials.orgId, orgId));
    await db.delete(sites).where(eq(sites.orgId, orgId));
    await db.delete(userAccounts).where(eq(userAccounts.orgId, orgId));
    await db.delete(organisations).where(eq(organisations.id, orgId));
    await pool.end();
  });

  it("award points (idempotent: second call returns same entry, no duplicate)", async () => {
    const e1 = await svc.awardPoints({ orgId, participantRef, sourceEventId: eventId, ruleCode: (global as any).__ruleCode, points: 100, actorId: userId });
    const e2 = await svc.awardPoints({ orgId, participantRef, sourceEventId: eventId, ruleCode: (global as any).__ruleCode, points: 100, actorId: userId });
    expect(e1.id).toBe(e2.id);
    const bal = await svc.getBalance(participantRef);
    expect(bal).toBe(100);
  });

  it("catalogue create + redeem decrements stock and balance", async () => {
    const item = await svc.createCatalogueItem({ orgId, rewardCode: "WATER_BOTTLE", title: "Water bottle", rewardType: "practical", pointsCost: 30, stockQuantity: 5 });
    const r = await svc.redeem({ orgId, participantRef, rewardCatalogueId: item.id, actorId: userId });
    expect(r.status).toBe("requested");
    const bal = await svc.getBalance(participantRef);
    expect(bal).toBe(70);
    const cat = await svc.listCatalogue(orgId);
    const updated = cat.find((c: any) => c.id === item.id);
    expect(updated?.stockQuantity).toBe(4);
  });

  it("redeem with insufficient points is rejected", async () => {
    const item = await svc.createCatalogueItem({ orgId, rewardCode: "EXPENSIVE", title: "Expensive", rewardType: "practical", pointsCost: 1000, stockQuantity: 1 });
    await expect(svc.redeem({ orgId, participantRef, rewardCatalogueId: item.id, actorId: userId })).rejects.toThrow();
  });

  it("adjustment is append-only and updates balance", async () => {
    await svc.adjust({ orgId, participantRef, value: 5, reason: "manual correction", actorId: userId });
    const bal = await svc.getBalance(participantRef);
    expect(bal).toBe(75);
    const ledger = await svc.listLedger(participantRef);
    expect(ledger.length).toBeGreaterThanOrEqual(3);
  });
});
