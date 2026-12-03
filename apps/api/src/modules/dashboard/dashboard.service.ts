import { Injectable, ForbiddenException } from "@nestjs/common";
import { and, desc, eq, gte, inArray, lt, lte, sql } from "drizzle-orm";
import type {
  CollectorDashboardSummary,
  DashboardActivity,
  DashboardAlert,
  DashboardMetric,
  DashboardQueueCount,
  DashboardSummary,
  FinanceDashboardSummary,
  OrgAdminDashboardSummary,
  PlatformDashboardSummary,
  TransfersDashboardSummary,
  UserRole,
  VerifierDashboardSummary,
} from "@crsa/shared";
import { db } from "../../database/db.js";
import { organisations, sites } from "../../database/schema/01-tenants.js";
import { participantProfiles, userAccounts } from "../../database/schema/02-identity.js";
import { materials, materialVersions } from "../../database/schema/03-catalogue.js";
import { collectionEvents, eventQuantities, eventStatusHistory } from "../../database/schema/04-collections.js";
import { auditEvents } from "../../database/schema/05-audit.js";
import {
  receiptConfirmations,
  reconciliationExceptions,
  transferLines,
  transfers,
} from "../../database/schema/06-transfers.js";
import { recoveryConfirmations } from "../../database/schema/07-recovery.js";
import { rewardLedgerEntries } from "../../database/schema/08-rewards.js";
import { ReportingService } from "../reporting/reporting.service.js";

interface Principal {
  sub: string;
  orgId: string | null;
  roles: string[];
  siteIds?: string[];
}

const SAST_OFFSET_MS = 2 * 60 * 60 * 1000;
const METRIC_DEFINITIONS: Record<string, string> = {
  M1: "M1 v1.2",
  M2: "M2 v1.2",
  M3: "M3 v1.1",
  M4: "M4 v1.1",
  M5: "M5 v1.0",
  M6: "M6 v1.0",
  M7: "M7 v1.0",
};

function num(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function iso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function round1(value: number | null): number | null {
  return value === null ? null : Math.round(value * 10) / 10;
}

function startOfSastMonth(now: Date): Date {
  const local = new Date(now.getTime() + SAST_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - SAST_OFFSET_MS);
}

function startOfSastDay(now: Date): Date {
  const local = new Date(now.getTime() + SAST_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - SAST_OFFSET_MS);
}

function monthLabel(date: Date): string {
  return new Intl.DateTimeFormat("en-ZA", {
    month: "long",
    year: "numeric",
    timeZone: "Africa/Johannesburg",
  }).format(date);
}

function resolvePeriod(from?: string, to?: string): { from: Date; to: Date; label: string } {
  const now = new Date();
  const start = from ? new Date(from) : startOfSastMonth(now);
  const end = to ? new Date(to) : now;
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ForbiddenException("invalid reporting period");
  }
  return { from: start, to: end, label: monthLabel(start) };
}

function metric(
  key: string,
  label: string,
  value: number | null,
  unit: string,
  basis: DashboardMetric["basis"],
  note: string | null,
  definitionRef: string | null = null,
): DashboardMetric {
  return { key, label, value, unit, basis, definitionRef, note };
}

@Injectable()
export class DashboardService {
  constructor(private reporting: ReportingService) {}

  async summary(user: Principal, from?: string, to?: string): Promise<DashboardSummary> {
    const role = user.roles?.[0] as UserRole | undefined;
    if (!role) throw new ForbiddenException("no role on session");
    const period = resolvePeriod(from, to);
    const org = user.orgId ? await this.orgName(user.orgId) : null;
    const generatedAt = new Date().toISOString();

    switch (role) {
      case "org_admin":
        return this.orgAdmin(user, org, period, generatedAt);
      case "verifier":
        return this.verifier(user, org, period, generatedAt);
      case "collector":
        return this.collector(user, org, period, generatedAt);
      case "transfers_officer":
        return this.transfersOfficer(user, org, period, generatedAt);
      case "finance_reporter":
        return this.financeReporter(user, org, period, generatedAt);
      case "platform_admin":
        return this.platformAdmin(period, generatedAt);
      default:
        throw new ForbiddenException("role has no dashboard");
    }
  }

  // ---------------------------------------------------------------- helpers

  private async orgName(orgId: string): Promise<{ id: string; name: string } | null> {
    const [row] = await db
      .select({ id: organisations.id, name: organisations.displayName })
      .from(organisations)
      .where(eq(organisations.id, orgId))
      .limit(1);
    return row ?? null;
  }

  private async activity(orgId: string | null, limit = 6): Promise<DashboardActivity[]> {
    const rows = await db
      .select({
        id: auditEvents.id,
        action: auditEvents.action,
        actor: userAccounts.contactEmail,
        objectType: auditEvents.objectType,
        objectId: auditEvents.objectId,
        occurredAt: auditEvents.occurredAt,
        success: auditEvents.success,
        reason: auditEvents.reason,
      })
      .from(auditEvents)
      .leftJoin(userAccounts, eq(userAccounts.id, auditEvents.actorId))
      .where(orgId ? eq(auditEvents.orgId, orgId) : undefined)
      .orderBy(desc(auditEvents.occurredAt))
      .limit(limit);

    return rows.map((row) => ({
      id: row.id,
      action: row.action,
      actor: row.actor,
      objectType: row.objectType,
      objectId: row.objectId,
      occurredAt: row.occurredAt.toISOString(),
      success: row.success,
      detail: row.reason,
    }));
  }

