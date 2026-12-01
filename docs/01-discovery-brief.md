# 01 — Discovery Brief

**Project:** Campus Rewards SA (CRSA) data-first software platform
**Owner:** SMKSXCVI (PTY) Ltd · **Phase:** 0 (discovery and design)
**Source:** CRSA Data-First Software Production Brief v1.0, 29 October 2026
**Status:** Draft for CRSA approval

> ⚠️ **Extended/superseded in part** by the *Product Development, Software Architecture &
> Commercial Implementation Brief* (November 2026): named UP pilot, student portal, rewards in
> Phase 1, three ledgers, commercial records, chain-of-custody stages, public website, EPR
> readiness. Scope changes are catalogued in
> [`14-brief-delta-and-plan.md`](14-brief-delta-and-plan.md) (D-1…D-11); the new brief governs
> where the two differ. This document remains the Phase 0 specification baseline (roles,
> workflows, exclusions) except where updated there.

---

## 1. Purpose

CRSA coordinates recycling collection across a circular-economy network: institutions
(universities), collection sites, buy-back centres/recyclers/upcyclers, brands/sponsors,
and (later) participants. The software must carry a reliable chain from **collection
event → verification → transfer → downstream acceptance**, and must always distinguish:

- what was **submitted**, what was **accepted**, what was **transferred**, and what was
  **downstream-confirmed** — these quantities are never interchangeable;
- which numbers are **measured facts**, which are **calculated estimates**, and which are
  **not yet verified**.

**Primary objective:** a secure, auditable, interoperable data system that lets CRSA
coordinate collection operations and deliver defensible reporting to each authorised
partner — without surrendering control of the underlying technology or making
unsubstantiated impact claims.

## 2. Core instructions (from the brief)

| Core instruction | What it means for the build |
|---|---|
| Build the data layer first | Treat CRSA as a recycling operations and impact-data platform, not a consumer app. |
| CRSA must retain control | Source code, hosting, database access, documentation, data dictionary, analytics logic and export capability must not depend on a supplier-owned account. |
| Prove before scaling | Deliver a secure, useful pilot MVP first. Rewards, mobile-specific features and machine integrations only after the operating model is validated. |
| Privacy is a design requirement | Minimum personal information, partner-scoped data limits, no sale of identifiable user-level personal information. |

## 3. In scope for the first release (Phase 1 MVP)

1. Responsive browser-based operations platform (desktop, tablet, mobile browser / PWA-ready).
2. Organisation, partner and collection-site management.
3. Material catalogue: units, accepted forms, contamination rules, configurable categories, versioned.
4. Manual collection-event capture with status workflow, verifier, evidence reference and correction history.
5. Weights and quantities with units, validation, gross/tare/net fields, measurement source.
6. Transfer and downstream receipt records linking a material event/batch to a receiving partner.
7. Tenant-scoped dashboard and reporting for CRSA administrators and authorised institutional users.
8. CSV export of permitted operational/reporting data with documented column definitions.
9. Role-based access control, audit logs, account controls, data-subject-request workflow support, privacy notices.
10. Basic system monitoring, backups, error tracking, deployment separation, security testing.

## 4. Out of scope for the initial MVP (unless separately approved)

- Native iOS/Android apps (responsive web or PWA first; reassess when adoption is evidenced).
- Live RVM control, machine firmware, telemetry, vendor-specific integrations.
- Cash wallet, stored-value account, cash-out, peer-to-peer reward transfer.
- AI-based waste identification, automated impact predictions, public personal-performance leaderboards.
- Unrestricted public APIs; broad partner access to person-level data.
- Complex data marketplace, real-time enterprise data warehouse, cross-country deployment.
- Automated environmental claims without an approved methodology and source register.

**Change control:** any proposed feature that materially changes cost, privacy risk,
security risk or supplier dependency must be identified and flagged to CRSA *before* it is
added to scope.

## 5. Users and roles

RBAC plus organisation/site/programme scoping are enforced **together** on the server.
A role alone is never sufficient. Default access is **deny**.

| Role | Allowed scope and core actions | Restrictions |
|---|---|---|
| **CRSA platform administrator** | Manage platform settings, organisations, sites, material catalogue, role assignments, approved exports, system reports. | High-risk actions require MFA and an audit reason. No shared administrator accounts. |
| **CRSA operations officer** | Review collection events; approve/reject/adjust records; reconcile transfers; manage exceptions. | Cannot manage production secrets or change security settings unless separately authorised. |
| **Institution administrator** | View only its institution's sites, programme data and contracted reports; manage approved local users. | Cannot view other institutions, global participant profiles, or another partner's transactions. |
| **Site operator / collector** | Create collection events for assigned sites; add allowed evidence; view own work queue and submission status. | Cannot approve own high-risk transactions where separation of duties is configured. |
| **Buy-back centre / recycler / upcycler** | View incoming transfers addressed to that organisation; record received weight, material quality, acceptance/rejection. | Cannot browse unrelated sites or other buyers' commercial data. |
| **Brand / sponsor analyst** | View contracted aggregate reports and programme-level indicators. | No names, contact details, student IDs, person-level histories, or unfiltered transaction export by default. |
| **Participant / recycler user** *(later phase)* | View own verified activity, reward ledger, privacy settings, request support. | Cannot alter verified event data or view another participant. |
| **Auditor / read-only reviewer** | Read a defined scope of records, calculation definitions and audit events for a stated period. | No create/edit/delete; access time-limited and logged. |
| **Developer support** | Synthetic data in non-production; production access exceptional, approved, time-bound. | No routine access to production personal data; every exception logged and reviewed. |

