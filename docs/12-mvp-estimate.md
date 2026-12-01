# 12 — MVP Estimate, Milestones and Pre-Quote Response

**Project:** CRSA · **Phase:** 0 · **Source:** Brief §14.2 (pre-quote written response), §15 (delivery phases), §12 (non-functional targets)
**Status:** Indicative estimate for CRSA approval — ranges are Phase 0 estimates, refined at the end of Phase 1 discovery for a fixed-price conversation.

> ⚠️ **Re-estimate required (November 2026):** the new brief expands Phase 1 with student
> portal, rewards (ledger/catalogue/redemption), commercial records, chain-of-custody stages
> (E13–E15), portals and a public website (E16–E17) — see
> [`14-brief-delta-and-plan.md`](14-brief-delta-and-plan.md) §2. The person-day ranges and
> cost assumptions below **predate** that expansion and will be restated once the founder
> acknowledges F-1. Hosting figures reference ADR-9 Option B (≈US$13–19/month production).
> Third-party costs: none active today; any future vendor enters
> [`legal/07-subprocessor-and-transfer-register.md`](legal/07-subprocessor-and-transfer-register.md)
> with a cost row before adoption.

> §14.2 requires this written response **before quoting a final cost or timeline**: architecture
> and trade-offs (→ `02`), included/excluded scope (→ `01`, `10`), data model and tenant isolation
> (→ `03`), privacy/security controls (→ `07`, `08`), ownership and hosting (→ `02` ADR-9/10),
> milestones and tests (→ below), recurring third-party costs (→ below), assumptions (→ below).

---

## 1. Estimate by epic (person-days, incl. code review + automated tests)

| Epic | Scope | Low | High |
|---|---|---|---|
| **E0** Foundation & environments | Monorepo, 3 envs, secrets, migrations, insert-only grants, CI, cross-tenant harness | 8 | 12 |
| **E1** Identity, RBAC & tenant isolation | Invites, MFA, sessions, reset, rate limits, roles/grants, server-side authz, **cross-tenant suite**, access review, offboarding | 14 | 20 |
| **E2** Organisations, sites, programmes | CRUD + audit + read-only enforcement | 6 | 9 |
| **E3** Material catalogue | Versioning, approval, capture validation | 4 | 6 |
| **E4** Collection event capture | Form + drafts + validation + idempotency + weights + evidence upload pipeline | 10 | 14 |
| **E5** Verification & corrections | Transition table, review queue, separation of duties, corrections/reversals, concurrency, flags | 12 | 16 |
| **E6** Transfers & reconciliation | Dispatch, receipts, exceptions, receiver scoping, chain of custody | 10 | 14 |
| **E7** Dashboard & usability | KPI strip, filters/URL state, mobile capture polish, states | 6 | 9 |
| **E8** Reporting, metrics & exports | Governed views, metric headers, unknown≠zero, CSV export/import, impact calc, golden tests | 12 | 18 |
| **E9** Privacy capability | Notice, consent, DSR workflow, inventory enforcement, reporting-view boundary, suppression, retention jobs | 8 | 12 |
| **E10** Security baseline | Headers/CORS/CSRF, injection tests, audit coverage, log allowlist, threat-model controls | 8 | 12 |
| **E11** Observability, backups, recovery | Logs/metrics/alerts, uptime, error tracking, backups + restore test, pipeline/rollback | 5 | 8 |
| **E12** Documentation & handover | API docs, guides, training, exit plan, UAT checklist, support model | 8 | 12 |
| **Subtotal — build** | | **111** | **162** |
| UAT support, defect fixes & contingency (~15%) | Pilot feedback loop + remediation | 17 | 24 |
| **Total Phase 1 (excl. Phase 0)** | | **128** | **186** |

**Phase 0 (this engagement):** discovery brief, architecture/ADRs, ERD, data dictionary,
classification, data flows, threat model, privacy review, KPI catalogue, prototype, backlog,
risk register, estimate — **10–15 person-days** (largely complete).

### Reading the range
- **One full-time developer:** ≈ 26–37 weeks for Phase 1.
- **Two developers:** ≈ 13–19 weeks (parallelism limited by review and integration points).
- The **low end** assumes a co-located decision-maker (fast approvals), no SSO requirement,
  one pilot institution, and no changes to the approved KPI set. The **high end** assumes
  slow approval cycles, an SSO requirement, or additional reporting definitions.
- Every range **includes** the automated tests required by the acceptance criteria — tests are
  not a separate line item, because §13 gates cannot be met otherwise.

## 2. Milestones, gates and tests

