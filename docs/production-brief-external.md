# Campus Rewards SA — Production Brief

**For external sharing.** Prepared November/December 2026 for SMKSXCVI (Pty) Ltd.
**Product:** Campus Rewards SA (CRSA) · **Pilot target:** University of Pretoria (synthetic data; no real UP information has been loaded)
**Initial material streams:** PET bottles · HDPE #2 · metal packaging
**Status:** A working, tested MVP — **not yet production-live.** Real-data launch is gated on security, legal, infrastructure and founder approvals (see §11). **No paid infrastructure has been activated. No legal document is claimed as approved.**

*Confidentiality: share in confidence; nothing here constitutes legal, financial or investment advice.*

---

## 1. Executive summary

**Campus Rewards SA makes recycling rewarding and impact measurable.**

CRSA is a multi-tenant campus circular-economy platform connecting **students, universities,
collection staff, recovery partners, Producer Responsibility Organisations (PROs) and brands**
into one verified data + rewards + impact system. It answers the question currently going
unanswered on campus: *what was put in, what was verified, what was collected, what was
recovered, and what is the honest evidence behind every number.*

**The full journey, tracked end to end:**  
**Recycle → Verify → Reward → Recover → Measure.**

Rather than trusting a headline "kg recycled," CRSA records **nine separate stages** —
deposited, verified, collected, sorted, consolidated, dispatched, received, accepted,
confirmed-recycled/recovered — each with its own weight, evidence and reconciliation. The
worked example CRSA verifies in testing: *100 kg deposited → 96 kg verified → 4 kg rejected
→ 94 kg dispatched → 92 kg received → 90 kg accepted → 2 kg variance, explained.*
**Recycling is only claimed from actual downstream evidence.**

---

## 2. The problem

- Universities have recycling bins, but **participation is inconsistent and hard to incentivise.**
- Universities **cannot accurately measure participation or material recovery.**
- Institutions face growing pressure to report **verified** ESG / extended-producer
  responsibility (EPR) outcomes rather than estimates.
- Material verification, weights, contamination and rejections happen on paper or in spreadsheets.
- Material flows **across collection points, operators and recovery partners** without a shared,
  trustworthy record.
- Multiple sponsors and PROs want **real, reproducible programme results**, not anecdotes.
- Reports commonly **confuse** deposited, collected, dispatched, received, accepted and
  recycled — and fill gaps with zero.

CRSA removes that confusion with a shared, auditable, per-stage system.

## 3. Who it serves

| Stakeholder | What they get |
|---|---|
| **Students / participants** | Participate easily; see verified contribution; earn rewards; track own history; understand impact. |
| **Universities / campuses** | Verified material volumes, participation, contamination, rejection, collection-point and campus performance, targets, evidence, monthly/quarterly/annual reporting, CSV export. |
| **Collection & operations staff** | Capture deposits, weigh (gross/tare/net), verify/accept/partial/reject, reason codes, evidence, batching, dispatch, exceptions, reconciliation, mobile-friendly workflows. |
| **Recovery partners** | Confirm receipt, accepted/rejected, quality/grade, proof, discrepancies, recovery outcome. |
| **PROs** | Programme funding, budgets, allocations, expenditure, targets, material and geography breakdowns, verified outcomes, restricted vs unrestricted funds. |
| **Brands / sponsors** | Sponsored campaigns/rewards, campus participation, aggregated expenditure, restricted-vs-income clarity, results for funded programmes. |
| **SMKSXCVI / CRSA master admin** | All tenants, sites, catalogue, users/roles, transactions, evidence, rewards, commercial records, audit, configuration, compliance. |

## 4. Core product value

- **Truthful measurement.** Stage-labelled quantities; never confuse one checkpoint with another.
- **Unknown ≠ zero.** Missing downstream data renders `unknown`, not `0`.
- **Discrepancies are findings, not embarrassments.** Every variance gets reason, evidence and
  authorised adjustment; originals are preserved.
