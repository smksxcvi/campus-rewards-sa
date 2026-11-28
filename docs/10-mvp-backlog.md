# 10 — MVP Backlog (Phase 1: data-first MVP)

**Project:** CRSA · **Phase:** 0 → 1 · **Source:** Brief §2.1 (in scope), §13 (acceptance criteria/launch gates), §15 (delivery phases), Appendix A (screens)
**Status:** Proposed — CRSA approves scope and acceptance criteria at Phase 0 exit; acceptance criteria are then **fixed** (change control applies).

**Definition of done (every story):** server-side authorisation enforced · tenant scope tested ·
auditable where the story touches high-impact actions · automated test written · no PII added
beyond the approved inventory (`08` §2/§4) · documented in the data dictionary if it adds fields.

**Priority order (brief §15.1):** (1) data integrity & tenant isolation → (2) privacy & security →
(3) collection/verification/transfer workflow → (4) reproducible reporting & exports →
(5) operational usability → (6) rewards/polish → (7) automation. *Never sacrifice data governance
for a feature-rich demo.*

---

## Epic E0 — Foundation & environments
*Priority 1 · Blocks everything*

| ID | Story | Acceptance criteria (traces to §13) |
|---|---|---|
| E0.1 | Monorepo scaffold (`apps/api`, `apps/web`, `packages/shared`), lint/typecheck/test wired | `pnpm check` passes on a clean clone; CI runs on every PR |
| E0.2 | Three environments (dev, staging, prod) with separate DB, bucket, secrets | Prod data cannot reach dev (test: prod connection string absent from non-prod config) |
| E0.3 | Secrets manager integration; `.env.example` documents names only | **Secrets not present in the source repository** (§13) — CI secret scan enabled and passing |
| E0.4 | Forward-only SQL migrations reviewed as code; rollback path documented | Migrations run on empty DB end-to-end in CI; no destructive migration without documented recovery |
| E0.5 | PostgreSQL schema from `03-erd.md` incl. insert-only grants on history tables | App DB role cannot UPDATE/DELETE `audit_event`, `event_status_history`, `event_correction` (integration test) |
| E0.6 | Automated test harness incl. **cross-tenant test suite** scaffold | Suite runs in CI; a deliberately broken scope check fails the build (mutation check performed once) |
| E0.7 | PR review + dependency scanning + secret scanning pipeline | Pipeline blocks merge on high-severity dependency finding |

## Epic E1 — Identity, RBAC and tenant isolation
*Priority 1 (data integrity + security)*

| ID | Story | Acceptance criteria |
|---|---|---|
| E1.1 | Email/password signup via invitation only; Argon2id hashing; no account enumeration | Invalid email and invalid password return identical errors; timing difference tested |
| E1.2 | MFA (TOTP) required for CRSA privileged roles | Admin without MFA cannot complete sign-in; recovery codes work; tested |
| E1.3 | Sessions: idle + absolute expiry, revocation on password/role change | Old session rejected after password change (test) |
| E1.4 | Password reset: single-use, expiring token, not logged | Token reuse rejected; token absent from logs (test) |
| E1.5 | Roles from the §3 table + `org_scope_grant`; deny by default | Each role allowed/denied action matrix asserted in tests |
| E1.6 | Server-side authz on **every** API route, export and record lookup | Route inventory test: no endpoint reachable without scope check (guard-coverage test) |
| E1.7 | Cross-tenant suite: Partner A cannot read/write Partner B by ID, URL, filter or export | **Tenant isolation gate (§13)**: 403/404 with no data leakage across all entities |
| E1.8 | Login rate limiting + lockout with throttled-attempt messaging | Repeated failures throttle per policy; alert emitted |
| E1.9 | Access-review function (list grants, confirm/revoke, time-limited support access) | Revocation takes effect immediately; every decision audited |
| E1.10 | Offboarding: deactivate user → sessions revoked, history retained | Deactivated user cannot sign in; transaction history unchanged |

## Epic E2 — Organisations, sites, programmes administration
*Priority 3*

