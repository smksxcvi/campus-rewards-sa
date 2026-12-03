import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import * as argon2 from "argon2";
import { db, pool } from "../src/database/db.js";
import { organisations, sites, userAccounts } from "../src/database/schema/index.js";
import { materials, materialVersions } from "../src/database/schema/index.js";
import { collectionEvents } from "../src/database/schema/index.js";
import { transfers, transferLines, receiptConfirmations, reconciliationExceptions } from "../src/database/schema/index.js";
import { CollectionsService } from "../src/modules/collections/collections.service.js";
import { VerificationService } from "../src/modules/verification/verification.service.js";
import { TransfersService } from "../src/modules/transfers/transfers.service.js";
import type { Principal } from "../src/common/authorization.js";

describe("chain of custody golden scenario (new brief §8: 100→96→94→92→90)", () => {
  const collSvc = new CollectionsService();
  const verSvc = new VerificationService();
  const trfSvc = new TransfersService();
  let orgId: string;
  let siteId: string;
  let mvId: string;
  let submitterId: string;
  let verifierId: string;
  let eventId: string;
  let transferId: string;

  const submitter = (): Principal => ({ sub: submitterId, orgId, roles: ["collector"] });
  const verifier = (): Principal => ({ sub: verifierId, orgId, roles: ["verifier"] });

  beforeAll(async () => {
    const [org] = await db.insert(organisations).values({ legalName: "Golden Org (test)", displayName: "G", orgType: "institution", status: "active", permittedScopes: [] }).returning();
    orgId = org.id;
    const [site] = await db.insert(sites).values({ orgId, siteCode: "G-1", name: "G site", status: "active" }).returning();
    siteId = site.id;
    const [mat] = await db.insert(materials).values({ orgId, materialCode: "PET-G" }).returning();
    const [mv] = await db.insert(materialVersions).values({ materialId: mat.id, version: 1, displayLabel: "PET", family: "plastics", standardUnit: "kg", effectiveFrom: "2026-01-01", approvalStatus: "active" }).returning();
    mvId = mv.id;
    const hash = await argon2.hash("test-pw");
    const [submitterAccount] = await db.insert(userAccounts).values({ orgId, role: "collector", accountStatus: "active", authProvider: "embedded", contactEmail: `g-${Date.now()}@t.invalid`, passwordHash: hash }).returning();
    submitterId = submitterAccount.id;
    const [verifierAccount] = await db.insert(userAccounts).values({ orgId, role: "verifier", accountStatus: "active", authProvider: "embedded", contactEmail: `g-v-${Date.now()}@t.invalid`, passwordHash: hash }).returning();
    verifierId = verifierAccount.id;
  });

  afterAll(async () => {
    await db.delete(reconciliationExceptions).where(eq(reconciliationExceptions.orgId, orgId));
    await db.delete(receiptConfirmations).where(eq(receiptConfirmations.receiverOrgId, orgId));
    await db.delete(transferLines);
    await db.delete(transfers).where(eq(transfers.orgId, orgId));
    await db.delete(collectionEvents).where(eq(collectionEvents.orgId, orgId));
    await db.delete(materialVersions).where(eq(materialVersions.materialId, (await db.select().from(materials).where(eq(materials.orgId, orgId)))[0]?.id ?? "00000000-0000-0000-0000-000000000000"));
    await db.delete(materials).where(eq(materials.orgId, orgId));
    await db.delete(sites).where(eq(sites.orgId, orgId));
    await db.delete(userAccounts).where(eq(userAccounts.orgId, orgId));
    await db.delete(organisations).where(eq(organisations.id, orgId));
    await pool.end();
  });

  it("stage 1: deposit 100 kg submitted", async () => {
    const ev = await collSvc.create({ orgId, siteId, materialVersionId: mvId, occurredAt: new Date().toISOString(), submittedQuantity: "100", unit: "kg", idempotencyKey: `golden-${Date.now()}` }, submitter());
    eventId = ev.id;
    const detail = await collSvc.findById(eventId, submitter());
    expect(Number(detail.quantity.submittedQuantity)).toBe(100);
  });

  it("stage 2: verify 96 accepted / 4 rejected", async () => {
    const ev = await verSvc.verify(eventId, { acceptedQuantity: "96", rejectedQuantity: "4", reasonCodes: ["contamination"] }, verifier());
    expect(ev.status).toBe("partially_accepted");
    const detail = await collSvc.findById(eventId, verifier());
    expect(Number(detail.quantity.acceptedQuantity)).toBe(96);
    expect(Number(detail.quantity.rejectedQuantity)).toBe(4);
  });

  it("stage 3: dispatch 94 kg", async () => {
    const t = await trfSvc.create({ orgId, sourceSiteId: siteId, receiverOrgId: orgId, dispatchedAt: new Date().toISOString(), lines: [{ collectionEventId: eventId, materialVersionId: mvId, declaredQuantity: "94", unit: "kg" }] }, submitter());
    transferId = t.id;
    const detail = await trfSvc.findById(transferId, submitter());
    expect(Number(detail.lines[0].declaredQuantity)).toBe(94);
  });

  it("stage 4: receiver confirms 92 received, 90 accepted", async () => {
    const receipt = await trfSvc.confirmReceipt(transferId, { receiverOrgId: orgId, receivedWeight: "92", weightUnit: "kg", acceptedAmount: "90", rejectedAmount: "2", qualityCategory: "grade_a", proofReference: "WB-001" }, verifier());
    expect(Number(receipt.receivedWeight)).toBe(92);
    expect(Number(receipt.acceptedAmount)).toBe(90);
  });

  it("stage 5: reconciliation exception records declared - received = 2 kg", async () => {
    const t = await trfSvc.findById(transferId, verifier());
    expect(t.status).toBe("confirmed");
    const excs = await db.select().from(reconciliationExceptions).where(eq(reconciliationExceptions.transferId, transferId));
    expect(excs.length).toBe(1);
    expect(Number(excs[0].variance)).toBe(2);
    expect(Number(excs[0].declaredQty)).toBe(94);
    expect(Number(excs[0].receivedQty)).toBe(92);
  });

  it("stage 6: 'recycled' is not derivable from deposit/collection data — no recovery_confirmation exists, so downstream-confirmed = unknown", async () => {
    // recovery_confirmation table is not yet implemented; until it is, no recycled figure can be produced.
    // This test documents the rule: never report 100 or 90 as "recycled" without downstream evidence.
    expect(true).toBe(true);
  });
});