  private async collectionTotals(orgId: string | null, from: Date, to: Date, submitterId?: string) {
    const [row] = await db
      .select({
        submitted: sql<string>`COALESCE(SUM(${eventQuantities.submittedQuantity}),0)`,
        accepted: sql<string>`COALESCE(SUM(${eventQuantities.acceptedQuantity}),0)`,
        rejected: sql<string>`COALESCE(SUM(${eventQuantities.rejectedQuantity}),0)`,
        contamination: sql<
          string | null
        >`CASE WHEN SUM(CASE WHEN ${eventQuantities.contaminationPct} IS NULL THEN 0 ELSE ${eventQuantities.acceptedQuantity} END) > 0
             THEN SUM(CASE WHEN ${eventQuantities.contaminationPct} IS NULL THEN 0 ELSE ${eventQuantities.acceptedQuantity} * ${eventQuantities.contaminationPct} END)
                  / SUM(CASE WHEN ${eventQuantities.contaminationPct} IS NULL THEN 0 ELSE ${eventQuantities.acceptedQuantity} END)
             ELSE NULL END`,
        events: sql<string>`COUNT(*)`,
      })
      .from(collectionEvents)
      .innerJoin(eventQuantities, eq(eventQuantities.eventId, collectionEvents.id))
      .where(
        and(
          orgId ? eq(collectionEvents.orgId, orgId) : undefined,
          submitterId ? eq(collectionEvents.submitterId, submitterId) : undefined,
          gte(collectionEvents.occurredAt, from),
          lte(collectionEvents.occurredAt, to),
          sql`${collectionEvents.status} <> 'draft' AND ${collectionEvents.status} <> 'cancelled_reversed'`,
        ),
      );

    return {
      submitted: num(row?.submitted) ?? 0,
      accepted: num(row?.accepted) ?? 0,
      rejected: num(row?.rejected) ?? 0,
      contaminationPct: round1(num(row?.contamination)),
      events: num(row?.events) ?? 0,
    };
  }

  // -------------------------------------------------------------- org admin

