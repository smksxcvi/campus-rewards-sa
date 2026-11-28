# 11 — Risk Register

**Project:** CRSA · **Phase:** 0 · **Source:** Brief §14.1 (risk register), §1, §9, §10, §15
**Status:** Proposed — reviewed at Phase 0 exit; updated at each milestone.

**Scoring:** Likelihood (L) and Impact (I) each 1–5. Score = L × I.
**Response types:** A = avoid (remove the cause) · M = mitigate (reduce L or I) · T = transfer
(contract/insurance) · H = accept (with owner and review date).

| Score band | Action |
|---|---|
| 15–25 (critical) | Escalate to CRSA; mitigation must be in place before Phase 1 exit |
| 8–14 (high) | Named owner + mitigation in the backlog; reviewed monthly |
| 4–7 (medium) | Tracked; mitigation where cheap |
| 1–3 (low) | Monitor |

---

## R-01 — Cross-tenant data leakage · **CRITICAL** (L2 × I5 = 10 → treat as critical)
- **Description:** A user of one institution/partner reads another's data by changing a URL,
  record ID, API parameter, report filter or export request (brief §13).
- **Impact:** Confidentiality breach of partner data; POPIA exposure; loss of commercial trust;
  likely end of pilot.
- **Response: M** —
  - `org_id` on every tenant row; mandatory scope predicate in the repository layer (ADR/ERD §1).
  - Server-side authz on every request, export and record lookup; deny by default.
  - **Cross-tenant automated test suite** covering every entity × read/mutation/export — merge gate.
  - Receiver visibility only via `receiver_org_id`; commercial fields hidden cross-partner.
- **Owner:** Technical lead · **Review:** every PR; pen test pre-launch.

## R-02 — Loss of supplier independence (developer-owned accounts) · **CRITICAL** (L2 × I5 = 10)
- **Description:** Repository, cloud, database, domain, credentials or backups end up under a
  developer-owned account, so CRSA cannot continue if the relationship ends (§8.2, §2.1).
- **Impact:** Existential — CRSA cannot operate or appoint a replacement supplier.
- **Response: M/A** — repo under CRSA org from day one with founder owner + backup admin;
  cloud/billing/domain/secrets under CRSA before production; exit & handover plan in contract
  (§14.2); open-source/standard building blocks only; no proprietary formats.
- **Owner:** CRSA (founder) + technical lead · **Review:** Phase 0 exit and pre-production gate.

## R-03 — Unsubstantiated environmental / impact claims · **HIGH** (L3 × I4 = 12)
- **Description:** A quantity collected is presented as an emissions/recovery claim without a
  defensible methodology, or a universal CO₂e factor is applied to every route (§6.2).
- **Impact:** Reputational and legal exposure; partner contract breach; greenwashing findings.
- **Response: M** — measured vs calculated-estimate vs proxy labelling enforced in the
  reporting layer; impact-factor versioning with source/citation/scope/approver stored per
  calculation; methodology note with every external report; unknown ≠ zero; CRSA approval of
  methodology before any external claim; versioned restatement of historical results.
- **Owner:** CRSA methodology owner · **Review:** each report definition release.

## R-04 — POPIA non-compliance · **HIGH** (L3 × I4 = 12)
- **Description:** Excessive collection, missing notice/consent, no DSR workflow, unassessed
  cross-border transfers, or personal data flowing into analytics exports (§10).
- **Impact:** Regulatory action by the Information Regulator; notification duties; fines;
  partner withdrawal.
- **Response: M/T** — minimisation inventory (`08` §2) with "not collected by default" list;
  account/transaction boundary (D3); no PII in reporting views; consent + DSR workflows built;
  subprocessor inventory with §72 review before any non-SA provider; **CRSA obtains legal
  advice** (operator agreements, notice, PAIA, Information Officer) — flagged as CRSA action.
- **Owner:** CRSA legal/privacy adviser + technical lead · **Review:** before live personal data.

