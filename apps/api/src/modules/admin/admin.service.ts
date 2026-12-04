import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { userAccounts } from "../../database/schema/02-identity.js";
import { sites } from "../../database/schema/01-tenants.js";
import { auditEvents } from "../../database/schema/05-audit.js";
import { Principal } from "../../common/authorization.js";
import { AuditService } from "../audit/audit.service.js";

const ROLES = [
  "platform_admin",
  "org_admin",
  "collector",
  "verifier",
  "transfers_officer",
  "finance_reporter",
] as const;
const STATUSES = ["invited", "active", "disabled"] as const;

type Role = (typeof ROLES)[number];
type AccountStatus = (typeof STATUSES)[number];

@Injectable()
export class AdminService {
  constructor(private audit: AuditService) {}

  async listUsers(user: Principal) {
    const rows = await db
      .select({
        id: userAccounts.id,
        orgId: userAccounts.orgId,
        contactEmail: userAccounts.contactEmail,
        role: userAccounts.role,
        accountStatus: userAccounts.accountStatus,
        siteAssignments: userAccounts.siteAssignments,
        mfaEnabled: userAccounts.mfaEnabled,
        lastLoginAt: userAccounts.lastLoginAt,
        createdAt: userAccounts.createdAt,
      })
      .from(userAccounts)
      .where(user.roles.includes("platform_admin") ? undefined : eq(userAccounts.orgId, user.orgId ?? ""))
      .orderBy(userAccounts.contactEmail);
    return rows;
  }

  async updateUser(
    id: string,
    input: { role?: string; accountStatus?: string; siteAssignments?: unknown },
    actor: Principal,
  ) {
    const [target] = await db.select().from(userAccounts).where(eq(userAccounts.id, id)).limit(1);
    if (!target) throw new NotFoundException("user not found");

    const isPlatform = actor.roles.includes("platform_admin");
    if (!isPlatform && target.orgId !== actor.orgId) throw new ForbiddenException();
    if (!isPlatform && target.role === "platform_admin") throw new ForbiddenException();

    const nextRole = input.role === undefined ? target.role : this.role(input.role);
    const nextStatus =
      input.accountStatus === undefined ? target.accountStatus : this.accountStatus(input.accountStatus);

    if (!isPlatform && nextRole === "platform_admin") {
      throw new ForbiddenException("only a platform administrator can grant that role");
    }
    if (target.id === actor.sub && (nextRole !== target.role || nextStatus !== target.accountStatus)) {
      throw new BadRequestException("you cannot change your own role or account status");
    }
    if (nextRole === "platform_admin" && target.orgId !== null) {
      throw new BadRequestException("a platform administrator must not belong to an organisation");
    }
    if (nextRole !== "platform_admin" && target.orgId === null) {
      throw new BadRequestException("this account needs an organisation before it can hold that role");
    }

    if (target.role === "platform_admin" && (nextRole !== "platform_admin" || nextStatus !== "active")) {
      const admins = await db
        .select({ id: userAccounts.id })
        .from(userAccounts)
        .where(and(eq(userAccounts.role, "platform_admin"), eq(userAccounts.accountStatus, "active")));
      if (admins.length <= 1) throw new BadRequestException("keep at least one active platform administrator");
    }

    let siteAssignments = target.siteAssignments;
    if (input.siteAssignments !== undefined) {
      if (!Array.isArray(input.siteAssignments) || input.siteAssignments.some((value) => typeof value !== "string")) {
        throw new BadRequestException("siteAssignments must be an array of site IDs");
      }
      siteAssignments = [...new Set(input.siteAssignments as string[])];
      if (nextRole === "platform_admin") {
        if (siteAssignments.length > 0) throw new BadRequestException("platform administrators have no site scope");
      } else if (siteAssignments.length > 0) {
        const owned = await db.select({ id: sites.id }).from(sites).where(eq(sites.orgId, target.orgId ?? ""));
        const allowed = new Set(owned.map((site) => site.id));
        const unknown = siteAssignments.filter((siteId) => !allowed.has(siteId));
        if (unknown.length > 0) throw new BadRequestException("site assignment is outside the user's organisation");
      }
    }

    const changed = nextRole !== target.role || nextStatus !== target.accountStatus;
    const [updated] = await db
      .update(userAccounts)
      .set({
        role: nextRole,
        accountStatus: nextStatus,
        siteAssignments,
        updatedAt: new Date(),
        ...(changed ? { sessionsRevokedAt: new Date() } : {}),
      })
      .where(eq(userAccounts.id, id))
      .returning({
        id: userAccounts.id,
        orgId: userAccounts.orgId,
        contactEmail: userAccounts.contactEmail,
        role: userAccounts.role,
        accountStatus: userAccounts.accountStatus,
        siteAssignments: userAccounts.siteAssignments,
        mfaEnabled: userAccounts.mfaEnabled,
        lastLoginAt: userAccounts.lastLoginAt,
      });

    await this.audit.log({
      orgId: updated.orgId,
      actorId: actor.sub,
      action: "user.update",
      objectType: "user_account",
      objectId: updated.id,
      beforeAfter: {
        role: { from: target.role, to: updated.role },
        accountStatus: { from: target.accountStatus, to: updated.accountStatus },
        siteAssignments: { from: target.siteAssignments, to: updated.siteAssignments },
      },
    });

    return updated;
  }

  async listAudit(
    user: Principal,
    filters: { action?: string; objectType?: string; success?: string; limit?: string; offset?: string },
  ) {
    const conditions = [];
    if (!user.roles.includes("platform_admin")) {
      conditions.push(eq(auditEvents.orgId, user.orgId ?? ""));
    }
    if (filters.action) conditions.push(eq(auditEvents.action, filters.action));
    if (filters.objectType) conditions.push(eq(auditEvents.objectType, filters.objectType));
    if (filters.success === "true" || filters.success === "false") {
      conditions.push(eq(auditEvents.success, filters.success === "true"));
    }
    const limit = Math.min(Math.max(Number(filters.limit) || 100, 1), 200);
    const offset = Math.max(Number(filters.offset) || 0, 0);

    const rows = await db
      .select({
        id: auditEvents.id,
        orgId: auditEvents.orgId,
        actorId: auditEvents.actorId,
        actorEmail: userAccounts.contactEmail,
        actorType: auditEvents.actorType,
        action: auditEvents.action,
        objectType: auditEvents.objectType,
        objectId: auditEvents.objectId,
        occurredAt: auditEvents.occurredAt,
        success: auditEvents.success,
        failureReason: auditEvents.failureReason,
        correlationId: auditEvents.correlationId,
      })
      .from(auditEvents)
      .leftJoin(userAccounts, eq(userAccounts.id, auditEvents.actorId))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(auditEvents.occurredAt))
      .limit(limit)
      .offset(offset);

    return { items: rows, limit, offset };
  }

  private role(value: unknown): Role {
    if (typeof value !== "string" || !ROLES.includes(value as Role)) {
      throw new BadRequestException("role is not recognised");
    }
    return value as Role;
  }

  private accountStatus(value: unknown): AccountStatus {
    if (typeof value !== "string" || !STATUSES.includes(value as AccountStatus)) {
      throw new BadRequestException("accountStatus is not recognised");
    }
    return value as AccountStatus;
  }
}
