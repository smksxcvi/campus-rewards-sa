import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { collectionEvents, eventQuantities, eventStatusHistory, evidenceAttachments } from "../../database/schema/04-collections.js";
import { sites } from "../../database/schema/01-tenants.js";
import { materialVersions } from "../../database/schema/03-catalogue.js";
import { AuditService } from "../audit/audit.service.js";
import { nonNegativeNumber, positiveNumber, Principal, resolveOrgId } from "../../common/authorization.js";

interface CreateCollectionInput {
  orgId?: string;
  siteId: string;
  materialVersionId: string;
  occurredAt: string;
  submittedQuantity: string;
  unit?: string;
  grossWeight?: string;
  tareWeight?: string;
  netWeight?: string;
  measurementMethod?: string;
  idempotencyKey?: string;
  status?: "draft" | "submitted";
}

@Injectable()
export class CollectionsService {
  constructor(private audit?: AuditService) {}

  async listForUser(user: Principal) {
    if (user.roles.includes("platform_admin")) return db.select().from(collectionEvents);
    if (!user.orgId) return [];
    // Collectors see their own submissions; verifiers and administrators see the org.
    if (user.roles.includes("collector")) {
      return db
        .select()
        .from(collectionEvents)
        .where(and(eq(collectionEvents.orgId, user.orgId), eq(collectionEvents.submitterId, user.sub)));
    }
    return db.select().from(collectionEvents).where(eq(collectionEvents.orgId, user.orgId));
  }

  async findById(id: string, user: Principal) {
    const [ev] = await db.select().from(collectionEvents).where(eq(collectionEvents.id, id)).limit(1);
    if (!ev) throw new NotFoundException("collection event not found");
    if (!user.roles.includes("platform_admin") && ev.orgId !== user.orgId) throw new ForbiddenException();
    if (user.roles.includes("collector") && ev.submitterId !== user.sub) throw new ForbiddenException();

    const [quantity] = await db.select().from(eventQuantities).where(eq(eventQuantities.eventId, ev.id)).limit(1);
    const evidence = await db.select().from(evidenceAttachments).where(eq(evidenceAttachments.eventId, ev.id));
    const history = await db
      .select()
      .from(eventStatusHistory)
      .where(eq(eventStatusHistory.eventId, ev.id))
      .orderBy(desc(eventStatusHistory.occurredAt));

    return { ...ev, quantity: quantity ?? null, evidence, history };
  }

  async create(input: CreateCollectionInput, user: Principal) {
    const orgId = resolveOrgId(user, input.orgId);
    const occurredAt = this.parseOccurredAt(input.occurredAt);
    await this.assertSiteInOrg(input.siteId, orgId);
    await this.assertMaterialValid(input.materialVersionId, occurredAt);

    const submitted = positiveNumber(input.submittedQuantity, "submittedQuantity");
    const weights = this.quantities(input);

    if (input.idempotencyKey) {
      const [existing] = await db
        .select()
        .from(collectionEvents)
        .where(eq(collectionEvents.idempotencyKey, input.idempotencyKey))
        .limit(1);
      if (existing) {
        if (existing.orgId !== orgId) throw new ForbiddenException("idempotency key belongs to another organisation");
        return existing;
      }
    }

    const [event] = await db
      .insert(collectionEvents)
      .values({
        orgId,
        siteId: input.siteId,
        materialVersionId: input.materialVersionId,
        occurredAt,
        sourceChannel: "manual",
        submitterId: user.sub,
        measurementMethod: (input.measurementMethod as "manual" | "scale" | "device" | "rvm" | "import" | "api") ?? "manual",
        status: input.status === "draft" ? "draft" : "submitted",
        idempotencyKey: input.idempotencyKey ?? null,
        recordVersion: 1,
      })
      .returning();

    await db.insert(eventQuantities).values({
      eventId: event.id,
      submittedQuantity: submitted.toString(),
      quantityUnit: input.unit ?? "kg",
      weightUnit: input.unit ?? "kg",
      grossWeight: weights.grossWeight,
      tareWeight: weights.tareWeight,
      netWeight: weights.netWeight,
    });

    await this.audit?.log({
      orgId,
      actorId: user.sub,
      action: "collection.create",
      objectType: "collection_event",
      objectId: event.id,
      beforeAfter: { status: event.status, submittedQuantity: submitted, unit: input.unit ?? "kg" },
    });
    return event;
  }