## R-05 — Silent data overwrites destroy auditability · **HIGH** (L2 × I4 = 8)
- **Description:** Verified weights, statuses or verification outcomes edited in place,
  losing history (§4.3, §2.1).
- **Impact:** Unauditable operations; disputes unresolvable; reporting cannot be defended.
- **Response: A/M** — append-only tables with **DB-level** UPDATE/DELETE denial; corrections
  as new rows with old/new values; status history; reversal rows; optimistic concurrency;
  tests asserting prior values survive corrections.
- **Owner:** Technical lead · **Review:** schema review each sprint.

## R-06 — Scope creep (native apps, wallets, AI, RVMs) · **HIGH** (L4 × I3 = 12)
- **Description:** Features from the explicit out-of-scope list enter the build without
  approval, inflating cost, privacy and security risk (§2.3 change-control rule).
- **Impact:** Budget/time overrun; new legal exposure (payments law, cross-border); delayed pilot.
- **Response: M** — out-of-scope list in the contract; change-request process; every proposed
  feature flagged for cost/privacy/security/supplier-dependency impact **before** addition;
  prioritisation rule (§15.1) applied to trade-offs.
- **Owner:** CRSA product owner · **Review:** each sprint planning.

## R-07 — Pilot usability failure (especially mobile browsers) · **MEDIUM** (L3 × I3 = 9)
- **Description:** Site operators cannot record events quickly; adoption fails and the pilot
  proves nothing (§7.1, §12).
- **Impact:** Weak validation data; delayed Phase 2 justification.
- **Response: M** — short stepwise forms, large touch targets, draft persistence on connection
  drop, sensible defaults, empty/error states; usability test with real operators before launch.
- **Owner:** Product designer · **Review:** pre-launch usability test.

## R-08 — Backup loss or unrestorable backups · **MEDIUM** (L2 × I4 = 8)
- **Description:** Ransomware, key loss or never-tested restores breach RPO 24h / RTO 2 BD
  (§12, §9.1).
- **Impact:** Data loss, operational stoppage, breach-notification questions.
- **Response: M** — automated encrypted backups in a separate failure domain; restricted
  restore permissions separate from app credentials; documented recovery steps; **quarterly
  restore test with recorded outcome** (launch gate).
- **Owner:** Technical lead · **Review:** quarterly.

## R-09 — Fraud / bad-faith submissions and adjustments · **MEDIUM** (L3 × I3 = 9)
- **Description:** Duplicate/inflated submissions, self-verification, large manual adjustments,
  unusual reward reversals (§4.3).
- **Impact:** Bad data corrupts reporting and rewards; partner disputes.
- **Response: M** — idempotency keys, plausible-weight checks, separation of duties, device/
  measurement provenance, rule-based flags routed to **human review only** (no opaque
  auto-decisions), all corrections carry reason + approver.
- **Owner:** CRSA operations · **Review:** monthly flag review.

## R-10 — Security incident (account compromise, malicious upload, injection) · **MEDIUM** (L3 × I4 = 12)
- **Description:** Credential theft, malware via evidence files, injection, secret leakage
  (§9 threat model T1/T5/A1–A8).
- **Impact:** Data breach → POPIA s.22 notification assessment; operational disruption.
- **Response: M** — controls in `07-threat-model.md`; CI secret/dependency scanning; MFA for
  privileged; file allowlist + scan + expiring links; rate limiting; incident response plan with
  named owners; independent pen test before launch; immediate reporting duty on suspicion (§9.2).
- **Owner:** Technical lead · **Review:** monthly vuln review; pen test pre-launch.

## R-11 — Reporting numbers cannot be reproduced / disputed · **MEDIUM** (L3 × I3 = 9)
- **Description:** Metrics lack definitions or drift; exports don't reconcile to the UI (§6, §13).
- **Impact:** Partner disputes; loss of confidence in the core product (analytics is the product).
- **Response: M** — versioned metric definitions, golden tests with hand-computed values,
  metric headers on every output, export-to-UI reconciliation test, definition changes versioned.