- **Verified chain of custody.** Unique ids per transaction and batch; links from deposit
  through dispatch to partner receipt and recovery confirmation.
- **RVM-independent.** No reverse-vending-machine supplier owns CRSA's data; manual + CSV
  intake first; any device becomes an importer, never the master record. Change suppliers
  without losing history.
- **Supplier independence + data ownership.** SMKSXCVI owns source, database, hosting,
  backups, secrets; data exports in standard formats; documented APIs; replaceable
  developer/supplier; no proprietary lock-in.
- **Privacy by design (POPIA-aware).** Minimal data; no SA ID/DOB; pseudonymous ids; private
  evidence; append-only audit; retention; data-subject rights; aggregate reporting;
  small-cohort suppression.
- **Rewards that incentivise without creating liability traps.** Points unlock practical,
  experiential, partner-funded rewards; **points have no fixed rand value; no cash-out; no
  P2P; no unfulfillable promises.**
- **Commercial infrastructure.** University subscriptions, PRO programmes, brand sponsorships
  and recovery arrangements *(core commercial records planned; not all built)*; clear
  separation of income, restricted funding, committed, allocated, spent, remaining.

## 5. What is built today (tested MVP, synthetic data)

Built and verified on a local test database; **35 automated tests + clean builds green.** No
real personal information; nothing in production; all synthetic. **Pilot organisation shown:
University of Pretoria (synthetic).**

- Secure **multi-tenant** backend; org/site/campus + programme management; user accounts;
  **server-side default-deny role-based access** with org/site scoping + cross-tenant tests;
  roles (platform admin, org admin, collector, verifier, transfers officer, finance
  reporter).
- **Authentication:** Argon2id; unique accounts; no shared logins; **MFA (TOTP) + one-time
  recovery codes**; lockout; no account enumeration; rate limiting; secure session
  (short-lived access + rotating refresh + revocation); invitation/reset paths (partial).
- **Material catalogue (versioned):** PET, HDPE #2, metal (+ others); controlled forms,
  contamination, units; catalogue versioning.
- **Collection capture:** material, quantity + unit, gross/tare/net, time, source, evidence
  (private + checksum + expiring links + scan hook), measurement source, idempotency,
  corrections, reversals; drafts; CSV import; manual verification.
- **Verification:** accept / partial-accept / reject; reason codes; accepted + rejected
  reconciliation; append-only history; separation of duties; suspicion flags for human
  review.
- **Transfers + receipts + recovery:** dispatch lines; proof; received vs accepted vs
  rejected; discrepancy reasons; per-stage variance; exception workflow; recovery outcome +
  proof. 
- **Reconciliation.** All stage-to-stage checks; no silent overwrites; unknown-not-zero.
- **Reporting M1–M7** (approved definitions), reproducible, versioned, stage-labelled,
  period/filter scoped, CSV export; methodology headers; **no PII**; suppression.
- **Rewards:** append-only points ledger; server-side awarding from verified events;
  versioned rules; catalogue with stock/type/sponsor; redemption; adjustments with reason;
  expiry framework.
- **Audit log** (append-only) for mutations, verification, transfers, exports, admin, access.
- **Privacy/DSR:** request intake + types + verification + due dates + outcomes; consent
  records + withdrawal; retention rules + scheduled purge; breach/incident plan; subprocessor
  register.
- **Public + role web pages:** landing site, privacy/terms/contact, login, dashboards,
  collections, verification, transfers, reports, account, admin (partial); honest
  feature-status labelling.
- **Operations:** CI (tests + builds + secret scan); Docker + local dev; Terraform + GCP
  deployment proposal; backup/restore + RPO/RTO process; security checklist; documentation
  (architecture, security, data model, KPIs, backlog, legal drafts, risks, cost).

## 6. Approved metrics (M1–M7) + honesty

