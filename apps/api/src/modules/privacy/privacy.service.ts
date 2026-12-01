import { Injectable, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { privacyRequests, consentRecords } from "../../database/schema/09-privacy.js";

@Injectable()
export class PrivacyService {
  async createRequest(input: { orgId: string; dataSubjectRef: string; requestType: "access" | "correction" | "deletion" | "objection" | "withdrawal"; dueBy?: string }) {
    const [r] = await db.insert(privacyRequests).values({
      orgId: input.orgId,
      dataSubjectRef: input.dataSubjectRef,
      requestType: input.requestType,
      dueBy: input.dueBy ? new Date(input.dueBy) : null,
    }).returning();
    return r;
  }

  async listForOrg(orgId: string) {
    return db.select().from(privacyRequests).where(eq(privacyRequests.orgId, orgId));
  }

  async updateStatus(id: string, input: { status?: "open" | "in_progress" | "fulfilled" | "rejected"; identityVerification?: "pending" | "verified" | "failed"; outcome?: string; handledBy?: string; notes?: string }) {
    const [r] = await db.select().from(privacyRequests).where(eq(privacyRequests.id, id)).limit(1);
    if (!r) throw new NotFoundException("privacy request not found");
    const [updated] = await db.update(privacyRequests).set({
      status: input.status ?? r.status,
      identityVerification: input.identityVerification ?? r.identityVerification,
      outcome: input.outcome ?? r.outcome,
      handledBy: input.handledBy ?? r.handledBy,
      notes: input.notes ?? r.notes,
      closedAt: input.status === "fulfilled" || input.status === "rejected" ? new Date() : r.closedAt,
    }).where(eq(privacyRequests.id, id)).returning();
    return updated;
  }

  async recordConsent(input: { orgId: string; dataSubjectRef: string; purpose: string; noticeVersion: string; legalBasis: "consent" | "contract" | "legal_obligation" | "legitimate_interest"; source?: "ui" | "import" | "paper" }) {
    const [c] = await db.insert(consentRecords).values({
      orgId: input.orgId,
      dataSubjectRef: input.dataSubjectRef,
      purpose: input.purpose,
      noticeVersion: input.noticeVersion,
      legalBasis: input.legalBasis,
      source: input.source ?? "ui",
    }).returning();
    return c;
  }

  async withdrawConsent(id: string) {
    const [c] = await db.select().from(consentRecords).where(eq(consentRecords.id, id)).limit(1);
    if (!c) throw new NotFoundException("consent record not found");
    const [updated] = await db.update(consentRecords).set({ state: "withdrawn", withdrawnAt: new Date() }).where(eq(consentRecords.id, id)).returning();
    return updated;
  }
}
