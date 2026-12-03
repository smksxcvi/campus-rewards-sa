// Dashboard summary contract.
//
// Every quantity that the platform cannot know is `null`, never `0`.
// A `0` means the underlying records genuinely sum to zero; `null` means
// "no basis to compute" and the UI must render it as unknown.
//
// Each role receives a discriminated variant so the web app can narrow on
// `summary.role` instead of guessing which fields are present.

import type { UserRole } from "./index.js";

export type MetricBasis = "measured" | "calculated" | "estimated" | "unknown";

export interface DashboardMetric {
  /** Stable metric key, e.g. "submitted_kg" or "M1". */
  key: string;
  label: string;
  value: number | null;
  unit: string;
  basis: MetricBasis;
  /** Versioned definition reference, e.g. "M1 v1.2". */
  definitionRef: string | null;
  note: string | null;
}

export interface DashboardQueueCount {
  key: string;
  label: string;
  value: number | null;
  note: string | null;
}

export type DashboardAlertSeverity = "info" | "warning" | "critical";

export interface DashboardAlert {
  id: string;
  severity: DashboardAlertSeverity;
  message: string;
  href: string | null;
}

export interface DashboardActivity {
  id: string;
  action: string;
  actor: string | null;
  objectType: string;
  objectId: string | null;
  occurredAt: string;
  success: boolean;
  detail: string | null;
}

export interface DashboardSummaryBase {
  generatedAt: string;
  period: { from: string; to: string; label: string };
  /** Null for a platform admin viewing across tenants. */
  org: { id: string; name: string } | null;
  metrics: DashboardMetric[];
  queues: DashboardQueueCount[];
  alerts: DashboardAlert[];
  activity: DashboardActivity[];
}

export interface SitePerformanceRow {
  id: string;
  code: string;
  name: string;
  submittedKg: number | null;
  acceptedKg: number | null;
  contaminationPct: number | null;
  pendingReview: number;
}

export interface OrgAdminDashboardSummary extends DashboardSummaryBase {
  role: "org_admin";
  sites: SitePerformanceRow[];
  participation: {
    activeParticipants: number | null;
    note: string;
  };
}

export interface VerificationQueueRow {
  id: string;
  siteName: string;
  material: string;
  submitter: string | null;
  submittedQuantity: number;
  unit: string;
  occurredAt: string;
  ageHours: number;
}

export interface VerifierDashboardSummary extends DashboardSummaryBase {
  role: "verifier";
  queue: VerificationQueueRow[];
  over48h: number;
  reviewedToday: number;
  oldestPendingAt: string | null;
}

export interface CollectorSubmissionRow {
  id: string;
  material: string;
  quantity: number;
  unit: string;
  status: string;
  occurredAt: string;
}

export interface CollectorDashboardSummary extends DashboardSummaryBase {
  role: "collector";
  today: {
    submittedKg: number | null;
    acceptedKg: number | null;
    drafts: number;
    rejectedLast7Days: number;
    pendingPoints: number | null;
  };
  submissions: CollectorSubmissionRow[];
}

export interface TransferRow {
  id: string;
  receiverName: string;
  dispatchedAt: string;
  declaredKg: number | null;
  receivedKg: number | null;
  varianceKg: number | null;
  status: string;
}

export interface TransfersDashboardSummary extends DashboardSummaryBase {
  role: "transfers_officer";
  transfers: TransferRow[];
  inTransitKg: number | null;
  pendingReceipts: number;
  openExceptions: number;
  confirmedThisMonthKg: number | null;
}

export interface MetricCatalogueRow {
  id: string;
  label: string;
  value: number | null;
  unit: string;
  basis: MetricBasis;
  definitionRef: string;
}

export interface FinanceDashboardSummary extends DashboardSummaryBase {
  role: "finance_reporter";
  catalogue: MetricCatalogueRow[];
  exports: DashboardActivity[];
}

export type OrganisationType =
  | "institution"
  | "recycler"
  | "brand"
  | "crsa"
  | "buyback"
  | "other";

export interface OrganisationRow {
  id: string;
  name: string;
  type: OrganisationType;
  sites: number;
  users: number;
  lastActivityAt: string | null;
  status: "active" | "suspended" | "inactive";
}

export type QualityStatus = "pass" | "warning" | "action" | "unknown";

export interface QualityCheckRow {
  check: string;
  result: string;
  detail: string;
  status: QualityStatus;
}

export interface PlatformDashboardSummary extends DashboardSummaryBase {
  role: "platform_admin";
  organisations: OrganisationRow[];
  quality: QualityCheckRow[];
}

export type DashboardSummary =
  | OrgAdminDashboardSummary
  | VerifierDashboardSummary
  | CollectorDashboardSummary
  | TransfersDashboardSummary
  | FinanceDashboardSummary
  | PlatformDashboardSummary;

export type DashboardSummaryFor<R extends UserRole> = Extract<
  DashboardSummary,
  { role: R }
>;