| Metric | In plain English |
|---|---|
| M1 Submitted (kg) | all non-draft/cancelled material submitted, separately from accepted |
| M2 Accepted (kg) | accepted at a *stated checkpoint* — collection site *or* downstream, never merged |
| M3 Downstream-confirmed recovery (kg) | only confirmed recovery; pending/unknown shown separately |
| M4 Rejected / contaminated (kg) | rejected + contamination + reasons; nothing silently removed |
| M5 Reconciliation variance | declared − received; total + open/resolved exceptions |
| M6 Chain-of-custody completeness | share complete; **numerator/denominator shown**; denominator stated |
| M7 Material mix | kg + share by material / family / site / date / checkpoint |

- Stage views for collected/dispatched/received/sorted; participation + rewards + commercial
  metrics as records permit. **No carbon/environmental claims** without an approved
  methodology. **Carbon "CO2e avoided," water, landfill savings etc. are NOT published.**
- **M11 (derived environmental impact)** is *framework only*; **never published** without
  approved methodology + qualified approval. 

## 7. Platform features in detail

**Data architecture.** Relational PostgreSQL; shared schema; **mandatory `org_id`** tenant
scope; UUIDs; `numeric` (not floats); units on every quantity; UTC stored; SA time displayed;
append-only history + corrections + reversals; optimistic concurrency; versioned catalogue;
**idempotency keys**; field-level before/after audit; no duplicate transactions; **three
ledgers kept separate.** Single system of record — no Firebase/Firestore as core.

**Security.** TLS; encrypted at rest + in transit; secure cookies; CSRF + headers; strict
validation; injection-safe; no committed secrets; environment-based configuration; Secret
Manager in production; private object storage; expiring links; malware-scan hook; checksum;
least-privilege service accounts; MFA for privileged; session expiry/revocation; audit;
backups; restore; incident response; dependency + secret scanning; penetration test *(pending
external review).*

**Privacy.** Data minimisation; no SA ID/DOB; pseudonymous ids; no continuous location;
separate synthetic-only non-production; no production data in dev/staging; retention;
DSR; consent; notice versioning; breach process; subprocessor + cross-border tracking; no
sale of personal information; no public personal histories. 

**Deployment (proposed).** Google Cloud, Johannesburg region, separate
development/staging/production; Cloud Run + Cloud SQL + Cloud Storage + Secret Manager;
Cloud Logging/Monitoring + uptime + budget alerts; private backups; forward-only migrations;
rollback; tested restore; modular monolith. 

## 8. What is not in scope (MVP)

No native apps · no cash wallets / stored value / cash-out · no P2P points · no fixed rand
value for points · no public material marketplace · no AI chatbots · no predictive analytics
· no automated carbon claims · no full SAWPRS · no complex warehouse · no fleet management
· no RVM machine *control* · no separate app per stakeholder. 

**Planned later:** full PRO + brand + recovery portals; configurable report builder + PDF;
advanced inventory; offline sync; RVM/device APIs; commercial-ledger UI; M8–M10 metrics
(once approved); M11 *only* with approved methodology + qualified approval. *Nothing planned
is presented as live.*

## 9. Pilot

**Target:** University of Pretoria. **Materials:** PET bottles, HDPE #2, metal packaging.  
**Synthetic rehearsal today;** real pilot data only after launch gates. **Campus sites:** UP
Hatfield + Hillcrest (synthetic); recovery partner (synthetic).

**Pilot flow:** onboard UP + sites + staff + recovery + partners → configure catalogue +
rewards → synthetic rehearsal → verify reconciliation + reports + DSR + incident → launch
gates → **controlled real-data pilot at one campus** → measure M1–M7 honestly → review →
expand. **Success is verified material + honest reporting + engagement + renewals/PRO value,
not invented carbon.**

## 10. Commercial model (framing; nothing billed)