| Milestone | Contents | Exit gate (tested) |
|---|---|---|
| **M0 — Phase 0 exit** *(now)* | This document set + prototype | CRSA approves specification, data model, UX prototype, risk register and MVP estimate (brief §15) |
| **M1 — Secure foundation** | E0 + E1 | **Cross-tenant suite green**; MFA works; secrets absent from repo; no unresolved high finding; CI blocks merge |
| **M2 — Core transaction workflow** | E2–E6 | Pilot can record, verify, transfer and reconcile actual transactions; status matrix fully tested; approval history proven; correction preserves prior values |
| **M3 — Reporting & privacy** | E7–E9 | Repeatable reports: export totals reconcile to UI for same filters; unknown≠zero verified; privacy notice/consent/DSR functional; exports permission-gated and logged |
| **M4 — Launch gates** | E10–E12 | Pen test or qualified review complete (no unresolved critical/high without written risk acceptance); **backup restore demonstrated** in staging; handover package delivered; §13 checklist signed |
| **Pilot go-live** | UAT + deployment | §13 acceptance checklist signed by CRSA; incident plan and support model active |

Test types per milestone: unit · integration · **authorisation/cross-tenant** · abuse-case ·
E2E (Playwright on the §13 critical paths) · dependency & secret scanning · performance spot-check
(<3 s authenticated screens at agreed pilot scale) · accessibility pass (WCAG 2.2 AA).

## 3. Recurring third-party costs (indicative, billed to the CRSA-owned account)

| Item | Phase 1 indicative | Notes |
|---|---|---|
| Cloud hosting (**ADR-9 decided: Google Cloud**) | Cloud Run + Cloud SQL + Storage + Secret Manager, `africa-south1` | **≈ US$13–19/mo** production (Option B, recommended) · ≈ US$17–20 (Option A) · dev/staging on always-free US tier = **$0** (synthetic only) · first-year ≈ US$160–250 + one-off pen test — **billing requires founder approval** (see `decisions/ADR-9-hosting.md` §5) |
| Object storage (evidence + exports) | ~$5–25/mo | Scales with photo volume |
| Email provider (invites, security messages) | ~$0–20/mo | Transactional only in Phase 1 |
| Error tracking / monitoring | ~$0–50/mo, or self-hosted at ~$0 + ops time | Must sit under CRSA account; location recorded for POPIA |
| Secrets manager | ~$0–10/mo | Cloud-native |
| Domain + TLS | ~$15/yr + certificates | CRSA-owned |
| **Independent pen test / qualified security review** | **one-off ~R50k–R150k** (or documented equivalent) | Launch gate (§9.1); scope confirmed at M4 |
| Post-launch support/retention | Contract point (§14.2): warranty/defect period, then agreed maintenance rate + response times | To be priced in the development agreement |

*No per-seat SaaS lock-in; no cost scales with the number of partners in Phase 1.*

## 4. Assumptions behind the estimate

1. Phase 0 documents are approved without material rework; acceptance criteria are then
   **fixed** under change control.
2. Decisions stay fast: hosting (ADR-9), auth (ADR-3), and KPI definitions (docs/09) approved
   at or shortly after Phase 0 exit.
3. One pilot institution, single-digit collection sites, low-thousands of events/month (A1).
4. Manual measurement and local accounts in Phase 1; no SSO unless a partner requires it
   (**flagged as a scope/cost change if it appears**).
5. No rewards, wallet, native app, RVM or public API in Phase 1 (explicitly out of scope).
6. CRSA provides: cloud account, domain, email service, repo organisation, legal review, pilot
   users for UAT, and timely approvals — developer cannot proceed past gates without them.
7. UI follows the approved prototype and a single design system; no bespoke illustration or
   animation work (§7.1 explicitly avoids them).
8. English-only UI; Africa/Johannesburg display timezone; kg default unit; ZAR only if prices
   appear.
9. Estimates exclude: legal drafting, penetration testing fees, third-party licence fees,
   content/copywriting, and any Phase 2+ features.
10. Work is performed with standard tooling; no real personal data is used during development
    (synthetic data only, §9.2).

## 5. Change-control triggers (must be flagged before adding to scope — §2, §14.2)

Any feature involving: **new personal data** · a **new data recipient** · **cross-border
processing** · **cash-like rewards** · a **new environmental claim** · native apps ·
machine/RVM integration · SSO · a new reporting definition that changes a published metric.

Each trigger requires a written impact note: cost, privacy risk, security risk, supplier
dependency — and CRSA approval before implementation.

## 6. Recommended next steps after Phase 0 approval

1. CRSA confirms hosting option (ADR-9) and auth option (ADR-3).
2. Create CRSA-owned repository, cloud account, domain and secrets manager (R-02 gate).
3. CRSA legal: operator agreements, privacy notice, Information Officer, retention schedule
   (R-04) — can run in parallel with M1.
4. Fix KPI definitions (docs/09) with the methodology owner.
5. Kick off M1; first cross-tenant suite result demonstrated within the first sprint.
