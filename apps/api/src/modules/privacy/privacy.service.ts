import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { privacyRequests, consentRecords } from "../../database/schema/09-privacy.js";
import { AuditService } from "../audit/audit.service.js";
import { assertOrgAccess, Principal, requireText, resolveOrgId } from "../../common/authorization.js";

const REQUEST_TYPES = ["access", "correction", "deletion", "objection", "withdrawal"] as const;
const REQUEST_STATUSES = ["open", "in_progress", "fulfilled", "rejected"] as const;
const LEGAL_BASES = ["consent", "contract", "legal_obligation", "legitimate_interest"] as const;

@Injectable()
export class PrivacyService {
  constructor(private audit?: AuditService) {}

  async createRequest(
    input: { orgId?: string; dataSubjectRef: string; requestType: (typeof REQUEST_TYPES)[number]; dueBy?: string },
    user: Principal,
  ) {
    const orgId = resolveOrgId(user, input.orgId);
    if (!REQUEST_TYPES.includes(input.requestType)) throw new BadRequestException("invalid request type");
    const dueBy = input.dueBy ? new Date(input.dueBy) : null;
    if (dueBy && Number.isNaN(dueBy.getTime())) throw new BadRequestException("dueBy must be a valid date");

    const [request] = await db
      .insert(privacyRequests)
      .values({
        orgId,
        dataSubjectRef: requireText(input.dataSubjectRef, "dataSubjectRef"),
        requestType: input.requestType,
        dueBy,
      })
      .returning();
    await this.audit?.log({
      orgId,
      actorId: user.sub,
      action: "privacy.request.create",
      objectType: "privacy_request",
      objectId: request.id,
      beforeAfter: { requestType: request.requestType },
    });
    return request;
  }

  async listForOrg(orgId: string | undefined, user: Principal) {
    const scopedOrgId = resolveOrgId(user, orgId);
    return db.select().from(privacyRequests).where(eq(privacyRequests.orgId, scopedOrgId));
  }

  async updateStatus(
    id: string,
    input: {
      status?: (typeof REQUEST_STATUSES)[number];
      identityVerification?: "pending" | "verified" | "failed";
      outcome?: string;
      handledBy?: string;
      notes?: string;
    },
    user: Principal,
  ) {
    const [request] = await db.select().from(privacyRequests).where(eq(privacyRequests.id, id)).limit(1);
    if (!request) throw new NotFoundException("privacy request not found");
    assertOrgAccess(user, request.orgId);
    if (input.status && !REQUEST_STATUSES.includes(input.status)) throw new BadRequestException("invalid status");

    const closing = input.status === "fulfilled" || input.status === "rejected";
    const [updated] = await db
      .update(privacyRequests)
      .set({
        status: input.status ?? request.status,
        identityVerification: input.identityVerification ?? request.identityVerification,
        outcome: input.outcome ?? request.outcome,
        handledBy: input.handledBy ?? user.sub,
        notes: input.notes ?? request.notes,
        closedAt: closing ? new Date() : request.closedAt,
      })
      .where(eq(privacyRequests.id, id))
      .returning();
    await this.audit?.log({
      orgId: request.orgId,
      actorId: user.sub,
      action: "privacy.request.update",
      objectType: "privacy_request",
      objectId: id,
      beforeAfter: { fromStatus: request.status, toStatus: updated.status },
    });
    return updated;
  }

  async recordConsent(
    input: {
      orgId?: string;
      dataSubjectRef: string;
      purpose: string;
      noticeVersion: string;
      legalBasis: (typeof LEGAL_BASES)[number];
      source?: "ui" | "import" | "paper";
    },
    user: Principal,
  ) {
    const orgId = resolveOrgId(user, input.orgId);
    if (!LEGAL_BASES.includes(input.legalBasis)) throw new BadRequestException("invalid legal basis");
    const [consent] = await db
      .insert(consentRecords)
      .values({
        orgId,
        dataSubjectRef: requireText(input.dataSubjectRef, "dataSubjectRef"),
        purpose: requireText(input.purpose, "purpose"),
        noticeVersion: requireText(input.noticeVersion, "noticeVersion"),
        legalBasis: input.legalBasis,
        source: input.source ?? "ui",
      })
      .returning();
    await this.audit?.log({
      orgId,
      actorId: user.sub,
      action: "privacy.consent.record",
      objectType: "consent_record",
      objectId: consent.id,
      beforeAfter: { purpose: consent.purpose, noticeVersion: consent.noticeVersion },
    });
    return consent;
  }

  async withdrawConsent(id: string, user: Principal) {
    const [consent] = await db.select().from(consentRecords).where(eq(consentRecords.id, id)).limit(1);
    if (!consent) throw new NotFoundException("consent record not found");
    assertOrgAccess(user, consent.orgId);
    const [updated] = await db
      .update(consentRecords)
      .set({ state: "withdrawn", withdrawnAt: new Date() })
      .where(eq(consentRecords.id, id))
      .returning();
    await this.audit?.log({
      orgId: consent.orgId,
      actorId: user.sub,
      action: "privacy.consent.withdraw",
      objectType: "consent_record",
      objectId: id,
    });
    return updated;
  }
}