Possible revenue streams (to confirm with accounting + contracts): university
subscriptions / onboarding / per-campus + premium reporting; PRO programme implementation +
reporting + verified-data services; brand sponsorships + sponsored rewards + campaigns;
recovery/operations coordination; collection/recovery services; aggregated (POPIA-safe)
insights. **Committed / allocated / spent / remaining are distinct; restricted programme
funding is not unrestricted income; points are not money; no personal information sold.**

## 11. Launch gates — what must be true before real data

1. **Security acceptance checklist signed** + **independent penetration test** + findings
   cleared + controls verified.
2. **Qualified South African legal/privacy adviser approves** the working drafts; **POPIA**
   role (responsible party vs operator), lawful basis, notice, retention, DSR, breach, DPAs,
   cross-border (§72), PAIA as applicable; **Information Officer** appointed; registration.
3. **Production infrastructure, separately approved & funded:** GCP project + billing +
   budget; production DB + private bucket; secrets; domain + TLS + **production email**;
   monitoring/alerting + uptime; **backups + tested restore**; incident runbook; budget
   alerts. 
4. **Secrets** provisioned; **no hardcoded credentials**; rotation. 
5. **Real-data agreements:** institution agreement + recovery + PRO + sponsor + subprocessor;
   signed data-processing terms. 
6. **Verification:** full test suite + cross-tenant + reproducibility + golden scenario green
   in CI; **branch protection**; controlled rollout; rollback. 
7. **Accuracy:** feature-status honest; no synthetic-as-real; no deferred feature as live;
   no M11; no unapproved legal claim; **no paid anything unapproved.** 

## 12. Risks, mitigations, lessons from building it

**Risks mitigated during development** (real failures encountered, then corrected):
- Firebase/Firestore + Flutter + Next.js scaffolds found but **not built on**; Firebase
  prototype verified as *not* the system of record; **accidental repo artifacts + committed
  dev secrets removed**; nothing lost.
- **No hardcoded credentials**; repo-level guards + local-only synthetic seed + required
  production secrets + secret scanning. 
- **Data-quality discipline** baked in from the start (stage honesty, idempotency, append-
  only, corrections, reconciliation) rather than added late. 
- **Cross-tenant isolation** tested. **Auth hardening** (MFA + lockout + revocation + no
  enumeration). 
- **Misclassification avoided:** no confusion between deposited/collected/recycled; no
  merged ledgers; no synthetic-as-real; no unfulfillable rewards; no legal drafts called
  approved. 

**Residual risks:** production hardening proof needs external verification; legal drafts
need adviser; commercial detail needs accountant + contracts; estimates are ranges; a
concurrent contributor was observed in the working tree (merge discipline in place);
physical weighing accuracy depends on scales/protocol; contamination quality depends on staff;
university adoption.

## 13. Ownership, cost, timeline (indicative; nothing committed)

- **Ownership:** SMKSXCVI; founder + backup admin; repository + cloud + data + backups +
  domain + email + billing under CRSA control; source + docs + migration + exit handover.
- **Cost (indicative, USD, pilot scale):** development funded; production hosting
  **≈$13–19/month**; first-year hosting **≈$160–250**; pen test one-off; adviser; optional
  startup credits; domain + production email (small); **no paid anything active.** 
- **Timeline:** MVP core in place; **remaining MVP + hardening** ~2–4 weeks *(internal
  work)*; **production launch + real-data pilot** gated on legal + security + infra +
  approvals; re-estimate with founder on scope. 
- **Decisions needed:** confirm scope; approve legal adviser; approve production billing +
  hosting option + budget; appoint Information Officer + backup admin; confirm commercial
  terms; approve reward economics; confirm no concurrent editing; authorise merge. 

---

**One line:** CRSA has grown from documents to a tested, honest, multi-tenant MVP that
*tracks every kilogram's real journey*, rewards verified recycling without misleading
anyone, and can prove what happened — with production launch waiting only on **legal sign-off,
security verification, infrastructure funding and your approval.**