| ID | Story | Acceptance criteria |
|---|---|---|
| E2.1 | CRUD organisations with type, status, contract tier, permitted data scopes | Create/update writes audit event with reason; scope changes re-evaluated for affected users |
| E2.2 | CRUD sites with unique `site_code` per org, active dates, responsible operator | Duplicate code → typed validation error; inactive site not selectable for new events |
| E2.3 | Programme records with contract reference and validity dates | Events outside programme validity flagged in reports (not hidden) |
| E2.4 | Non-admins get read-only views; attempted changes denied server-side | Permission failure test per §13 (Appendix A "permission failure" state) |

## Epic E3 — Material catalogue (versioned)
*Priority 3*

| ID | Story | Acceptance criteria |
|---|---|---|
| E3.1 | Material versions: code, label, family, accepted/rejected forms, standard unit, contamination rule, reporting category, effective dates, approval status | New version never edits an old one; active/historical/pending states enforced |
| E3.2 | Catalogue validation at capture: only valid versions selectable for the event time | Event created with a version invalid at `occurred_at` is rejected |
| E3.3 | Material-mix reporting uses the controlled taxonomy | Material-mix totals reconcile to event totals for the same filters (golden test) |

## Epic E4 — Collection event capture
*Priority 3 (core workflow)*

| ID | Story | Acceptance criteria |
|---|---|---|
| E4.1 | Create event: site (defaulted from assignment), material, quantity+unit, gross/tare/net, measurement method, event time, source channel, submitter | **Collection event integrity (§13)**: required fields validated; net computed/checked (`gross ≥ tare`); units mandatory |
| E4.2 | Draft state with persistence (offline-tolerant), submit, discard | Drafts excluded from official totals (test on every metric) |
| E4.3 | Idempotency keys on submit (UI + API + CSV) | **Duplicate retries do not create duplicate records (§13)** |
| E4.4 | Plausible-weight and duplicate-submission warnings with override reason | Override reason recorded and flagged for human review |
| E4.5 | Optional evidence upload (allowlist, size limit, EXIF strip, scan, checksum) | **Files gate (§13)**: blocked-scan file issues no link; guessed URL returns 403; expiring link expires |
| E4.6 | Manual vs device measurement labelling; device ID + calibration metadata when used | Manual entries labelled manual in detail view and reports |

## Epic E5 — Verification, status workflow, corrections
*Priority 2–3 (integrity + workflow)*

| ID | Story | Acceptance criteria |
|---|---|---|
| E5.1 | Controlled status transition table enforced server-side | Illegal transition → typed error; no skip of required checks (test the full matrix) |
| E5.2 | Review queue: verify / partial accept / reject / request evidence with reason codes | **Approval history (§13)**: actor, timestamp, reason recorded; previous values reviewable |
| E5.3 | Separation of duties: submitter ≠ verifier; documented override reason | Self-approval blocked where configured; override writes reason + audit |
| E5.4 | Accepted + rejected = submitted reconciliation with documented exceptions | Reconciliation failure blocked unless exception reason supplied |
| E5.5 | Corrections: field-level old/new values, reason, actor, approver (append-only) | No silent overwrite — original remains readable (test: correction does not destroy prior value) |
| E5.6 | Reversal/cancel: original retained + reversal row + reason | Reversed record shows both rows in timeline (§13 approval history) |
| E5.7 | Optimistic concurrency (`record_version`) → conflict state | Simultaneous update produces conflict, never last-write-wins |
| E5.8 | Rule-based suspicion flags → human review queue (no auto-accusation) | Flags visible with reasons; no automated denial of rewards/rights |

## Epic E6 — Transfers, receipts, reconciliation
*Priority 3 (chain of custody)*

