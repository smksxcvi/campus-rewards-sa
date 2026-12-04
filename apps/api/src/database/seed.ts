import { and, eq } from "drizzle-orm";
import * as argon2 from "argon2";
import { db, pool } from "./db.js";
import { assertSafeDemoDatabase } from "./safety.js";
import {
  organisations,
  sites,
  programmes,
  userAccounts,
  materials,
  materialVersions,
  collectionEvents,
  eventQuantities,
  eventStatusHistory,
  evidenceAttachments,
  transfers,
  transferLines,
  receiptConfirmations,
  reconciliationExceptions,
  recoveryConfirmations,
  auditEvents,
  rewardCatalogue,
  rewardLedgerEntries,
  rewardRuleVersions,
  participantProfiles,
} from "./schema/index.js";

const DEMO_PASSWORD = process.env.CRSA_DEMO_PASSWORD;

/**
 * Deterministic demo dataset for the six staff dashboards.
 *
 * Idempotent: every row is matched by a natural key or fixed id, so the seed
 * can run repeatedly. Use `pnpm db:demo:reset` for a clean rebuild.
 */

const EVENT = {
  petTransferred: "e0000001-0000-4000-8000-000000000001",
  hdpeTransferred: "e0000002-0000-4000-8000-000000000002",
  metalRejected: "e0000003-0000-4000-8000-000000000003",
  petPending: "e0000004-0000-4000-8000-000000000004",
  hdpeSubmitted: "e0000005-0000-4000-8000-000000000005",
  metalDraft: "e0000006-0000-4000-8000-000000000006",
  petAcceptedToday: "e0000007-0000-4000-8000-000000000007",
} as const;

const EVIDENCE = {
  petTransferred: "d0000001-0000-4000-8000-000000000001",
  hdpeTransferred: "d0000002-0000-4000-8000-000000000002",
  hdpeSubmitted: "d0000005-0000-4000-8000-000000000005",
  petAcceptedToday: "d0000007-0000-4000-8000-000000000007",
} as const;

const TRANSFER = {
  dispatched: "f0000001-0000-4000-8000-000000000001",
  confirmed: "f0000002-0000-4000-8000-000000000002",
} as const;

const CHECKSUM = "9f2c1e7d4b6a8c0e3f5a7b9d1c2e4f608a1b3c5d7e9f0a2b4c6d8e0f1a3b5c7d";

