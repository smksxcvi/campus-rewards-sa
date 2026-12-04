import { Injectable } from "@nestjs/common";
import { db } from "../../database/db.js";
import { auditEvents } from "../../database/schema/05-audit.js";
import { currentRequestId, currentSourceIp } from "../../common/request-context.js";

@Injectable()
export class AuditService {
  async log(input: { orgId: string | null; actorId: string | null; actorType?: "user" | "service" | "system"; action: string; objectType: string; objectId?: string | null; success?: boolean; failureReason?: string | null; reason?: string | null; beforeAfter?: unknown; correlationId?: string; sourceIp?: string }) {
    await db.insert(auditEvents).values({
      orgId: input.orgId ?? null,
      actorId: input.actorId ?? null,
      actorType: input.actorType ?? "user",
      action: input.action,
      objectType: input.objectType,
      objectId: input.objectId ?? null,
      success: input.success ?? true,
      failureReason: input.failureReason ?? null,
      reason: input.reason ?? null,
      beforeAfter: input.beforeAfter ?? null,
      correlationId: input.correlationId ?? currentRequestId() ?? null,
      sourceIp: input.sourceIp ?? currentSourceIp() ?? null,
    });
  }
}