| ID | Story | Acceptance criteria |
|---|---|---|
| E6.1 | Create transfer: source site, receiver org/site, dispatch time, batch lines with declared quantities, proof reference | Receiver sees transfers where they are the addressee **only** (tenant test) |
| E6.2 | Receiver confirmation: received weight, accepted/rejected, quality, proof, discrepancy reason | **Chain of custody (§13)**: reports distinguish collected/accepted/dispatched/downstream-confirmed |
| E6.3 | Reconciliation exception: declared − received (unit-normalised), open→resolved workflow | Missing receiver data shown as unknown/pending, **never zero** (test) |
| E6.4 | Receiver cannot browse unrelated sites or other buyers' commercial data | Cross-partner access test (§13 tenant isolation) |
| E6.5 | Further downstream transfer allowed after confirmation | Batch closes or chains; totals do not double-count |

## Epic E7 — Dashboard & operational usability
*Priority 5*

| ID | Story | Acceptance criteria |
|---|---|---|
| E7.1 | Overview: 4–6 KPIs with definitions, exceptions above trends, freshness timestamps | Each KPI links its definition; exceptions render before charts |
| E7.2 | Filters (date, org, site, material, checkpoint) reflected in shareable URL | URL contains no secrets or personal data (test) |
| E7.3 | Mobile browser capture: short form, ≥44px targets, draft persistence on connection drop | Usability test with a site operator on a phone (§12) |
| E7.4 | Empty/loading/no-permission/stale states per Appendix A | Every screen has its listed states implemented and tested |

## E8 — Reporting, metrics and exports
*Priority 4 (reproducible reporting)*

| ID | Story | Acceptance criteria |
|---|---|---|
| E8.1 | Versioned metric definitions (from `09`) implemented as governed SQL views | **Analytics reproducibility (§13)**: written definition, unit, filter logic, data source per KPI |
| E8.2 | Metric header on every report/export: ID, generation time, period, filters, definitions, methodology version | Header present in UI and CSV (golden test) |
| E8.3 | Unknown ≠ zero rendering across all metrics | Downstream-missing data appears as unknown/pending (test) |
| E8.4 | CSV export: permission-gated, row/field scoped, logged, expiring link | **Exports gate (§13)**: only authorised users; export logged; file contains only in-scope rows/fields |
| E8.5 | CSV import: versioned templates, schema validation, error report, dedupe | Import errors reported per row; replay does not duplicate |
| E8.6 | Impact calculations: factor version stored with output; estimate labelling; methodology note | No hard-coded universal factor; every derived figure carries factor version + label |
| E8.7 | Golden tests: fixed dataset → hand-computed expected values for each metric | Export totals reconcile to on-screen report for same filters (§13) |

## Epic E9 — Privacy capability
*Priority 2 (privacy by design)*

| ID | Story | Acceptance criteria |
|---|---|---|
| E9.1 | Privacy notice at point of collection; versioned | **Privacy gate (§13)**: notice visible; notice version stored on consent rows |
| E9.2 | Separate, purpose-specific consent records with withdrawal | Marketing consent separate from service access; withdrawal = one action |
| E9.3 | Data-subject request workflow: types, identity verification, due dates, outcomes, private staff queue | Requests can be logged and tracked (§13); overdue flagged |
| E9.4 | Data inventory enforced: no new field without purpose/lawful basis/retention recorded | PR checklist + schema review; §4 "not collected by default" list respected |
| E9.5 | Reporting views have no join path to personal contact data | Static analysis/test: report queries cannot select `user_account` contact columns |
| E9.6 | Small-cohort suppression utility for aggregate releases | Suppression applied in brand/public exports; threshold configurable after re-identification review |
| E9.7 | Retention jobs: delete/de-identify per schedule with documented holds | Retention run produces a log of actions + exceptions |

## Epic E10 — Security baseline
*Priority 2 · launch gate*

| ID | Story | Acceptance criteria |
|---|---|---|
| E10.1 | Security headers, CORS allowlist, CSRF protection, rate + size limits | Header/CORS tests; **security headers and validation checked (§13)** |
| E10.2 | Parameterised queries, output encoding, CSP | Injection test suite passes; no `innerHTML` with user data |
| E10.3 | Object storage: private, random names, presigned expiring URLs, malware scan | Covered in E4.5; pen test confirms no public/guessable access |
| E10.4 | Audit events for sign-ins, failed access, role changes, exports, verification/reversal, config changes, support access | Audit query returns each category (test) |
| E10.5 | Log field allowlist — no passwords/tokens/PII in logs | Test writes a sensitive field and asserts absence from log sink |
| E10.6 | Threat model controls implemented + incident response plan documented | Pre-launch pen test or qualified review completed; findings tracked |
| E10.7 | Lightweight threat model review + subprocessor inventory | Documented before enabling any provider (§9.1) |

