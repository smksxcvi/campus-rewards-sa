# Execution status - what was executed vs what cannot be

**Honest accounting.** Nothing paid was started; nothing external was verified; no
production was deployed. Synthetic demo data is never real CRSA performance.

Last updated: 2026-12-04 (branch `reconcile/safe`).

---

## Executed (code + schema + docs, in repo)

### Public site and staff portal
- Public pages in `apps/web`: home, students, universities, brands, recovery partners,
  FAQ, privacy, terms, contact and staff sign-in. The public site links to "Staff sign in",
  not "Student login".
- One web build serves both the public site and the portal; no second deployment.
- Six role dashboards: `platform_admin`, `org_admin`, `collector`, `verifier`,
  `transfers_officer`, `finance_reporter`. Dashboard data comes from the shared
  `DashboardSummary` shape and role-scoped `GET /dashboard/summary`.
- Missing data renders as `null`/`unknown`, never `0`.
- Shared UI classes ported from `prototype/`; plain CSS, no Tailwind migration.

### Staff workflows
- **Collections:** manual create (draft or submit), draft edit with `recordVersion`,
  submit draft, evidence upload/view, and CSV import with template, result counts and
  per-row errors.
- **Verification:** queue/history, role-gated to `verifier`, `org_admin`,
  `platform_admin`; collectors are blocked.
- **Transfers:** dispatch, outgoing/incoming tables, receipt, recovery, variance and
  exception display. Platform admins derive the organisation from the selected source
  site or receiver.
- **Reports:** M1-M7 default missing dates to the current calendar month and keep
  missing values as unknown.
- **Account:** password change, MFA status, enrolment, activation and one-time
  recovery-code display.
- **Administration:** one `/admin` screen with users, sites, organisations, audit and
  enquiries tabs. Org admins are scoped to their organisation; platform admins see all.
  Role/status changes revoke sessions, self role/status changes are blocked, at least one
  active platform admin is enforced, and every change is audited.
- **Public enquiries:** `POST /enquiries` (public, throttled) and platform-admin-only
  listing in `/admin`. Contact form validates input and consent.

### Security and tenancy
- Tenant and authorization hardening across collections, sites, transfers, privacy,
  rewards, reporting, verification, evidence, CSV import, retention and auth.
- CORS allow-list; privileged roles require MFA in production (dev bypass only outside
  production).
- Refresh via httpOnly cookie, single-flight 401 retry, revocable logout.
- Health split: `/healthz` liveness and `/readyz` database readiness.
- JSON access logs with request IDs; audit rows capture correlation ID and source IP.
- Migration `0008_enquiries.sql` adds the enquiry table with type/status checks and
  indexes.

### Data and tests
- 28 database tables. Deterministic seed: 2 organisations, 3 sites, programme,
  PET/HDPE2/METAL, six staff accounts, seven collections, 2 transfers, receipt + open
  variance + recycled recovery, evidence, rewards catalogue/ledger/participants and audit
  trail.
- Seed idempotency hardened: re-running repairs missing events, quantities, status
  history, evidence and transfer lines without duplicating rows.
- `db:demo:reset` truncates 28 public tables (preserving migration history) and reseeds.
- **35 API tests** across 7 files, including cross-tenant guards, admin scoping,
  enquiries, golden chain, reporting and rewards.
- **114-check smoke suite** (`pnpm smoke`) covering health/readiness, all six roles,
  dashboards, reports, collections/evidence, verification, transfers, finance write
  denial, admin scoping, public enquiry validation and cross-tenant guards.
  `SMOKE_WRITE=1` adds one real public enquiry.
- API `tsc --noEmit` and web `tsc -b` pass; production web build passes.

### Documentation
- `docs/operations.md` (health, logging, configuration, database lifecycle, smoke,
  incident basics and limits).
- `docs/public-readiness.md`, `docs/public-demo.md`, `docs/adviser-checklist.md`,
  `docs/security-signoff-sheet.md`, security baseline and backup docs.

---

## Cannot be executed with available tools/resources (and NOT faked)

| Item | Why | What's needed |
|---|---|---|
| **Security acceptance checklist signed** | Not signed; controls implemented but not independently verified | Founder signs `docs/security-signoff-sheet.md` after verifying |
| **Independent penetration test** | Requires a paid qualified security tester / tooling | Commission; triage findings |
| **Legal/POPIA approval of `docs/legal/` drafts** | Requires a qualified SA legal/privacy adviser | Engage adviser (`docs/adviser-checklist.md`); nothing legally approved |
| **Information Officer appointed + Information Regulator registration** | Founder-only organisational act | Do it; document |
| **DPA with Google + production subprocessors** | Legal contracts | Execute with adviser |
| **Production hosting on GCP `africa-south1`** | No GCP access, billing or founder approval; no paid resources allowed | Approve + enable billing; create project, Secret Manager, Cloud SQL, bucket |
| **Real production email + domain + TLS** | Small paid spend + external accounts | Approve + provision; register subprocessor |
| **Backup restore tested end-to-end** | Cannot verify against a real production DB | Run the documented drill once; sign off |
| **Monitoring/alerting + uptime in production** | Not provisioned | Configure Cloud Monitoring, uptime checks and error tracking |
| **Secrets manager wired** | No GCP; env-based now | Wire Secret Manager in production |
| **PostgreSQL Row-Level Security (RLS)** | Not enabled; app-layer scoping in place | Add RLS policies on highest-risk tables (defence in depth) |
| **Firebase prototype project verified/decommissioned** | No access to the Firebase console | Verify rules/auth/billing; decide (ADR-9 section 8) |
| **Public synthetic demo actually hosted** | No paid hosting and no approval to deploy | Approve a host + deploy |
| **Container images/compose built locally** | Docker/Podman/nerdctl not installed on this machine | Install a container runtime or build in CI |
| **Append-only DB enforcement active** | `0007_append_only.sql` requires a `crsa_app` role; local app connects as `crsa` | Create the role, grant least privilege, switch `DATABASE_URL` |

---

## What remains as honest limits

- **I cannot make CRSA legally compliant.** Technical capability is not POPIA
  compliance; a qualified adviser and founder organisational steps are required.
- **I cannot create or pay for infrastructure, domains, email, billing or external
  services.**
- **I cannot verify external systems** (GCP console, Firebase, GitHub protection)
  without founder access.
- **I cannot independently pen-test or certify.**
- Nothing was claimed as done that was not built and tested; synthetic data is not real
  CRSA performance; legal drafts are not approved.

---

## Reconciliation with origin/main (PR #10)

- `reconcile/safe` branch created; snapshot merged; tests and builds green.
- Adopted the upstream local-DB safety guard and no-hardcoded-secrets rule. Removed the
  hardcoded dev password, added `run-dev.bat` + `.env.dev`, and aligned dev-only
  fallbacks. The seed requires `CRSA_DEMO_PASSWORD`; production requires
  `JWT_SIGNING_KEY`.
- `main` untouched; `.data/` and `*.tsbuildinfo` are gitignored.
