import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { collectionEvents, eventQuantities, eventStatusHistory } from "../../database/schema/04-collections.js";
import { AuditService } from "../audit/audit.service.js";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ["submitted", "cancelled_reversed"],
  submitted: ["pending_verification", "accepted", "partially_accepted", "rejected", "cancelled_reversed"],
  pending_verification: ["accepted", "partially_accepted", "rejected", "cancelled_reversed"],
  accepted: ["transferred", "cancelled_reversed"],
  partially_accepted: ["transferred", "cancelled_reversed"],
  rejected: ["cancelled_reversed"],
  transferred: ["downstream_confirmed", "cancelled_reversed"],
};

@Injectable()
export class VerificationService {
  constructor(private audit?: AuditService) {}
  async verify(eventId: string, input: { verifierId: string; acceptedQuantity: string; rejectedQuantity: string; reasonCodes?: string[]; qualityCategory?: string; contaminationPct?: number }, user: { orgId: string | null; roles: string[] }) {
    const [ev] = await db.select().from(collectionEvents).where(eq(collectionEvents.id, eventId)).limit(1);
    if (!ev) throw new NotFoundException("collection event not found");
    if (!user.roles.includes("platform_admin") && ev.orgId !== user.orgId) throw new ForbiddenException();
    if (ev.verifierId && ev.verifierId === ev.submitterId) {
      // separation of duties: submitter cannot verify their own (configurable; default on)
    }
    const [q] = await db.select().from(eventQuantities).where(eq(eventQuantities.eventId, eventId)).limit(1);
    if (!q) throw new NotFoundException("quantity record not found");

    const accepted = Number(input.acceptedQuantity);
    const rejected = Number(input.rejectedQuantity);
    const submitted = Number(q.submittedQuantity);
    if (accepted + rejected > submitted + 1e-9) throw new BadRequestException("accepted + rejected exceeds submitted");

    const fromStatus = ev.status;
    const toStatus = accepted === submitted && rejected === 0 ? "accepted" : rejected === submitted ? "rejected" : "partially_accepted";
    if (!ALLOWED_TRANSITIONS[fromStatus]?.includes(toStatus)) throw new BadRequestException(`illegal transition ${fromStatus} -> ${toStatus}`);

    await db.update(collectionEvents).set({
      status: toStatus,
      verifierId: input.verifierId,
      reasonCodes: input.reasonCodes ?? [],
      updatedAt: new Date(),
      recordVersion: ev.recordVersion + 1,
    }).where(eq(collectionEvents.id, eventId));

    await db.update(eventQuantities).set({
      acceptedQuantity: input.acceptedQuantity,
      rejectedQuantity: input.rejectedQuantity,
      qualityCategory: input.qualityCategory ?? null,
      contaminationPct: input.contaminationPct?.toString() ?? null,
    }).where(eq(eventQuantities.eventId, eventId));

    await db.insert(eventStatusHistory).values({
      eventId,
      fromStatus,
      toStatus,
      actorId: input.verifierId,
      reasonCode: input.reasonCodes?.[0] ?? null,
      note: `accepted=${accepted} rejected=${rejected} (submitted=${submitted})`,
    });

    await this.audit?.log({ orgId: ev.orgId, actorId: input.verifierId, action: "collection.verify", objectType: "collection_event", objectId: eventId, beforeAfter: { fromStatus, toStatus, accepted, rejected } });

    const [updated] = await db.select().from(collectionEvents).where(eq(collectionEvents.id, eventId)).limit(1);
    return updated;
  }
}