## Epic E11 — Observability, backups, recovery
*Priority 2 · launch gate*

| ID | Story | Acceptance criteria |
|---|---|---|
| E11.1 | Structured logs with correlation IDs; metrics (latency, errors, failed jobs, auth abuse, exports, data-quality exceptions); alerts | Alerts fire in a synthetic failure test |
| E11.2 | Uptime checks + error tracking under CRSA-owned account | Subprocessor/location recorded; no PII in error payloads |
| E11.3 | Automated encrypted backups, restricted restore role, retention | Backup job success alerting |
| E11.4 | Documented restore procedure + quarterly restore test | **Recovery gate (§13)**: restore demonstrated in non-production with recorded outcome; RPO 24h / RTO 2 BD validated |
| E11.5 | Deployment pipeline with separate prod; rollback procedure | Deploy + rollback rehearsed in staging |

## Epic E12 — Documentation, handover & support
*Priority 4 · contractual (§14.1)*

| ID | Story | Acceptance criteria |
|---|---|---|
| E12.1 | Architecture diagram, ERD, data dictionary, classification inventory, data-flow diagrams | Delivered as living docs in the CRSA repo (this Phase 0 set + updates) |
| E12.2 | API specification (OpenAPI), integration notes, report metric definitions, sample exports | API docs generated from code and versioned |
| E12.3 | Test plan, synthetic test-data strategy, security scan results, UAT checklist | **§13 checklist** exists as executable artefacts |
| E12.4 | Deployment pipeline docs, monitoring/alert setup, backup/restore guide, incident technical notes, rollback procedure | CRSA can deploy with vendor assistance documented (§13 ownership handover) |
| E12.5 | Administrator guide, end-user guide, training + recorded handover session | Handover session delivered |
| E12.6 | Exit/handover plan: data export, backup transfer, credential transfer, open issues, deletion of developer copies | **Ownership handover gate (§13)**: CRSA controls repo + cloud; can deploy |
| E12.7 | Warranty/defect-fix period, support model, response times, change-request process | Contract points agreed (§14.2) |

---

## Traceability: §13 launch gates → epics

| §13 Launch gate | Covered by |
|---|---|
| Tenant isolation | E1.6, E1.7, E6.1, E6.4 |
| Collection event integrity | E4.1, E4.3, E4.4 |
| Approval history | E5.2, E5.5, E5.6 |
| Chain of custody | E6.2, E6.3, E8.3 |
| Analytics reproducibility | E8.1, E8.2, E8.7 |
| Privacy | E9.1–E9.6 |
| Exports | E8.4, E1.6 |
| Security | E1.1–E1.8, E10.1–E10.6 |
| Files | E4.5, E10.3 |
| Recovery | E11.3, E11.4 |
| Privacy breach readiness | E9.3, E9.4, E11.2 (+ CRSA incident plan) |
| Ownership handover | E0.2, E0.3, E12.4, E12.6 |
| No unresolved critical/high findings | E7/E10 + pen test (E10.6) |

## Explicitly not in the Phase 1 backlog

Native apps · RVM/machine control · wallet/stored value/cash-out · AI waste identification ·
public leaderboards · unrestricted public APIs · data marketplace/warehouse · automated
environmental claims · participant accounts and reward ledger (**Phase 2**) · SSO unless a
pilot partner requires it (**flag as scope change first**).

## Phase 2 preview (for schema compatibility only — not scheduled)

Participant account/PWA · privacy settings for participants · own-activity view · reward
eligibility + append-only ledger · redemption process · support workflow. Exit condition:
reward rules approved, liability reconciled, disputes handled, legal review complete.