- **Owner:** Technical lead + CRSA metric owner · **Review:** each metric version change.

## R-12 — Hosting/provider decision delayed · **MEDIUM** (L3 × I2 = 6)
- **Description:** CRSA has not chosen a provider (ADR-9 deferred); production deployment
  cannot proceed without a CRSA-owned account (§8.2).
- **Impact:** Schedule slip at the pre-production gate.
- **Response: M** — options compared in ADR-9 with criteria; decision requested at Phase 0 exit;
  local development is unaffected by the decision.
- **Owner:** CRSA · **Review:** Phase 0 exit meeting.

## R-13 — Single-developer / key-person dependency · **MEDIUM** (L3 × I3 = 9)
- **Description:** Knowledge and access concentrated in one developer (brief anticipates backup
  administrators and documentation).
- **Impact:** Handover failure; slow recovery from unavailability.
- **Response: M** — CRSA-owned repo with backup admin; complete documentation deliverables
  (§14.1); recorded training/handover; no undocumented tribal knowledge.
- **Owner:** CRSA · **Review:** each milestone.

## R-14 — Retention over-collection of real data into non-production · **LOW** (L2 × I3 = 6)
- **Description:** Production data copied into dev/staging for convenience (§9.1 prohibits by
  default) or used in demos/tests/AI tools (§9.2).
- **Impact:** Unnecessary exposure; POPIA issues.
- **Response: A/M** — synthetic data strategy; automated guard (non-prod configs cannot reach
  prod DB); explicit risk+legal approval required for any exception.
- **Owner:** Technical lead · **Review:** each environment change.

## R-15 — Partner contract data-rights ambiguity · **MEDIUM** (L3 × I3 = 9)
- **Description:** Contracts fail to distinguish partner-supplied records, CRSA operational
  records, derived analytics and personal information (§8.3).
- **Impact:** Disputes over data use, export and portability; risk of unlawful sharing.
- **Response: T/M** — data-rights model table (`02` §8.3 reference) incorporated into partner
  contracts by CRSA legal; data-product approval checklist before new exports.
- **Owner:** CRSA legal · **Review:** before each partner contract signature.

---

## Summary

| ID | Risk | Score | Response | Owner | Gate |
|---|---|---|---|---|---|
| R-01 | Cross-tenant leakage | 10 | M | Tech lead | Pen test + cross-tenant suite |
| R-02 | Supplier independence lost | 10 | A/M | CRSA founder | Pre-production |
| R-03 | Unsubstantiated claims | 12 | M | CRSA methodology | Each external report |
| R-04 | POPIA non-compliance | 12 | M/T | CRSA legal | Before live personal data |
| R-05 | Silent overwrites | 8 | A/M | Tech lead | Schema review |
| R-06 | Scope creep | 12 | M | CRSA product | Sprint planning |
| R-07 | Usability failure | 9 | M | Designer | Pre-launch usability test |
| R-08 | Backup loss | 8 | M | Tech lead | Quarterly restore test |
| R-09 | Fraud | 9 | M | CRSA ops | Monthly review |
| R-10 | Security incident | 12 | M | Tech lead | Pen test + monthly vulns |
| R-11 | Reporting disputes | 9 | M | Tech lead | Each metric version |
| R-12 | Hosting decision delay | 6 | M | CRSA | Phase 0 exit |
| R-13 | Key-person dependency | 9 | M | CRSA | Each milestone |
| R-14 | Real data in non-prod | 6 | A/M | Tech lead | Environment change |
| R-15 | Data-rights ambiguity | 9 | T/M | CRSA legal | Partner contracts |

**Phase 0 exit requires:** R-01, R-02, R-04 mitigation plans acknowledged by CRSA; R-12 decided.