async function main() {
  assertSafeDemoDatabase();
  if (!DEMO_PASSWORD || DEMO_PASSWORD.length < 16) {
    throw new Error("Set CRSA_DEMO_PASSWORD to a unique local-only password of at least 16 characters before seeding.");
  }

  const now = new Date();
  const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 60 * 60 * 1000);
  // Demo metrics are month-to-date, so keep them inside the current SAST month.
  // On the first day of a month this compresses the story into that day; it never
  // places events in the future or in the previous period.
  const sastNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const monthStart = new Date(
    Date.UTC(sastNow.getUTCFullYear(), sastNow.getUTCMonth(), 1) - 2 * 60 * 60 * 1000,
  );
  const at = (hoursBack: number) =>
    new Date(Math.max(monthStart.getTime(), now.getTime() - hoursBack * 60 * 60 * 1000));
  const passwordHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id });

  await db.transaction(async (tx) => {
    async function ensureOrg(
      legalName: string,
      values: { displayName: string; orgType: "institution" | "recycler"; contractTier: string; permittedScopes: string[] },
    ) {
      const [existing] = await tx.select().from(organisations).where(eq(organisations.legalName, legalName)).limit(1);
      if (existing) return existing;
      const [created] = await tx.insert(organisations).values({ legalName, ...values }).returning();
      return created;
    }

    async function ensureSite(orgId: string, siteCode: string, values: { name: string; siteType: string; locationCoarse: string }) {
      const [existing] = await tx
        .select()
        .from(sites)
        .where(and(eq(sites.orgId, orgId), eq(sites.siteCode, siteCode)))
        .limit(1);
      if (existing) return existing;
      const [created] = await tx.insert(sites).values({ orgId, siteCode, ...values }).returning();
      return created;
    }

    async function ensureProgramme(orgId: string, name: string, contractRef: string) {
      const [existing] = await tx
        .select()
        .from(programmes)
        .where(and(eq(programmes.orgId, orgId), eq(programmes.contractRef, contractRef)))
        .limit(1);
      if (existing) return existing;
      const [created] = await tx
        .insert(programmes)
        .values({ orgId, name, contractRef, validFrom: "2026-01-01", status: "active" })
        .returning();
      return created;
    }

    async function ensureMaterial(code: string, label: string, family: string) {
      let [material] = await tx.select().from(materials).where(eq(materials.materialCode, code)).limit(1);
      if (!material) {
        [material] = await tx.insert(materials).values({ orgId: up.id, materialCode: code }).returning();
      }
      let [version] = await tx
        .select()
        .from(materialVersions)
        .where(and(eq(materialVersions.materialId, material.id), eq(materialVersions.version, 1)))
        .limit(1);
      if (!version) {
        [version] = await tx
          .insert(materialVersions)
          .values({
            materialId: material.id,
            version: 1,
            displayLabel: label,
            family,
            acceptedForms: ["clean", "rinsed"],
            rejectedForms: ["contaminated", "mixed"],
            standardUnit: "kg",
            reportingCategory: code.toLowerCase(),
            effectiveFrom: "2026-01-01",
            approvalStatus: "active",
          })
          .returning();
      }
      return version;
    }

    async function ensureUser(input: {
      email: string;
      role: "platform_admin" | "org_admin" | "collector" | "verifier" | "transfers_officer" | "finance_reporter";
      orgId: string | null;
      siteIds: string[];
    }) {
      const [existing] = await tx
        .select()
        .from(userAccounts)
        .where(eq(userAccounts.contactEmail, input.email))
        .limit(1);
      if (existing) return existing;
      const [created] = await tx
        .insert(userAccounts)
        .values({
          orgId: input.orgId,
          role: input.role,
          accountStatus: "active",
          authProvider: "embedded",
          contactEmail: input.email,
          passwordHash,
          mfaEnabled: false,
          siteAssignments: input.siteIds,
        })
        .returning();
      return created;
    }

    interface EventHistory {
      from: string | null;
      to: string;
      actorId: string;
      at: Date;
      note?: string;
    }

    async function ensureEvent(input: {
      id: string;
      reference: string;
      materialVersionId: string;
      occurredAt: Date;
      status: "draft" | "submitted" | "pending_verification" | "accepted" | "partially_accepted" | "rejected" | "transferred";
      submitterId: string;
      verifierId?: string;
      reasonCodes?: string[];
      evidenceId?: string;
      quantities: {
        submitted: string;
        accepted: string | null;
        rejected: string;
        contaminationPct: string | null;
        qualityCategory?: string;
      };
      history: EventHistory[];
    }) {
      const [created] = await tx
        .insert(collectionEvents)
        .values({
          id: input.id,
          orgId: up.id,
          siteId: hatfield.id,
          programmeId: programme.id,
          materialVersionId: input.materialVersionId,
          occurredAt: input.occurredAt,
          sourceChannel: "manual",
          submitterId: input.submitterId,
          verifierId: input.verifierId ?? null,
          measurementMethod: "scale",
          status: input.status,
          reasonCodes: input.reasonCodes ?? [],
          evidencePrimaryId: input.evidenceId ?? null,
          idempotencyKey: `demo-${input.id}`,
          sourceSystemRef: input.reference,
        })
        .onConflictDoNothing({ target: collectionEvents.id })
        .returning();
      const eventId = created?.id ?? input.id;

      // Re-running the seed must repair a partial event (for example, an event
      // created by an earlier seed version before quantities were written).
      await tx
        .insert(eventQuantities)
        .values({
          eventId,
          grossWeight: input.quantities.submitted,
          netWeight: input.quantities.submitted,
          weightUnit: "kg",
          submittedQuantity: input.quantities.submitted,
          acceptedQuantity: input.quantities.accepted,
          rejectedQuantity: input.quantities.rejected,
          quantityUnit: "kg",
          measurementConfidence: "device",
          qualityCategory: input.quantities.qualityCategory ?? null,
          contaminationPct: input.quantities.contaminationPct,
        })
        .onConflictDoNothing({ target: eventQuantities.eventId });

      const [historyRow] = await tx
        .select({ id: eventStatusHistory.id })
        .from(eventStatusHistory)
        .where(eq(eventStatusHistory.eventId, eventId))
        .limit(1);
      if (!historyRow && input.history.length > 0) {
        await tx.insert(eventStatusHistory).values(
          input.history.map((entry) => ({
            eventId,
            fromStatus: entry.from,
            toStatus: entry.to,
            actorId: entry.actorId,
            occurredAt: entry.at,
            note: entry.note ?? null,
          })),
        );
      }

      if (input.evidenceId) {
        await tx
          .insert(evidenceAttachments)
          .values({
            id: input.evidenceId,
            orgId: up.id,
            eventId,
            attachmentType: "photo",
            objectKey: `demo/collections/${eventId}.jpg`,
            checksumSha256: CHECKSUM,
            sizeBytes: 184_320,
            contentType: "image/jpeg",
            uploadedBy: input.submitterId,
            uploadedAt: input.occurredAt,
            accessClassification: "internal",
            malwareScanStatus: "clean",
            scannedAt: input.occurredAt,
          })
          .onConflictDoNothing({ target: evidenceAttachments.id });
      }
    }

    async function ensureTransfer(input: {
      id: string;
      eventId: string;
      materialVersionId: string;
      declaredQuantity: string;
      dispatchedAt: Date;
      status: "dispatched" | "confirmed";
      receivedAt?: Date;
      proofReference: string;
    }) {
      const [created] = await tx
        .insert(transfers)
        .values({
          id: input.id,
          orgId: up.id,
          sourceSiteId: hatfield.id,
          receiverOrgId: recycler.id,
          receiverSiteId: recyclerSite.id,
          dispatchedAt: input.dispatchedAt,
          receivedAt: input.receivedAt ?? null,
          proofReference: input.proofReference,
          status: input.status,
          createdBy: transfersUser.id,
          idempotencyKey: `demo-${input.id}`,
        })
        .onConflictDoNothing({ target: transfers.id })
        .returning();
      const transferId = created?.id ?? input.id;
      const [line] = await tx
        .select({ id: transferLines.id })
        .from(transferLines)
        .where(eq(transferLines.transferId, transferId))
        .limit(1);
      if (!line) {
        await tx.insert(transferLines).values({
          transferId,
          collectionEventId: input.eventId,
          materialVersionId: input.materialVersionId,
          declaredQuantity: input.declaredQuantity,
          unit: "kg",
        });
      }
    }

    // ---- Tenants, sites, catalogue ----------------------------------------
    const up = await ensureOrg("University of Pretoria", {
      displayName: "University of Pretoria",
      orgType: "institution",
      contractTier: "pilot",
      permittedScopes: ["collections", "transfers", "reports"],
    });
    const recycler = await ensureOrg("GreenLoop Recycling (Pty) Ltd", {
      displayName: "GreenLoop Recycling",
      orgType: "recycler",
      contractTier: "pilot",
      permittedScopes: ["transfers", "recovery", "reports"],
    });

    const hatfield = await ensureSite(up.id, "UP-HAT-01", {
      name: "Hatfield campus collection point",
      siteType: "campus_collection_point",
      locationCoarse: "Hatfield, Pretoria",
    });
    await ensureSite(up.id, "UP-HIL-02", {
      name: "Hillcrest campus collection point",
      siteType: "campus_collection_point",
      locationCoarse: "Hillcrest, Pretoria",
    });
    const recyclerSite = await ensureSite(recycler.id, "GRN-JHB-01", {
      name: "GreenLoop Johannesburg recovery facility",
      siteType: "recovery_facility",
      locationCoarse: "Johannesburg, Gauteng",
    });
    const programme = await ensureProgramme(up.id, "UP campus recovery pilot 2026", "DEMO-UP-2026-001");

    const pet = await ensureMaterial("PET", "PET bottles", "plastics");
    const hdpe = await ensureMaterial("HDPE2", "HDPE #2", "plastics");
    const metal = await ensureMaterial("METAL", "Metal packaging", "metals");

    // ---- Staff accounts (one per role) ------------------------------------
    const platformAdmin = await ensureUser({
      email: "platform.admin@crsa.invalid",
      role: "platform_admin",
      orgId: null,
      siteIds: [],
    });
    const orgAdmin = await ensureUser({
      email: "up.admin@crsa.invalid",
      role: "org_admin",
      orgId: up.id,
      siteIds: [hatfield.id],
    });
    const collector = await ensureUser({
      email: "collector@crsa.invalid",
      role: "collector",
      orgId: up.id,
      siteIds: [hatfield.id],
    });
    const verifier = await ensureUser({
      email: "verifier@crsa.invalid",
      role: "verifier",
      orgId: up.id,
      siteIds: [hatfield.id],
    });
    const transfersUser = await ensureUser({
      email: "transfers@crsa.invalid",
      role: "transfers_officer",
      orgId: up.id,
      siteIds: [hatfield.id],
    });
    await ensureUser({
      email: "finance@crsa.invalid",
      role: "finance_reporter",
      orgId: up.id,
      siteIds: [hatfield.id],
    });

    // ---- Collections at every stage --------------------------------------
    await ensureEvent({
      id: EVENT.petTransferred,
      reference: "COL-2026-0001",
      materialVersionId: pet.id,
      occurredAt: at(30),
      status: "transferred",
      submitterId: collector.id,
      verifierId: verifier.id,
      evidenceId: EVIDENCE.petTransferred,
      quantities: { submitted: "24.000000", accepted: "24.000000", rejected: "0.000000", contaminationPct: "2.000", qualityCategory: "clean" },
      history: [
        { from: null, to: "submitted", actorId: collector.id, at: at(30) },
        { from: "submitted", to: "pending_verification", actorId: collector.id, at: at(29.5) },
        { from: "pending_verification", to: "accepted", actorId: verifier.id, at: at(29), note: "accepted 24 kg" },
        { from: "accepted", to: "transferred", actorId: transfersUser.id, at: at(20) },
      ],
    });

    await ensureEvent({
      id: EVENT.hdpeTransferred,
      reference: "COL-2026-0002",
      materialVersionId: hdpe.id,
      occurredAt: at(28),
      status: "transferred",
      submitterId: collector.id,
      verifierId: verifier.id,
      evidenceId: EVIDENCE.hdpeTransferred,
      quantities: { submitted: "18.000000", accepted: "16.200000", rejected: "1.800000", contaminationPct: "9.500", qualityCategory: "mixed" },
      history: [
        { from: null, to: "submitted", actorId: collector.id, at: at(28) },
        { from: "submitted", to: "pending_verification", actorId: collector.id, at: at(27.5) },
        { from: "pending_verification", to: "partially_accepted", actorId: verifier.id, at: at(27), note: "accepted 16.2 kg, rejected 1.8 kg" },
        { from: "partially_accepted", to: "transferred", actorId: transfersUser.id, at: at(18) },
      ],
    });

    await ensureEvent({
      id: EVENT.metalRejected,
      reference: "COL-2026-0003",
      materialVersionId: metal.id,
      occurredAt: at(26),
      status: "rejected",
      submitterId: collector.id,
      verifierId: verifier.id,
      reasonCodes: ["contaminated"],
      quantities: { submitted: "12.500000", accepted: "0.000000", rejected: "12.500000", contaminationPct: "35.000", qualityCategory: "contaminated" },
      history: [
        { from: null, to: "submitted", actorId: collector.id, at: at(26) },
        { from: "submitted", to: "pending_verification", actorId: collector.id, at: at(25.5) },
        { from: "pending_verification", to: "rejected", actorId: verifier.id, at: at(25), note: "contamination above threshold" },
      ],
    });

    await ensureEvent({
      id: EVENT.petPending,
      reference: "COL-2026-0004",
      materialVersionId: pet.id,
      occurredAt: hoursAgo(60),
      status: "pending_verification",
      submitterId: collector.id,
      quantities: { submitted: "20.000000", accepted: null, rejected: "0.000000", contaminationPct: null },
      history: [
        { from: null, to: "submitted", actorId: collector.id, at: hoursAgo(60) },
        { from: "submitted", to: "pending_verification", actorId: collector.id, at: hoursAgo(59) },
      ],
    });

    await ensureEvent({
      id: EVENT.hdpeSubmitted,
      reference: "COL-2026-0005",
      materialVersionId: hdpe.id,
      occurredAt: at(2),
      status: "submitted",
      submitterId: collector.id,
      evidenceId: EVIDENCE.hdpeSubmitted,
      quantities: { submitted: "15.000000", accepted: null, rejected: "0.000000", contaminationPct: "5.000" },
      history: [{ from: null, to: "submitted", actorId: collector.id, at: at(2) }],
    });

    await ensureEvent({
      id: EVENT.metalDraft,
      reference: "COL-2026-0006",
      materialVersionId: metal.id,
      occurredAt: at(20),
      status: "draft",
      submitterId: collector.id,
      quantities: { submitted: "8.000000", accepted: null, rejected: "0.000000", contaminationPct: null },
      history: [{ from: null, to: "draft", actorId: collector.id, at: at(20) }],
    });

    await ensureEvent({
      id: EVENT.petAcceptedToday,
      reference: "COL-2026-0007",
      materialVersionId: pet.id,
      occurredAt: at(3),
      status: "accepted",
      submitterId: collector.id,
      verifierId: verifier.id,
      evidenceId: EVIDENCE.petAcceptedToday,
      quantities: { submitted: "10.000000", accepted: "10.000000", rejected: "0.000000", contaminationPct: "1.500", qualityCategory: "clean" },
      history: [
        { from: null, to: "submitted", actorId: collector.id, at: at(3) },
        { from: "submitted", to: "pending_verification", actorId: collector.id, at: at(3) },
        { from: "pending_verification", to: "accepted", actorId: verifier.id, at: at(2), note: "accepted 10 kg" },
      ],
    });

    // ---- Transfers, receipt, exception, recovery -------------------------
    await ensureTransfer({
      id: TRANSFER.dispatched,
      eventId: EVENT.petTransferred,
      materialVersionId: pet.id,
      declaredQuantity: "24.000000",
      dispatchedAt: at(20),
      status: "dispatched",
      proofReference: "DEMO-POD-1001",
    });

    await ensureTransfer({
      id: TRANSFER.confirmed,
      eventId: EVENT.hdpeTransferred,
      materialVersionId: hdpe.id,
      declaredQuantity: "16.200000",
      dispatchedAt: at(18),
      status: "confirmed",
      receivedAt: at(12),
      proofReference: "DEMO-POD-1002",
    });

    await tx
      .insert(receiptConfirmations)
      .values({
        transferId: TRANSFER.confirmed,
        receiverOrgId: recycler.id,
        receivedWeight: "15.600000",
        weightUnit: "kg",
        acceptedAmount: "15.000000",
        rejectedAmount: "0.600000",
        qualityCategory: "mixed",
        contaminationCategory: "low",
        receivingPartyId: transfersUser.id,
        confirmedAt: at(12),
        proofReference: "DEMO-REC-2002",
        discrepancyReason: "Moisture loss in transit",
      })
      .onConflictDoNothing({ target: receiptConfirmations.transferId });

    await tx
      .insert(reconciliationExceptions)
      .values({
        id: "f1000002-0000-4000-8000-000000000002",
        transferId: TRANSFER.confirmed,
        orgId: up.id,
        declaredQty: "16.200000",
        receivedQty: "15.600000",
        variance: "0.600000",
        unit: "kg",
        status: "open",
        createdAt: at(12),
      })
      .onConflictDoNothing({ target: reconciliationExceptions.id });

    await tx
      .insert(recoveryConfirmations)
      .values({
        transferId: TRANSFER.confirmed,
        orgId: recycler.id,
        outcome: "recycled",
        confirmedAmount: "14.500000",
        weightUnit: "kg",
        proofReference: "DEMO-RCV-3002",
        confirmedBy: transfersUser.id,
        confirmedAt: at(8),
        note: "Processed at GreenLoop Johannesburg",
      })
      .onConflictDoNothing({ target: recoveryConfirmations.transferId });

    // ---- Rewards demo ----------------------------------------------------
    await tx
      .insert(rewardRuleVersions)
      .values({
        id: "b0000001-0000-4000-8000-000000000001",
        ruleCode: "COLLECTION_KG",
        version: 1,
        triggerEvent: "collection.accepted",
        calculation: { pointsPerKg: 10 },
        fundingSourceRef: "DEMO-FUND-001",
        eligibility: { programme: "UP campus recovery pilot 2026" },
        effectiveFrom: hoursAgo(24 * 180),
        approvalStatus: "active",
      })
      .onConflictDoNothing({ target: rewardRuleVersions.id });

    await tx
      .insert(rewardCatalogue)
      .values([
        {
          id: "c0000001-0000-4000-8000-000000000001",
          orgId: up.id,
          rewardCode: "COFFEE",
          title: "Campus coffee voucher",
          description: "One hot drink at a participating campus café.",
          rewardType: "practical",
          pointsCost: 1500,
          stockQuantity: 50,
          redemptionLimitPerParticipant: 2,
          status: "active",
        },
        {
          id: "c0000002-0000-4000-8000-000000000002",
          orgId: up.id,
          rewardCode: "BOTTLE",
          title: "Reusable water bottle",
          description: "Stainless steel bottle for campus refill stations.",
          rewardType: "practical",
          pointsCost: 2500,
          stockQuantity: 25,
          status: "active",
        },
      ])
      .onConflictDoNothing();

    const [participantOne] = await tx
      .insert(participantProfiles)
      .values({
        id: "a0000001-0000-4000-8000-000000000001",
        orgId: up.id,
        pseudonymousRef: "DEMO-PARTICIPANT-001",
        institutionMembershipRef: "UP-2026-0001",
        rewardEligible: true,
        status: "active",
      })
      .onConflictDoNothing({ target: participantProfiles.id })
      .returning();
    const [participantTwo] = await tx
      .insert(participantProfiles)
      .values({
        id: "a0000002-0000-4000-8000-000000000002",
        orgId: up.id,
        pseudonymousRef: "DEMO-PARTICIPANT-002",
        institutionMembershipRef: "UP-2026-0002",
        rewardEligible: true,
        status: "active",
      })
      .onConflictDoNothing({ target: participantProfiles.id })
      .returning();

    await tx
      .insert(rewardLedgerEntries)
      .values([
        {
          id: "a1000001-0000-4000-8000-000000000001",
          orgId: up.id,
          participantRef: participantOne?.id ?? "a0000001-0000-4000-8000-000000000001",
          rewardRuleVersionId: "b0000001-0000-4000-8000-000000000001",
          sourceEventId: EVENT.petTransferred,
          entryType: "earned",
          value: "240.000000",
          actorId: verifier.id,
          occurredAt: at(29),
          reason: "24 kg accepted at 10 points/kg",
        },
        {
          id: "a1000002-0000-4000-8000-000000000002",
          orgId: up.id,
          participantRef: participantTwo?.id ?? "a0000002-0000-4000-8000-000000000002",
          rewardRuleVersionId: "b0000001-0000-4000-8000-000000000001",
          sourceEventId: EVENT.hdpeTransferred,
          entryType: "earned",
          value: "162.000000",
          actorId: verifier.id,
          occurredAt: at(27),
          reason: "16.2 kg accepted at 10 points/kg",
        },
      ])
      .onConflictDoNothing({ target: rewardLedgerEntries.id });

    // ---- Audit trail (drives platform “audit events in 24h”) -------------
    const auditRows = [
      { id: "a2000001-0000-4000-8000-000000000001", action: "collection.create", objectType: "collection_event", objectId: EVENT.petTransferred, actorId: collector.id, at: at(30) },
      { id: "a2000002-0000-4000-8000-000000000002", action: "collection.verify", objectType: "collection_event", objectId: EVENT.petTransferred, actorId: verifier.id, at: at(29) },
      { id: "a2000003-0000-4000-8000-000000000003", action: "collection.verify", objectType: "collection_event", objectId: EVENT.hdpeTransferred, actorId: verifier.id, at: at(27) },
      { id: "a2000004-0000-4000-8000-000000000004", action: "transfer.create", objectType: "transfer", objectId: TRANSFER.confirmed, actorId: transfersUser.id, at: at(18) },
      { id: "a2000005-0000-4000-8000-000000000005", action: "transfer.receipt", objectType: "transfer", objectId: TRANSFER.confirmed, actorId: transfersUser.id, at: at(12) },
      { id: "a2000006-0000-4000-8000-000000000006", action: "collection.create", objectType: "collection_event", objectId: EVENT.hdpeSubmitted, actorId: collector.id, at: at(2) },
      { id: "a2000007-0000-4000-8000-000000000007", action: "collection.verify", objectType: "collection_event", objectId: EVENT.petAcceptedToday, actorId: verifier.id, at: at(2) },
      { id: "a2000008-0000-4000-8000-000000000008", action: "collection.create", objectType: "collection_event", objectId: EVENT.petAcceptedToday, actorId: collector.id, at: at(3) },
    ];
    await tx
      .insert(auditEvents)
      .values(
        auditRows.map((row) => ({
          id: row.id,
          orgId: up.id,
          actorId: row.actorId,
          actorType: "user" as const,
          action: row.action,
          objectType: row.objectType,
          objectId: row.objectId,
          occurredAt: row.at,
          success: true,
          beforeAfter: { demo: true },
        })),
      )
      .onConflictDoNothing({ target: auditEvents.id });

    console.log("Seeded demo dataset:");
    console.log(`  organisations: ${up.displayName}, ${recycler.displayName}`);
    console.log("  collections: 3 verified/transferred, 1 rejected, 1 pending >48h, 1 submitted, 1 draft");
    console.log("  transfers: 1 in transit, 1 confirmed with an open variance and recycled recovery");
    console.log(`  accounts: ${platformAdmin.contactEmail}, ${orgAdmin.contactEmail}, ${collector.contactEmail}, ${verifier.contactEmail}, ${transfersUser.contactEmail}, finance@crsa.invalid`);
  });

  console.log("Demo account password was supplied through CRSA_DEMO_PASSWORD (value not logged).");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