### 5.1 Permission design rules

- Enforce authorisation on the server for every API request, export and record lookup —
  not by hiding buttons in the UI.
- Scope every tenant-owned record to an organisation and, where needed, a site or
  programme. Automated tests must prove cross-tenant access is blocked.
- Individual accounts; MFA for administrators and privileged users; invitation expiry;
  secure recovery; prompt offboarding.
- Separate submitter and verifier roles where practical; a documented override reason
  when one person must do both.
- Export permissions separately granted, logged, limited by scope and date range;
  re-authentication considered for bulk exports.
- Periodic access-review function so CRSA can confirm each user still needs their permissions.

## 6. Core workflows

### 6.1 Collection and verification

1. Create a collection event at a registered organisation/site, by an authorised user or
   approved integration.
2. Capture event ID, event time, material type, quantity and unit, source channel,
   submitter, measurement source, optional evidence.
3. Validate required fields, plausible weights, allowed materials, duplicate submissions
   and site permissions **before** accepting the event.
4. Set the event to Submitted or Pending verification. It is **not** accepted material and
   **not** an earned reward at this point.
5. An authorised reviewer verifies, partially accepts, rejects, or requests correction.
   Record reason codes and evidence for material changes.
6. When accepted, create a ledger entry for the accepted quantity and — only if enabled —
   mark the associated reward pending/earned per a versioned rule.
7. On transfer, record sender, receiver, dispatch time, batch contents, declared quantity,
   reference/evidence.
8. The receiving facility records received quantity, quality/contamination and acceptance
   status. Dispatch-vs-received differences become **reconciliation exceptions**.
9. Reports show submitted, accepted, transferred and downstream-confirmed quantities
   separately. A batch is never labelled fully recovered solely because it left the
   collection site.

### 6.2 Corrections and fraud resistance

- Never silently overwrite a verified weight, destination, reward or verification
  outcome. Write a correction or reversing event with old value, new value, actor, time
  and reason.
- Idempotency keys for API and device submissions so retries do not duplicate transactions.
- Flag suspicious duplicates, impossible repeated weights, high-frequency submissions,
  mismatched site permissions, large manual adjustments and unusual reward reversals for
  **human review**. Rule-based flags only — never auto-accuse or permanently deny rewards
  on an opaque risk score.
- Capture scale/device identifier and calibration/maintenance metadata when a weighing
  device is used; label manual measurements as manual.
- Optional photos show materials or loads — not faces or identity documents. Strip
  unnecessary EXIF metadata from uploads.

## 7. Status model

Controlled transition table, enforced in code. Users cannot skip required checks or
change a final state without an authorised adjustment workflow.

| Status | Meaning | Permitted next steps |
|---|---|---|
| `draft` | Being entered; not part of official totals. | Submit or discard draft. |
| `submitted` | Sent for review; validation passed. | Approve, partially accept, reject, request correction. |
| `pending_verification` | Awaiting a second party, evidence or reconciliation. | Verify, request evidence, or reject. |
| `accepted` | A defined quantity accepted at the current checkpoint. | Transfer, reconcile, or add a controlled adjustment. |
| `partially_accepted` | Only part of the submitted quantity passed checks. | Record accepted and rejected quantities separately. |
| `rejected` | Not accepted at the current checkpoint; reason required. | Appeal/review or close, per policy. |
| `transferred` | A transfer was dispatched to a named destination. | Await receiving confirmation or record an exception. |
| `downstream_confirmed` | Receiving facility confirmed quantity and material outcome. | Close batch or create a further downstream transfer. |
| `cancelled_reversed` | Invalidated through a controlled action. | Terminal — original record and reversal reason retained in history. |

**Transition matrix (event lifecycle):**

```
draft ──▶ submitted ──▶ pending_verification ──▶ accepted ──▶ transferred ──▶ downstream_confirmed
  │           │                │                    │             │
  │           ▼                ▼                    ▼             ▼
  └──▶ (discard)         rejected            partially_accepted   exception →
                              │                    │
                              ▼                    ▼
                     (closed, reason)        accepted + rejected
                                                   recorded

Any non-terminal state ──(authorised adjustment)──▶ cancelled_reversed  [original retained]
```

Enforcement rules:

- Transitions validated server-side against this table; illegal transitions return a
  typed error, not a silent no-op.