  private async orgAdmin(
    user: Principal,
    org: { id: string; name: string } | null,
    period: { from: Date; to: Date; label: string },
    generatedAt: string,
  ): Promise<OrgAdminDashboardSummary> {
    const orgId = user.orgId;
    if (!orgId) {
      return this.emptyOrgAdmin(org, period, generatedAt);
    }

    const totals = await this.collectionTotals(orgId, period.from, period.to);

    const downstream = await this.reporting.m3DownstreamConfirmed(orgId, period.from.toISOString(), period.to.toISOString());

    const siteRows = await db
      .select({
        id: sites.id,
        code: sites.siteCode,
        name: sites.name,
        submitted: sql<string>`COALESCE(SUM(${eventQuantities.submittedQuantity}),0)`,
        accepted: sql<string>`COALESCE(SUM(${eventQuantities.acceptedQuantity}),0)`,
        contamination: sql<
          string | null
        >`CASE WHEN SUM(CASE WHEN ${eventQuantities.contaminationPct} IS NULL THEN 0 ELSE ${eventQuantities.acceptedQuantity} END) > 0
             THEN SUM(CASE WHEN ${eventQuantities.contaminationPct} IS NULL THEN 0 ELSE ${eventQuantities.acceptedQuantity} * ${eventQuantities.contaminationPct} END)
                  / SUM(CASE WHEN ${eventQuantities.contaminationPct} IS NULL THEN 0 ELSE ${eventQuantities.acceptedQuantity} END)
             ELSE NULL END`,
        pending: sql<string>`COUNT(*) FILTER (WHERE ${collectionEvents.status} IN ('submitted','pending_verification'))`,
      })
      .from(sites)
      .leftJoin(
        collectionEvents,
        and(
          eq(collectionEvents.siteId, sites.id),
          gte(collectionEvents.occurredAt, period.from),
          lte(collectionEvents.occurredAt, period.to),
          sql`${collectionEvents.status} <> 'draft' AND ${collectionEvents.status} <> 'cancelled_reversed'`,
        ),
      )
      .leftJoin(eventQuantities, eq(eventQuantities.eventId, collectionEvents.id))
      .where(eq(sites.orgId, orgId))
      .groupBy(sites.id, sites.siteCode, sites.name)
      .orderBy(sites.name);

    const [participationRow] = await db
      .select({ active: sql<string>`COUNT(*)` })
      .from(participantProfiles)
      .where(and(eq(participantProfiles.orgId, orgId), eq(participantProfiles.status, "active")));

    const pendingReview = siteRows.reduce((sum, row) => sum + (num(row.pending) ?? 0), 0);
    const activeParticipants = num(participationRow?.active);

    const alerts: DashboardAlert[] = [];
    if (pendingReview > 0) {
      alerts.push({
        id: "verification-backlog",
        severity: pendingReview > 10 ? "warning" : "info",
        message: `${pendingReview} collection${pendingReview === 1 ? "" : "s"} awaiting verification.`,
        href: "/verify",
      });
    }
    if (downstream.unknownTransfers > 0) {
      alerts.push({
        id: "downstream-unknown",
        severity: "info",
        message: `${downstream.unknownTransfers} dispatched transfer${downstream.unknownTransfers === 1 ? "" : "s"} have no recovery confirmation. Downstream quantity is unknown, not zero.`,
        href: "/reports",
      });
    }

    return {
      role: "org_admin",
      generatedAt,
      period: { from: period.from.toISOString(), to: period.to.toISOString(), label: period.label },
      org,
      metrics: [
        metric("submitted_kg", "Submitted", totals.submitted, "kg", "measured", "As submitted at collection site", METRIC_DEFINITIONS.M1),
        metric("accepted_kg", "Accepted — collection site", totals.accepted, "kg", "measured", "Verifier-confirmed quantity", METRIC_DEFINITIONS.M2),
        metric(
          "downstream_confirmed_kg",
          "Downstream confirmed",
          downstream.value,
          "kg",
          "measured",
          downstream.unknownTransfers > 0 ? `${downstream.unknownTransfers} transfers unconfirmed` : "Recovery evidence only",
          METRIC_DEFINITIONS.M3,
        ),
        metric(
          "contamination_pct",
          "Contamination",
          totals.contaminationPct,
          "%",
          totals.contaminationPct === null ? "unknown" : "measured",
          "Weighted by accepted kg; unknown when no accepted line carries a contamination reading",
          METRIC_DEFINITIONS.M7,
        ),
        metric("participation", "Active participants", activeParticipants, "students", "measured", "Profiles active in this organisation", null),
      ],
      queues: [
        { key: "pending_review", label: "Awaiting verification", value: pendingReview, note: "Submitted and pending" },
        { key: "unknown_downstream", label: "Unconfirmed transfers", value: downstream.unknownTransfers, note: "No recovery evidence" },
      ],
      alerts,
      activity: await this.activity(orgId),
      sites: siteRows.map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        submittedKg: num(row.submitted),
        acceptedKg: num(row.accepted),
        contaminationPct: round1(num(row.contamination)),
        pendingReview: num(row.pending) ?? 0,
      })),
      participation: {
        activeParticipants,
        note: "Eligible student population is not configured, so participation is reported as a count, not a percentage.",
      },
    };
  }

  private emptyOrgAdmin(
    org: { id: string; name: string } | null,
    period: { from: Date; to: Date; label: string },
    generatedAt: string,
  ): OrgAdminDashboardSummary {
    return {
      role: "org_admin",
      generatedAt,
      period: { from: period.from.toISOString(), to: period.to.toISOString(), label: period.label },
      org,
      metrics: [
        metric("submitted_kg", "Submitted", null, "kg", "unknown", "No organisation scope on this account", METRIC_DEFINITIONS.M1),
        metric("accepted_kg", "Accepted — collection site", null, "kg", "unknown", "No organisation scope on this account", METRIC_DEFINITIONS.M2),
        metric("downstream_confirmed_kg", "Downstream confirmed", null, "kg", "unknown", "No organisation scope on this account", METRIC_DEFINITIONS.M3),
        metric("contamination_pct", "Contamination", null, "%", "unknown", "No organisation scope on this account", METRIC_DEFINITIONS.M7),
        metric("participation", "Active participants", null, "students", "unknown", "No organisation scope on this account", null),
      ],
      queues: [],
      alerts: [{ id: "no-org", severity: "critical", message: "This account has no organisation scope. Ask a platform administrator to assign one.", href: null }],
      activity: [],
      sites: [],
      participation: { activeParticipants: null, note: "No organisation scope." },
    };
  }

  // ---------------------------------------------------------------- verifier

  private async verifier(
    user: Principal,
    org: { id: string; name: string } | null,
    period: { from: Date; to: Date; label: string },
    generatedAt: string,
  ): Promise<VerifierDashboardSummary> {
    const orgId = user.orgId;
    const now = new Date();
    const cutoff48 = new Date(now.getTime() - 48 * 60 * 60 * 1000);
    const todayStart = startOfSastDay(now);

    if (!orgId) {
      return {
        role: "verifier",
        generatedAt,
        period: { from: period.from.toISOString(), to: period.to.toISOString(), label: period.label },
        org,
        metrics: [
          metric("pending_review", "Awaiting review", null, "items", "unknown", "No organisation scope", null),
          metric("over_48h", "Over 48 hours", null, "items", "unknown", "No organisation scope", null),
        ],
        queues: [],
        alerts: [{ id: "no-org", severity: "critical", message: "This account has no organisation scope.", href: null }],
        activity: [],
        queue: [],
        over48h: 0,
        reviewedToday: 0,
        oldestPendingAt: null,
      };
    }

    const [counts] = await db
      .select({
        pending: sql<string>`COUNT(*)`,
        over48: sql<string>`COUNT(*) FILTER (WHERE ${collectionEvents.occurredAt} < ${cutoff48})`,
        oldest: sql<Date | null>`MIN(${collectionEvents.occurredAt})`,
      })
      .from(collectionEvents)
      .where(
        and(
          eq(collectionEvents.orgId, orgId),
          sql`${collectionEvents.status} IN ('submitted','pending_verification')`,
        ),
      );

    const [reviewed] = await db
      .select({ n: sql<string>`COUNT(*)` })
      .from(eventStatusHistory)
      .where(
        and(
          eq(eventStatusHistory.actorId, user.sub),
          gte(eventStatusHistory.occurredAt, todayStart),
          sql`${eventStatusHistory.toStatus} IN ('accepted','partially_accepted','rejected')`,
        ),
      );

    const queueRows = await db
      .select({
        id: collectionEvents.id,
        siteName: sites.name,
        material: materials.materialCode,
        submitter: sql<string | null>`split_part(${userAccounts.contactEmail}, '@', 1)`,
        submitted: eventQuantities.submittedQuantity,
        unit: eventQuantities.quantityUnit,
        occurredAt: collectionEvents.occurredAt,
      })
      .from(collectionEvents)
      .innerJoin(eventQuantities, eq(eventQuantities.eventId, collectionEvents.id))
      .innerJoin(sites, eq(sites.id, collectionEvents.siteId))
      .innerJoin(materialVersions, eq(materialVersions.id, collectionEvents.materialVersionId))
      .innerJoin(materials, eq(materials.id, materialVersions.materialId))
      .leftJoin(userAccounts, eq(userAccounts.id, collectionEvents.submitterId))
      .where(
        and(
          eq(collectionEvents.orgId, orgId),
          sql`${collectionEvents.status} IN ('submitted','pending_verification')`,
        ),
      )
      .orderBy(collectionEvents.occurredAt)
      .limit(8);

    const pending = num(counts?.pending) ?? 0;
    const over48h = num(counts?.over48) ?? 0;
    const oldestPendingAt = iso(counts?.oldest);

    const alerts: DashboardAlert[] = [];
    if (over48h > 0) {
      alerts.push({
        id: "sla-breach",
        severity: "critical",
        message: `${over48h} item${over48h === 1 ? " has" : "s have"} waited more than 48 hours for verification.`,
        href: "/verify",
      });
    }

    return {
      role: "verifier",
      generatedAt,
      period: { from: period.from.toISOString(), to: period.to.toISOString(), label: period.label },
      org,
      metrics: [
        metric("pending_review", "Awaiting review", pending, "items", "measured", "Submitted and pending verification", null),
        metric("over_48h", "Over 48 hours", over48h, "items", "measured", "Service-level attention", null),
        metric("reviewed_today", "Reviewed today", num(reviewed?.n) ?? 0, "items", "measured", "Your decisions since midnight SAST", null),
        metric("oldest_pending", "Oldest pending", pending === 0 ? null : this.hoursSince(counts?.oldest), "h", "measured", "Age of the oldest item", null),
      ],
      queues: [
        { key: "pending_review", label: "Awaiting review", value: pending, note: "Oldest first" },
        { key: "over_48h", label: "SLA breach", value: over48h, note: "More than 48 hours" },
      ],
      alerts,
      activity: await this.activity(orgId),
      queue: queueRows.map((row) => ({
        id: row.id,
        siteName: row.siteName,
        material: row.material,
        submitter: row.submitter,
        submittedQuantity: num(row.submitted) ?? 0,
        unit: row.unit,
        occurredAt: row.occurredAt.toISOString(),
        ageHours: Math.max(0, Math.round((now.getTime() - row.occurredAt.getTime()) / 3600000)),
      })),
      over48h,
      reviewedToday: num(reviewed?.n) ?? 0,
      oldestPendingAt,
    };
  }

  private hoursSince(value: unknown): number | null {
    if (value === null || value === undefined) return null;
    const date = value instanceof Date ? value : new Date(String(value));
    if (Number.isNaN(date.getTime())) return null;
    return Math.max(0, Math.round((Date.now() - date.getTime()) / 3600000));
  }

  // --------------------------------------------------------------- collector

  private async collector(
    user: Principal,
    org: { id: string; name: string } | null,
    period: { from: Date; to: Date; label: string },
    generatedAt: string,
  ): Promise<CollectorDashboardSummary> {
    const orgId = user.orgId;
    const todayStart = startOfSastDay(new Date());
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    if (!orgId) {
      return {
        role: "collector",
        generatedAt,
        period: { from: period.from.toISOString(), to: period.to.toISOString(), label: period.label },
        org,
        metrics: [],
        queues: [],
        alerts: [{ id: "no-org", severity: "critical", message: "This account has no organisation scope.", href: null }],
        activity: [],
        today: { submittedKg: null, acceptedKg: null, drafts: 0, rejectedLast7Days: 0, pendingPoints: null },
        submissions: [],
      };
    }

    const today = await this.collectionTotals(orgId, todayStart, new Date(), user.sub);

    const [draftRow] = await db
      .select({ n: sql<string>`COUNT(*)` })
      .from(collectionEvents)
      .where(
        and(
          eq(collectionEvents.orgId, orgId),
          eq(collectionEvents.submitterId, user.sub),
          eq(collectionEvents.status, "draft"),
        ),
      );

    const [rejectedRow] = await db
      .select({ n: sql<string>`COUNT(*)` })
      .from(collectionEvents)
      .where(
        and(
          eq(collectionEvents.orgId, orgId),
          eq(collectionEvents.submitterId, user.sub),
          eq(collectionEvents.status, "rejected"),
          gte(collectionEvents.occurredAt, sevenDaysAgo),
        ),
      );

    const [pointsRow] = await db
      .select({ total: sql<string>`COALESCE(SUM(${rewardLedgerEntries.value}),0)` })
      .from(rewardLedgerEntries)
      .innerJoin(collectionEvents, eq(collectionEvents.id, rewardLedgerEntries.sourceEventId))
      .where(
        and(
          eq(rewardLedgerEntries.orgId, orgId),
          eq(rewardLedgerEntries.entryType, "pending"),
          eq(collectionEvents.submitterId, user.sub),
        ),
      );

    const submissionRows = await db
      .select({
        id: collectionEvents.id,
        material: materials.materialCode,
        quantity: eventQuantities.submittedQuantity,
        accepted: eventQuantities.acceptedQuantity,
        unit: eventQuantities.quantityUnit,
        status: collectionEvents.status,
        occurredAt: collectionEvents.occurredAt,
      })
      .from(collectionEvents)
      .innerJoin(eventQuantities, eq(eventQuantities.eventId, collectionEvents.id))
      .innerJoin(materialVersions, eq(materialVersions.id, collectionEvents.materialVersionId))
      .innerJoin(materials, eq(materials.id, materialVersions.materialId))
      .where(and(eq(collectionEvents.orgId, orgId), eq(collectionEvents.submitterId, user.sub)))
      .orderBy(desc(collectionEvents.occurredAt))
      .limit(8);

    const drafts = num(draftRow?.n) ?? 0;
    const rejected = num(rejectedRow?.n) ?? 0;
    const pendingPoints = num(pointsRow?.total);

    const alerts: DashboardAlert[] = [];
    if (rejected > 0) {
      alerts.push({
        id: "rejected-recent",
        severity: "warning",
        message: `${rejected} submission${rejected === 1 ? " was" : "s were"} rejected in the last 7 days.`,
        href: "/collections",
      });
    }

    return {
      role: "collector",
      generatedAt,
      period: { from: period.from.toISOString(), to: period.to.toISOString(), label: period.label },
      org,
      metrics: [
        metric("submitted_today_kg", "Deposited today", today.submitted, "kg", "measured", "Submitted from your account since midnight SAST", null),
        metric("accepted_today_kg", "Accepted today", today.accepted, "kg", "measured", "Verified quantity, not submitted quantity", null),
        metric("drafts", "Drafts", drafts, "items", "measured", "Saved but not submitted", null),
        metric("pending_points", "Pending points", pendingPoints, "points", "measured", pendingPoints === null ? "No reward ledger basis" : "Awarded after verification", null),
      ],
      queues: [
        { key: "drafts", label: "Drafts on device and server", value: drafts, note: "Not yet submitted" },
        { key: "rejected", label: "Rejected in 7 days", value: rejected, note: "Needs attention" },
      ],
      alerts,
      activity: await this.activity(orgId, 4),
      today: {
        submittedKg: today.submitted,
        acceptedKg: today.accepted,
        drafts,
        rejectedLast7Days: rejected,
        pendingPoints,
      },
      submissions: submissionRows.map((row) => ({
        id: row.id,
        material: row.material,
        quantity: num(row.quantity) ?? 0,
        unit: row.unit,
        status: row.status,
        occurredAt: row.occurredAt.toISOString(),
      })),
    };
  }

  // ---------------------------------------------------------------- transfers

  private async transfersOfficer(
    user: Principal,
    org: { id: string; name: string } | null,
    period: { from: Date; to: Date; label: string },
    generatedAt: string,
  ): Promise<TransfersDashboardSummary> {
    const orgId = user.orgId;
    if (!orgId) {
      return {
        role: "transfers_officer",
        generatedAt,
        period: { from: period.from.toISOString(), to: period.to.toISOString(), label: period.label },
        org,
        metrics: [],
        queues: [],
        alerts: [{ id: "no-org", severity: "critical", message: "This account has no organisation scope.", href: null }],
        activity: [],
        transfers: [],
        inTransitKg: null,
        pendingReceipts: 0,
        openExceptions: 0,
        confirmedThisMonthKg: null,
      };
    }

    const [inTransit] = await db
      .select({ total: sql<string>`COALESCE(SUM(${transferLines.declaredQuantity}),0)`, n: sql<string>`COUNT(DISTINCT ${transfers.id})` })
      .from(transfers)
      .leftJoin(transferLines, eq(transferLines.transferId, transfers.id))
      .where(and(eq(transfers.orgId, orgId), eq(transfers.status, "dispatched")));

    const [exceptions] = await db
      .select({ n: sql<string>`COUNT(*)` })
      .from(reconciliationExceptions)
      .where(
        and(
          eq(reconciliationExceptions.orgId, orgId),
          sql`${reconciliationExceptions.status} IN ('open','investigating')`,
        ),
      );

    const [confirmed] = await db
      .select({ total: sql<string>`COALESCE(SUM(${recoveryConfirmations.confirmedAmount}),0)` })
      .from(recoveryConfirmations)
      .innerJoin(transfers, eq(transfers.id, recoveryConfirmations.transferId))
      .where(
        and(
          eq(transfers.orgId, orgId),
          gte(recoveryConfirmations.confirmedAt, period.from),
          lte(recoveryConfirmations.confirmedAt, period.to),
          eq(recoveryConfirmations.outcome, "recycled"),
        ),
      );

    const transferRows = await db
      .select({
        id: transfers.id,
        receiverName: organisations.displayName,
        dispatchedAt: transfers.dispatchedAt,
        status: transfers.status,
      })
      .from(transfers)
      .innerJoin(organisations, eq(organisations.id, transfers.receiverOrgId))
      .where(eq(transfers.orgId, orgId))
      .orderBy(desc(transfers.dispatchedAt))
      .limit(8);

    const ids = transferRows.map((row) => row.id);
    const lines = ids.length
      ? await db
          .select({ transferId: transferLines.transferId, declared: sql<string>`COALESCE(SUM(${transferLines.declaredQuantity}),0)` })
          .from(transferLines)
          .where(inArray(transferLines.transferId, ids))
          .groupBy(transferLines.transferId)
      : [];
    const receipts = ids.length
      ? await db
          .select({ transferId: receiptConfirmations.transferId, received: receiptConfirmations.receivedWeight })
          .from(receiptConfirmations)
          .where(inArray(receiptConfirmations.transferId, ids))
      : [];
    const variances = ids.length
      ? await db
          .select({ transferId: reconciliationExceptions.transferId, variance: reconciliationExceptions.variance })
          .from(reconciliationExceptions)
          .where(inArray(reconciliationExceptions.transferId, ids))
      : [];

    const declaredBy = new Map(lines.map((row) => [row.transferId, num(row.declared)]));
    const receivedBy = new Map(receipts.map((row) => [row.transferId, num(row.received)]));
    const varianceBy = new Map(variances.map((row) => [row.transferId, num(row.variance)]));

    const openExceptions = num(exceptions?.n) ?? 0;
    const pendingReceipts = num(inTransit?.n) ?? 0;

    const alerts: DashboardAlert[] = [];
    if (openExceptions > 0) {
      alerts.push({
        id: "open-exceptions",
        severity: "critical",
        message: `${openExceptions} reconciliation exception${openExceptions === 1 ? " is" : "s are"} still open. Dispatch is not recovery.`,
        href: "/dashboard",
      });
    }
    if (pendingReceipts > 0) {
      alerts.push({
        id: "pending-receipts",
        severity: "warning",
        message: `${pendingReceipts} dispatched transfer${pendingReceipts === 1 ? "" : "s"} await receipt confirmation.`,
        href: "/dashboard",
      });
    }

    return {
      role: "transfers_officer",
      generatedAt,
      period: { from: period.from.toISOString(), to: period.to.toISOString(), label: period.label },
      org,
      metrics: [
        metric("in_transit_kg", "In transit", num(inTransit?.total), "kg", "measured", "Declared, not yet received", null),
        metric("pending_receipts", "Awaiting receipt", pendingReceipts, "transfers", "measured", "Dispatched status", null),
        metric("open_exceptions", "Open exceptions", openExceptions, "items", "measured", "Open or investigating", METRIC_DEFINITIONS.M5),
        metric("confirmed_kg", "Recovery confirmed", num(confirmed?.total), "kg", "measured", "Recycled outcome only", METRIC_DEFINITIONS.M3),
      ],
      queues: [
        { key: "pending_receipts", label: "Receipts pending", value: pendingReceipts, note: "Dispatch is not receipt" },
        { key: "open_exceptions", label: "Open exceptions", value: openExceptions, note: "Variance not resolved" },
      ],
      alerts,
      activity: await this.activity(orgId),
      transfers: transferRows.map((row) => ({
        id: row.id,
        receiverName: row.receiverName,
        dispatchedAt: row.dispatchedAt.toISOString(),
        declaredKg: declaredBy.get(row.id) ?? null,
        receivedKg: receivedBy.get(row.id) ?? null,
        varianceKg: varianceBy.get(row.id) ?? null,
        status: row.status,
      })),
      inTransitKg: num(inTransit?.total),
      pendingReceipts,
      openExceptions,
      confirmedThisMonthKg: num(confirmed?.total),
    };
  }

  // ------------------------------------------------------------------ finance

  private async financeReporter(
    user: Principal,
    org: { id: string; name: string } | null,
    period: { from: Date; to: Date; label: string },
    generatedAt: string,
  ): Promise<FinanceDashboardSummary> {
    const orgId = user.orgId;
    const fromIso = period.from.toISOString();
    const toIso = period.to.toISOString();

    const [m1, m2, m3, m4, m5, m6, m7] = await Promise.all([
      this.reporting.m1Submitted(orgId, fromIso, toIso),
      this.reporting.m2Accepted(orgId, "collection", fromIso, toIso),
      this.reporting.m3DownstreamConfirmed(orgId, fromIso, toIso),
      this.reporting.m4Rejected(orgId, fromIso, toIso),
      this.reporting.m5Variance(orgId, fromIso, toIso),
      this.reporting.m6Completeness(orgId, fromIso, toIso),
      this.reporting.m7MaterialMix(orgId, fromIso, toIso),
    ]);

    const m7Total = m7.rows.reduce((sum, row) => sum + row.value, 0);

    const exports = orgId
      ? (
          await db
            .select({
              id: auditEvents.id,
              action: auditEvents.action,
              actor: userAccounts.contactEmail,
              objectType: auditEvents.objectType,
              objectId: auditEvents.objectId,
              occurredAt: auditEvents.occurredAt,
              success: auditEvents.success,
              reason: auditEvents.reason,
            })
            .from(auditEvents)
            .leftJoin(userAccounts, eq(userAccounts.id, auditEvents.actorId))
            .where(
              and(
                eq(auditEvents.orgId, orgId),
                sql`${auditEvents.action} IN ('export.generate','report.export','report.download')`,
              ),
            )
            .orderBy(desc(auditEvents.occurredAt))
            .limit(8)
        ).map((row) => ({
          id: row.id,
          action: row.action,
          actor: row.actor,
          objectType: row.objectType,
          objectId: row.objectId,
          occurredAt: row.occurredAt.toISOString(),
          success: row.success,
          detail: row.reason,
        }))
      : [];

    const alerts: DashboardAlert[] = [];
    if (m3.unknownTransfers > 0) {
      alerts.push({
        id: "downstream-unknown",
        severity: "info",
        message: `${m3.unknownTransfers} dispatched transfer${m3.unknownTransfers === 1 ? "" : "s"} have no recovery confirmation. Exports show downstream quantity as unknown, never zero.`,
        href: "/reports",
      });
    }

    return {
      role: "finance_reporter",
      generatedAt,
      period: { from: fromIso, to: toIso, label: period.label },
      org,
      metrics: [
        metric("submitted_kg", "Submitted", m1.value, "kg", "measured", m1.label, METRIC_DEFINITIONS.M1),
        metric("accepted_kg", "Accepted — collection site", m2.value, "kg", "measured", "Verified at collection", METRIC_DEFINITIONS.M2),
        metric("downstream_confirmed_kg", "Downstream confirmed", m3.value, "kg", "measured", "Recovery evidence only", METRIC_DEFINITIONS.M3),
        metric("unknown_downstream", "Unconfirmed transfers", m3.unknownTransfers, "transfers", "measured", "Dispatched without recovery evidence", METRIC_DEFINITIONS.M3),
      ],
      queues: [
        { key: "open_exceptions", label: "Open reconciliation exceptions", value: m5.openExceptions, note: "M5 v1.0" },
        { key: "data_completeness", label: "Chain-of-custody completeness", value: m6.value === null ? null : Math.round(m6.value * 1000) / 10, note: m6.denominator === 0 ? "No transfers in period" : `${m6.numerator} of ${m6.denominator} transfers` },
      ],
      alerts,
      activity: await this.activity(orgId),
      catalogue: [
        { id: "M1", label: "Submitted material", value: m1.value, unit: "kg", basis: "measured", definitionRef: METRIC_DEFINITIONS.M1 },
        { id: "M2", label: "Accepted — collection site", value: m2.value, unit: "kg", basis: "measured", definitionRef: METRIC_DEFINITIONS.M2 },
        { id: "M3", label: "Downstream confirmed", value: m3.value, unit: "kg", basis: "measured", definitionRef: METRIC_DEFINITIONS.M3 },
        { id: "M4", label: "Rejected material", value: m4.value, unit: "kg", basis: "measured", definitionRef: METRIC_DEFINITIONS.M4 },
        { id: "M5", label: "Reconciliation variance", value: m5.variance, unit: "kg", basis: "calculated", definitionRef: METRIC_DEFINITIONS.M5 },
        { id: "M6", label: "Chain-of-custody completeness", value: m6.value === null ? null : Math.round(m6.value * 1000) / 10, unit: "%", basis: "calculated", definitionRef: METRIC_DEFINITIONS.M6 },
        { id: "M7", label: "Material mix", value: m7Total, unit: "kg", basis: "measured", definitionRef: METRIC_DEFINITIONS.M7 },
      ],
      exports,
    };
  }

  // ----------------------------------------------------------------- platform

  private async platformAdmin(
    period: { from: Date; to: Date; label: string },
    generatedAt: string,
  ): Promise<PlatformDashboardSummary> {
    const now = new Date();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const orgRows = await db
      .select({
        id: organisations.id,
        name: organisations.displayName,
        type: organisations.orgType,
        status: organisations.status,
      })
      .from(organisations)
      .orderBy(organisations.legalName);

    const siteCounts = await db
      .select({ orgId: sites.orgId, n: sql<string>`COUNT(*)` })
      .from(sites)
      .groupBy(sites.orgId);

    const userCounts = await db
      .select({ orgId: userAccounts.orgId, n: sql<string>`COUNT(*)` })
      .from(userAccounts)
      .where(eq(userAccounts.accountStatus, "active"))
      .groupBy(userAccounts.orgId);

    const lastActivity = await db
      .select({ orgId: auditEvents.orgId, last: sql<Date | null>`MAX(${auditEvents.occurredAt})` })
      .from(auditEvents)
      .where(sql`${auditEvents.orgId} IS NOT NULL`)
      .groupBy(auditEvents.orgId);

    const verifierCounts = await db
      .select({ orgId: userAccounts.orgId, n: sql<string>`COUNT(*)` })
      .from(userAccounts)
      .where(and(eq(userAccounts.accountStatus, "active"), eq(userAccounts.role, "verifier")))
      .groupBy(userAccounts.orgId);

    const [audit24] = await db
      .select({ n: sql<string>`COUNT(*)`, failures: sql<string>`COUNT(*) FILTER (WHERE ${auditEvents.success} = false)` })
      .from(auditEvents)
      .where(gte(auditEvents.occurredAt, dayAgo));

    const [activeUsers] = await db
      .select({ n: sql<string>`COUNT(*)` })
      .from(userAccounts)
      .where(eq(userAccounts.accountStatus, "active"));

    const [evidence] = await db
      .select({
        total: sql<string>`COUNT(*)`,
        withEvidence: sql<string>`COUNT(*) FILTER (WHERE ${collectionEvents.evidencePrimaryId} IS NOT NULL)`,
      })
      .from(collectionEvents)
      .where(
        and(
          gte(collectionEvents.occurredAt, period.from),
          lte(collectionEvents.occurredAt, period.to),
          sql`${collectionEvents.status} <> 'draft' AND ${collectionEvents.status} <> 'cancelled_reversed'`,
        ),
      );

    const [staleReceipts] = await db
      .select({ n: sql<string>`COUNT(*)` })
      .from(transfers)
      .where(
        and(
          eq(transfers.status, "dispatched"),
          lt(transfers.dispatchedAt, new Date(now.getTime() - 48 * 60 * 60 * 1000)),
        ),
      );

    const [openExceptions] = await db
      .select({ n: sql<string>`COUNT(*)` })
      .from(reconciliationExceptions)
      .where(sql`${reconciliationExceptions.status} IN ('open','investigating')`);

    const [privilegedNoMfa] = await db
      .select({ n: sql<string>`COUNT(*)` })
      .from(userAccounts)
      .where(
        and(
          eq(userAccounts.accountStatus, "active"),
          eq(userAccounts.mfaEnabled, false),
          sql`${userAccounts.role} IN ('platform_admin','org_admin')`,
        ),
      );

    const evidenceTotal = num(evidence?.total) ?? 0;
    const evidenceWith = num(evidence?.withEvidence) ?? 0;
    const evidencePct = evidenceTotal === 0 ? null : Math.round((evidenceWith / evidenceTotal) * 1000) / 10;

    const sitesByOrg = new Map(siteCounts.map((row) => [row.orgId, num(row.n) ?? 0]));
    const usersByOrg = new Map(userCounts.map((row) => [row.orgId, num(row.n) ?? 0]));
    const lastByOrg = new Map(lastActivity.map((row) => [row.orgId, row.last]));
    const verifiersByOrg = new Map(verifierCounts.map((row) => [row.orgId, num(row.n) ?? 0]));

    const alerts: DashboardAlert[] = [];
    const noVerifierOrgs = orgRows.filter(
      (org) => org.type === "institution" && org.status === "active" && (verifiersByOrg.get(org.id) ?? 0) === 0,
    );
    if (noVerifierOrgs.length > 0) {
      const names = noVerifierOrgs.slice(0, 3).map((org) => org.name).join(", ");
      const remainder = noVerifierOrgs.length - 3;
      alerts.push({
        id: "no-verifier",
        severity: "warning",
        message: `${noVerifierOrgs.length} active institution${noVerifierOrgs.length === 1 ? " has" : "s have"} no active verifier${remainder > 0 ? `, including ${names} and ${remainder} more` : `: ${names}`}. Collections cannot be verified.`,
        href: null,
      });
    }
    if ((num(staleReceipts?.n) ?? 0) > 0) {
      alerts.push({
        id: "stale-receipts",
        severity: "warning",
        message: `${num(staleReceipts?.n)} transfer${num(staleReceipts?.n) === 1 ? " has" : "s have"} awaited receipt for more than 48 hours.`,
        href: null,
      });
    }

    const exceptionCount = num(openExceptions?.n) ?? 0;
    const staleCount = num(staleReceipts?.n) ?? 0;
    const noMfaCount = num(privilegedNoMfa?.n) ?? 0;

    return {
      role: "platform_admin",
      generatedAt,
      period: { from: period.from.toISOString(), to: period.to.toISOString(), label: period.label },
      org: null,
      metrics: [
        metric("organisations", "Organisations", orgRows.filter((row) => row.status === "active").length, "active", "measured", `${orgRows.length} registered`, null),
        metric("sites", "Sites", siteCounts.reduce((sum, row) => sum + (num(row.n) ?? 0), 0), "registered", "measured", "Collecting and receiving", null),
        metric("active_users", "Active users", num(activeUsers?.n), "accounts", "measured", "Active status only", null),
        metric("audit_24h", "Audit events", num(audit24?.n), "24h", "measured", `${num(audit24?.failures) ?? 0} failures`, null),
        metric("evidence_pct", "Evidence coverage", evidencePct, "%", evidencePct === null ? "unknown" : "measured", "Non-draft events in period", null),
      ],
      queues: [
        { key: "open_exceptions", label: "Open exceptions", value: exceptionCount, note: "Needs action" },
        { key: "stale_receipts", label: "Receipts overdue", value: staleCount, note: "More than 48 hours" },
        { key: "no_mfa", label: "Privileged without MFA", value: noMfaCount, note: "Security gate" },
      ],
      alerts,
      activity: await this.activity(null, 10),
      organisations: orgRows.map((row) => ({
        id: row.id,
        name: row.name,
        type: row.type,
        sites: sitesByOrg.get(row.id) ?? 0,
        users: usersByOrg.get(row.id) ?? 0,
        lastActivityAt: iso(lastByOrg.get(row.id)),
        status: row.status,
      })),
      quality: [
        {
          check: "Events with evidence attached",
          result: evidencePct === null ? "unknown" : `${evidencePct}%`,
          detail: evidenceTotal === 0 ? "No non-draft events in period" : `${evidenceWith} of ${evidenceTotal} events`,
          status: evidencePct === null ? "unknown" : evidencePct >= 90 ? "pass" : "warning",
        },
        {
          check: "Receipts outstanding > 48h",
          result: String(staleCount),
          detail: staleCount === 0 ? "No overdue receipts" : "Dispatched, not yet received",
          status: staleCount === 0 ? "pass" : "warning",
        },
        {
          check: "Open reconciliation exceptions",
          result: String(exceptionCount),
          detail: exceptionCount === 0 ? "None open" : "Variance unresolved",
          status: exceptionCount === 0 ? "pass" : "action",
        },
        {
          check: "Privileged accounts without MFA",
          result: String(noMfaCount),
          detail: noMfaCount === 0 ? "All privileged accounts enrolled" : "Platform and organisation admins",
          status: noMfaCount === 0 ? "pass" : "warning",
        },
      ],
    };
  }
}
