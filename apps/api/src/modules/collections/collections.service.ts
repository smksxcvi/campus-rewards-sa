import { Injectable, ForbiddenException, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { collectionEvents, eventQuantities } from "../../database/schema/04-collections.js";
import { AuditService } from "../audit/audit.service.js";

@Injectable()
export class CollectionsService {
  constructor(private audit?: AuditService) {}
  async listForUser(user: { orgId: string | null; roles: string[] }) {
    if (user.roles.includes("platform_admin")) return db.select().from(collectionEvents);
    if (!user.orgId) return [];
    return db.select().from(collectionEvents).where(eq(collectionEvents.orgId, user.orgId));
  }

  async findById(id: string, user: { orgId: string | null; roles: string[] }) {
    const [ev] = await db.select().from(collectionEvents).where(eq(collectionEvents.id, id)).limit(1);
    if (!ev) throw new NotFoundException("collection event not found");
    if (!user.roles.includes("platform_admin") && ev.orgId !== user.orgId) throw new ForbiddenException();
    const [q] = await db.select().from(eventQuantities).where(eq(eventQuantities.eventId, ev.id)).limit(1);
    return { ...ev, quantity: q ?? null };
  }

  async create(input: { orgId: string; siteId: string; materialVersionId: string; occurredAt: string; submittedQuantity: string; unit?: string; measurementMethod?: string; idempotencyKey?: string }, actorId: string) {
    // Idempotency: if key exists, return existing.
    if (input.idempotencyKey) {
      const [existing] = await db.select().from(collectionEvents).where(eq(collectionEvents.idempotencyKey, input.idempotencyKey)).limit(1);
      if (existing) return existing;
    }
    const [ev] = await db.insert(collectionEvents).values({
      orgId: input.orgId,
      siteId: input.siteId,
      materialVersionId: input.materialVersionId,
      occurredAt: new Date(input.occurredAt),
      sourceChannel: "manual",
      submitterId: actorId,
      measurementMethod: (input.measurementMethod as "manual" | "scale" | "device" | "rvm" | "import" | "api") ?? "manual",
      status: "submitted",
      idempotencyKey: input.idempotencyKey ?? null,
      recordVersion: 1,
    }).returning();
    await db.insert(eventQuantities).values({
      eventId: ev.id,
      submittedQuantity: input.submittedQuantity,
      quantityUnit: input.unit ?? "kg",
      weightUnit: input.unit ?? "kg",
    });
    await this.audit?.log({ orgId: ev.orgId, actorId: actorId, action: "collection.create", objectType: "collection_event", objectId: ev.id, beforeAfter: { submittedQuantity: input.submittedQuantity, unit: input.unit ?? "kg" } });
    return ev;
  }
}