  async updateDraft(id: string, input: Partial<CreateCollectionInput> & { recordVersion?: number }, user: Principal) {
    const [event] = await db.select().from(collectionEvents).where(eq(collectionEvents.id, id)).limit(1);
    if (!event) throw new NotFoundException("collection event not found");
    if (!user.roles.includes("platform_admin") && event.orgId !== user.orgId) throw new ForbiddenException();
    if (user.roles.includes("collector") && event.submitterId !== user.sub) throw new ForbiddenException();
    if (event.status !== "draft") throw new ConflictException("only drafts can be edited");
    if (input.recordVersion !== undefined && input.recordVersion !== event.recordVersion) {
      throw new ConflictException("this draft changed since it was loaded; refresh before saving");
    }

    const siteId = input.siteId ?? event.siteId;
    const materialVersionId = input.materialVersionId ?? event.materialVersionId;
    const occurredAt = input.occurredAt ? this.parseOccurredAt(input.occurredAt) : event.occurredAt;
    await this.assertSiteInOrg(siteId, event.orgId);
    await this.assertMaterialValid(materialVersionId, occurredAt);

    const [updated] = await db
      .update(collectionEvents)
      .set({
        siteId,
        materialVersionId,
        occurredAt,
        updatedAt: new Date(),
        updatedBy: user.sub,
        recordVersion: event.recordVersion + 1,
      })
      .where(and(eq(collectionEvents.id, id), eq(collectionEvents.recordVersion, event.recordVersion)))
      .returning();
    if (!updated) throw new ConflictException("this draft changed since it was loaded; refresh before saving");

    if (input.submittedQuantity !== undefined) {
      const submitted = positiveNumber(input.submittedQuantity, "submittedQuantity");
      const weights = this.quantities(input);
      await db
        .update(eventQuantities)
        .set({
          submittedQuantity: submitted.toString(),
          quantityUnit: input.unit ?? undefined,
          weightUnit: input.unit ?? undefined,
          grossWeight: weights.grossWeight ?? undefined,
          tareWeight: weights.tareWeight ?? undefined,
          netWeight: weights.netWeight ?? undefined,
        })
        .where(eq(eventQuantities.eventId, id));
    }

    await this.audit?.log({
      orgId: event.orgId,
      actorId: user.sub,
      action: "collection.update_draft",
      objectType: "collection_event",
      objectId: id,
      beforeAfter: { recordVersion: event.recordVersion, nextVersion: updated.recordVersion },
    });
    return updated;
  }

  async submitDraft(id: string, user: Principal) {
    const [event] = await db.select().from(collectionEvents).where(eq(collectionEvents.id, id)).limit(1);
    if (!event) throw new NotFoundException("collection event not found");
    if (!user.roles.includes("platform_admin") && event.orgId !== user.orgId) throw new ForbiddenException();
    if (user.roles.includes("collector") && event.submitterId !== user.sub) throw new ForbiddenException();
    if (event.status !== "draft") throw new ConflictException("only drafts can be submitted");

    const [quantity] = await db.select().from(eventQuantities).where(eq(eventQuantities.eventId, id)).limit(1);
    if (!quantity || Number(quantity.submittedQuantity) <= 0) {
      throw new BadRequestException("a draft needs a positive quantity before it can be submitted");
    }

    const [updated] = await db
      .update(collectionEvents)
      .set({ status: "submitted", updatedAt: new Date(), updatedBy: user.sub, recordVersion: event.recordVersion + 1 })
      .where(eq(collectionEvents.id, id))
      .returning();

    await db.insert(eventStatusHistory).values({
      eventId: id,
      fromStatus: "draft",
      toStatus: "submitted",
      actorId: user.sub,
      note: "draft submitted",
    });
    await this.audit?.log({
      orgId: event.orgId,
      actorId: user.sub,
      action: "collection.submit",
      objectType: "collection_event",
      objectId: id,
      beforeAfter: { fromStatus: "draft", toStatus: "submitted" },
    });
    return updated;
  }

  private parseOccurredAt(value: string): Date {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new BadRequestException("occurredAt must be a valid date");
    return date;
  }

  private async assertSiteInOrg(siteId: string, orgId: string) {
    const [site] = await db.select().from(sites).where(eq(sites.id, siteId)).limit(1);
    if (!site || site.orgId !== orgId) throw new BadRequestException("site not found in this organisation");
    if (site.status !== "active") throw new BadRequestException("site is not active");
  }

  private async assertMaterialValid(materialVersionId: string, occurredAt: Date) {
    const [version] = await db.select().from(materialVersions).where(eq(materialVersions.id, materialVersionId)).limit(1);
    if (!version) throw new BadRequestException("material version not found");
    if (version.approvalStatus !== "active") throw new BadRequestException("material version is not active");
    const day = occurredAt.toISOString().slice(0, 10);
    if (version.effectiveFrom > day) throw new BadRequestException("material version was not effective at the event time");
    if (version.effectiveTo && version.effectiveTo < day) {
      throw new BadRequestException("material version had expired at the event time");
    }
  }

  private quantities(input: {
    grossWeight?: string;
    tareWeight?: string;
    netWeight?: string;
  }): { grossWeight: string | null; tareWeight: string | null; netWeight: string | null } {
    if (input.grossWeight === undefined && input.tareWeight === undefined && input.netWeight === undefined) {
      return { grossWeight: null, tareWeight: null, netWeight: null };
    }
    const gross = input.grossWeight !== undefined ? nonNegativeNumber(input.grossWeight, "grossWeight") : null;
    const tare = input.tareWeight !== undefined ? nonNegativeNumber(input.tareWeight, "tareWeight") : null;
    if (gross !== null && tare !== null && gross < tare) {
      throw new BadRequestException("grossWeight must be greater than or equal to tareWeight");
    }
    let net = input.netWeight !== undefined ? nonNegativeNumber(input.netWeight, "netWeight") : null;
    if (net === null && gross !== null && tare !== null) net = gross - tare;
    return {
      grossWeight: gross === null ? null : gross.toString(),
      tareWeight: tare === null ? null : tare.toString(),
      netWeight: net === null ? null : net.toString(),
    };
  }
}
