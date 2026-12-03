import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { collectionEvents, eventQuantities, eventStatusHistory } from "../../database/schema/04-collections.js";
import { AuditService } from "../audit/audit.service.js";
import { nonNegativeNumber, Principal } from "../../common/authorization.js";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ["submitted", "cancelled_reversed"],
  submitted: ["pending_verification", "accepted", "partially_accepted", "rejected", "cancelled_reversed"],
  pending_verification: ["accepted", "partially_accepted", "rejected", "cancelled_reversed"],
  accepted: ["transferred", "cancelled_reversed"],
  partially_accepted: ["transferred", "cancelled_reversed"],
  rejected: ["cancelled_reversed"],
  transferred: ["downstream_confirmed", "cancelled_reversed"],
};

export interface VerifyInput {
  acceptedQuantity: string;
  rejectedQuantity: string;
  reasonCodes?: string[];
  qualityCategory?: string;
  contaminationPct?: number;
}

@Injectable()
export class VerificationService {
  constructor(private audit?: AuditService) {}

  async verify(eventId: string, input: VerifyInput, user: Principal) {
    const [ev] = await db.select().from(collectionEvents).where(eq(collectionEvents.id, eventId)).limit(1);
    if (!ev) throw new NotFoundException("collection event not found");
    if (!user.roles.includes("platform_admin") && ev.orgId !== user.orgId) throw new ForbiddenException();

    // Separation of duties: the person who recorded a submission may never
    // verify it, including an administrator verifying their own entry.
    if (ev.submitterId && ev.submitterId === user.sub) {
      throw new ForbiddenException("you cannot verify a collection you submitted");
    }

    const [q] = await db.select().from(eventQuantities).where(eq(eventQuantities.eventId, eventId)).limit(1);
    if (!q) throw new NotFoundException("quantity record not found");

    const accepted = nonNegativeNumber(input.acceptedQuantity, "acceptedQuantity");
    const rejected = nonNegativeNumber(input.rejectedQuantity, "rejectedQuantity");
    const submitted = Number(q.submittedQuantity);
    if (!Number.isFinite(submitted) || submitted <= 0) {
      throw new BadRequestException("the submitted quantity is not usable for a decision");
    }
    if (accepted + rejected > submitted + 1e-9) {
      throw new BadRequestException("accepted + rejected exceeds submitted");
    }
    if (accepted + rejected <= 0) {
      throw new BadRequestException("a decision needs a positive accepted or rejected quantity");
    }
    if (rejected > 0 && (!input.reasonCodes || input.reasonCodes.length === 0)) {
      throw new BadRequestException("at least one reason code is required when material is rejected");
    }
    if (input.contaminationPct !== undefined) {
      const pct = nonNegativeNumber(input.contaminationPct, "contaminationPct");
      if (pct > 100) throw new BadRequestException("contaminationPct cannot exceed 100");
    }

    const fromStatus = ev.status;
    const toStatus =
      accepted === submitted && rejected === 0
        ? "accepted"
        : rejected === submitted && accepted === 0
          ? "rejected"
          : "partially_accepted";
    if (!ALLOWED_TRANSITIONS[fromStatus]?.includes(toStatus)) {
      throw new BadRequestException(`illegal transition ${fromStatus} -> ${toStatus}`);
    }

    await db.transaction(async (tx) => {
      await tx
        .update(collectionEvents)
        .set({
          status: toStatus,
          verifierId: user.sub,
          reasonCodes: input.reasonCodes ?? [],
          updatedAt: new Date(),
          recordVersion: ev.recordVersion + 1,
        })
        .where(eq(collectionEvents.id, eventId));

      await tx
        .update(eventQuantities)
        .set({
          acceptedQuantity: accepted.toString(),
          rejectedQuantity: rejected.toString(),
          qualityCategory: input.qualityCategory ?? null,
          contaminationPct: input.contaminationPct?.toString() ?? null,
        })
        .where(eq(eventQuantities.eventId, eventId));

      await tx.insert(eventStatusHistory).values({
        eventId,
        fromStatus,
        toStatus,
        actorId: user.sub,
        reasonCode: input.reasonCodes?.[0] ?? null,
        note: `accepted=${accepted} rejected=${rejected} (submitted=${submitted})`,
      });
    });

    await this.audit?.log({
      orgId: ev.orgId,
      actorId: user.sub,
      action: "collection.verify",
      objectType: "collection_event",
      objectId: eventId,
      beforeAfter: { fromStatus, toStatus, accepted, rejected, reasonCodes: input.reasonCodes ?? [] },
    });

    const [updated] = await db.select().from(collectionEvents).where(eq(collectionEvents.id, eventId)).limit(1);
    return updated;
  }
}