- `accepted`, `rejected`, `downstream_confirmed`, `cancelled_reversed` are **final** for
  normal editing — changes only via the controlled correction/adjustment workflow.
- Every transition writes an audit event with actor, timestamp, from-status, to-status,
  and reason where required.

## 8. Assumptions

| # | Assumption | If wrong |
|---|---|---|
| A1 | Pilot operates at small scale (single-digit sites, low thousands of events/month) for the first 6–12 months. | Revisit performance targets and reporting layer before scale-up. |
| A2 | Phase 1 MVP is browser-only; no native app. | Native work is a separate estimate and approval (brief §2.3). |
| A3 | Rewards, participant accounts and reward ledger are Phase 2 — Phase 1 stores only extensible references. | Reward rules affect the data model only via forward-compatible references; no wallet in Phase 1. |
| A4 | Weighing is manual in Phase 1 (measurement source field), with device/RVM adapters in Phase 3. | Device adapters plug in behind the adapter layer without core-model changes. |
| A5 | Institutions use invited local accounts in Phase 1 (no SSO unless a pilot partner requires it). | SSO is an integration-roadmap item (brief §11). |
| A6 | Notifications limited to essential system/security messages in Phase 1. | Messaging providers added with consent management when required. |
| A7 | CRSA obtains its own cloud account, domain, repository and secrets manager before any production deployment (brief §8.2). | Deployment blocked — this is a launch gate, not a nice-to-have. |
| A8 | South African legal/privacy advice is obtained by CRSA for role allocation, notices, PAIA, operator agreements and reward terms (brief §10). | This project provides technical capability only; software alone does not make the organisation compliant. |
| A9 | Reporting in Phase 1 runs on governed SQL views over the operational database; no warehouse until volume justifies it. | Warehouse/BI is a Phase 3+ item with lineage documentation. |
| A10 | English-only UI for Phase 1; Africa/Johannesburg timezone; kilograms default mass unit; ZAR if prices/rewards exist. | Localisation is additive. |

## 9. Dependencies

| Dependency | Owner | Needed by |
|---|---|---|
| CRSA cloud account, domain, email service, DNS | CRSA / SMKSXCVI | Pre-production deployment |
| Source repository under CRSA-controlled organisation (founder owner-level + backup admin) | CRSA / developer | Project start |
| Secrets manager for production secrets | CRSA / developer | Pre-production |
| Pilot institution(s), site list, material list, responsible operators | CRSA | Phase 0 validation / Phase 1 pilot |
| KPI definitions approved by CRSA | CRSA + developer | Phase 0 exit |
| Legal/privacy review (POPIA role allocation, notices, PAIA, operator agreements, reward terms) | CRSA legal adviser | Before live personal information is collected |
| Threat model review + penetration test before launch | Developer + independent reviewer | Launch gate (brief §9.1) |
| Backup restore test in non-production | Developer | Launch gate (brief §13) |
| Impact factor sources and methodology approval | CRSA | Before any external environmental claim |
| Third-party service choices (object storage, error tracking, monitoring) approved and created under CRSA account | CRSA + developer | Phase 1 build |

## 10. Risks (summary — full register in `11-risk-register.md`)

1. **Cross-tenant data leakage** — highest-impact failure; mitigated by server-side
   scope checks + automated cross-tenant tests as a launch gate.
2. **Loss of supplier independence** — mitigated by CRSA-controlled repository/cloud from
   day one and documented exit/handover plan.
3. **Unsubstantiated impact claims** — mitigated by versioned impact factors, measured-vs-
   estimated labelling, and methodology notes on every external report.
4. **POPIA non-compliance** — mitigated by minimisation, separate account/transaction
   boundaries, consent records, DSR workflow, and legal review before live data.
5. **Silent data overwrites destroying auditability** — mitigated by append-only audit
   events and correction/reversal records as a schema-level design rule.
6. **Scope creep (native apps, wallets, AI, RVMs)** — mitigated by explicit out-of-scope
   list and change-control rule.
7. **Pilot usability failure on mobile browsers** — mitigated by short forms, large touch
   targets, draft persistence, and pilot usability testing.

## 11. Explicit exclusions from Phase 0

- Production application code, cloud provisioning, CI/CD pipelines.
- Legal opinions or compliance guarantees (legal sections are issues for implementation
  and review).
- Reward economics, payment/stored-value mechanics (require specialist review first).
- Any processing of live personal information — Phase 0 uses synthetic data only.

## 12. Success outcomes (from the brief, §1.1)

- Every material transaction has a unique identifier, status, timestamp, accountable
  actor and traceable correction history.
- CRSA can report material collected, accepted, transferred and confirmed downstream
  without treating those quantities as interchangeable.
- Each institution or partner sees only its authorised data, scoped by organisation,
  site, programme and contract.
- Partner reports export in usable formats; calculation methods can be explained and
  reproduced.
- CRSA controls its production cloud account, source repository, database, domain,
  credentials, build pipeline and backups.
- Personal data is collected only where necessary, used for a documented purpose, and
  protected through technical and organisational controls.
