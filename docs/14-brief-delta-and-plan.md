# 14 — New Brief Delta, Updated Plan and Founder Decisions

**Purpose:** The November 2026 *Product Development, Software Architecture & Commercial
Implementation Brief* (the "new brief") supersedes/extends the Phase 0 brief in several
material ways. This document records **what changed**, which existing documents must be
updated, the **revised implementation plan**, and the **decisions only the founder can make**.
**Companion:** [`13-technical-audit.md`](13-technical-audit.md) (audit §3 deliverable).

---

## 1. What the new brief changes (delta vs the approved Phase 0 set)

### 1.1 In scope for Phase 1 that Phase 0 excluded or deferred

| # | New requirement (new brief) | Phase 0 position | Impact |
|---|---|---|---|
| D-1 | **Student portal**: register, associate to university/campus, transaction history, points balance/history, browse + **redeem rewards**, disputes (§5.1, §15) | Students not issued MVP accounts; **full reward redemption excluded from MVP** | **Major:** add student-facing portal epic + rewards redemption to MVP |
| D-2 | **Three ledgers**: physical material / student rewards / financial-funding, connected but never merged (§7.1) | ERD had material + audit; rewards and commercial were out of MVP | **Major:** new `rewards` and `commercial` modules; ledger separation is an architectural rule |
| D-3 | **Commercial records in Phase 1**: university as customer, contracts/subscriptions, invoices/status, renewals; PRO programme + sponsorship **data structures** (§15) | Org/partner management only; commercial deferred | **Major:** new `commercial` module (contracts, subscriptions, invoices, funding commitments, budgets) |
| D-4 | **Stage-wise traceability**: deposit → verification → collection → sorting/grading → batch → dispatch → partner receipt → acceptance/rejection → recovery confirmation, with per-stage discrepancy capture (§2.2, §8) | Transfers + downstream receipts + reconciliation (2-stage) | **Extend:** richer chain-of-custody model; existing ERD grows (sorting/grading, rejection, dispatch, recovery confirmation) |
| D-5 | **Measurement source distinction**: device vs operator vs estimated vs reconciled weights + unique external refs for device imports (§9) | Weight fields existed without source attribution | **Extend:** `weight_record.source`, `external_reference` uniqueness |
| D-6 | **Public website** with prescribed IA, tagline and brand palette (§6) | Not in Phase 0 (prototype only) | **New epic:** public marketing site + design-system palette update |
| D-7 | **Named pilot: University of Pretoria**; material streams PET, HDPE #2, metal (brief header) | Generic pilot institutions | Update docs; legal drafts referenced Wits/UJ/SMU examples → UP |
| D-8 | **EPR/reporting readiness**: configurable report builder, stage-labelled metrics, evidence + methodology notes (§11–§12) | Governed views + CSV exports (M1–M7) | **Extend:** report templates/periods/filters; keep M1–M7 as the metric core; **no carbon claims** (both briefs agree) |
| D-9 | **Offline capture + sync with duplicate detection** (§9) | Not specified | Add to backlog (operations portal) |
| D-10 | **Sponsor/PRO attribution without double-counting physical material** (§8) | Not covered | Reporting rule: physical kg reported once; attribution is a labelled allocation |
| D-11 | **Waste4Change benchmark** for product thinking (§1) | Not referenced | Guidance only; no branding/content copying |

### 1.2 Consistent with Phase 0 (no change)

Multi-tenancy + org/campus scoping · server-side RBAC/audit · POPIA posture and the 8 legal
drafts · append-only audit · idempotency · evidence storage with expiring links · CSV export ·
data ownership/independence (§2.1 ≈ ADR-10 R-02) · no native apps / wallets / P2P / AI /
marketplace / automated carbon in MVP (§16) · phased roadmap discipline · "don't present
planned features as live" · GCP hosting decision and approval gates (ADR-9) · embedded auth
+ MFA (ADR-3).

### 1.3 Confirmed / refined decisions

- **Stack:** new brief §4 says *audit first, then recommend a stack* — audit done
  ([§13](13-technical-audit.md) §12.1): **recommendation is to keep ADR-2** (NestJS + React +
  PostgreSQL + Drizzle, modular monolith). No existing code justifies a different choice, and
  Firebase-as-frontend-backend conflicts with §2.1 and §7.1.
- **Rewards:** points must **not** have a fixed rand value; no cash/P2P in MVP (§10) — matches
  earlier scope decisions, but redemption itself is now built.
- **Design direction:** new palette — navy `#18365D`, cobalt `#2459C4`, green `#23966B`,
  light grey `#F0F3F7`, white; restrained enterprise SaaS (§6). This is now applied in
  `apps/web` through `styles/tokens.css`; text green is darkened to `#1B7A56` so normal
  text clears WCAG AA on white, while `#23966B` remains the fill colour.

## 2. Document update plan (docs maintained alongside code)

| Document | Change needed | Priority | Status |
|---|---|---|---|
| `README.md` | Note new brief as governing document; add doc 13/14 | High | ✅ done |
| `docs/01-discovery-brief.md` | Append "superseded in part by Nov 2026 brief; deltas in 14" note | High | ✅ done |
| `docs/03-erd.md` + `04-data-dictionary.md` | Add: rewards ledger, commercial module, chain-of-custody stages, weight sources, external refs, UP pilot as first org | **Priority 2 (blocking)** | ✅ done (ERD §2a/§2b + 16 entities; dict §16–§18) |
| `docs/09-kpi-definitions.md` | Refresh to final M1–M7 wording (Phase 0 task, still open) + note new stage metrics from §11 as future M-candidates | High | ✅ done (M1–M7 marked approved; stage-metric map added) |
| `docs/10-mvp-backlog.md` | Add epics: student portal, rewards (ledger/catalogue/redemption), commercial records, public website, chain-of-custody extensions, report builder | High | ✅ done (E13–E17 + §17 crosswalk) |
| `docs/08-privacy-popia-review.md` + `docs/legal/*` | Replace Wits/UJ/SMU examples with UP; add sponsor/PRO visibility rules (§5.5) | Medium | ✅ done |
| `docs/12-mvp-estimate.md` | Re-estimate with new Phase 1 scope (rewards + commercial + website + student portal) | Medium — founder visibility | ⏳ ranges restatement pending F-1 acknowledgement (note added) |
| `docs/02-architecture.md` | Note new brief as source; module list grows (`rewards`, `commercial`) | Medium | ✅ done |
| `prototype/` | Palette pass to brand colors; add screens for student portal, rewards, commercial admin, chain-of-custody view | Medium | ✅ brand tokens ported into `apps/web`; remaining prototype screens are superseded by the live portal |
| `docs/07-threat-model.md` | Add fraud vectors: points forgery, sponsor data exposure, attribution misuse | Medium | ✅ done (§7, N-1…N-9) |

## 3. Revised implementation plan (priorities preserved, scope extended)

Prioritisation rule unchanged: **data integrity & tenant isolation → privacy/security →
collection/verification/transfer → reproducible reporting → usability → rewards/polish →
automation.**

| Priority | Work | Notes |
|---|---|---|
| **0 (now)** | Audit ✅, decision docs ✅, security/legal docs ✅, `.env.example` ✅, this delta ✅ | Complete with this commit |
| **1** | Docs updates per §2 above (ERD/dictionary/backlog/KPI refresh) | ✅ **done** (prototype palette applied in `apps/web`; estimate restatement pending) — unblocks coding |
| **2** | **Data architecture:** migrations for orgs/sites/users/materials + **three-ledger schema** (material, rewards, commercial skeleton), idempotency, append-only audit, RLS | Greenfield — no migration burden (audit §7) |
| **3** | **Auth & permissions:** ADR-3 (Argon2id, TOTP MFA, default-deny RBAC, org/site scoping, cross-tenant tests) | |
| **4** | **Core workflows:** manual intake + weighing with source attribution → verification → collection → sorting/batch → dispatch → **recovery receipt/acceptance** → reconciliation with per-stage discrepancies (§2.2 example as golden test: 100→96→94→92→90) | |
| **5** | **Rewards:** points ledger (server-side awarding, duplicate prevention), rules engine, catalogue, redemption, adjustment audit | New vs Phase 0 |
| **6** | **Commercial records:** university customer, contracts/subscriptions/invoices, PRO programme + funding commitments, sponsorship/budget structures (data model + admin CRUD; full portals later) | New vs Phase 0 |
| **7** | **Reporting M1–M7** with synthetic golden tests + stage-labelled metrics + CSV; suppression; attribution labels | M8–M10 deferred; M11 framework only, unpublished |
| **8** | **Student portal + role dashboards** (university, operations, master admin) per `prototype/` + palette pass | ✅ six staff dashboards and the role-aware shell are live; student portal deferred until participant auth exists |
| **9** | **Security & privacy hardening:** baseline checklist, DSR/retention tooling, evidence handling | Launch gate |
| **10** | **Public website** (§6 IA, truthful feature-status labelling) | ✅ rebuilt in `apps/web` with a real staff sign-in path; Lovable site can redirect or retire |
| **11** | **GCP deployment prep:** IaC + pipeline only — **no paid resources, no billing** | Founder-gated |

**Phase 2+ (not now):** PRO/brand/recovery portals, report builder UI, offline sync,
RVM/device APIs, marketplace, advanced analytics (per new brief §15–§16).

## 4. Decisions required from the founder (business implications)

| # | Decision | Why it's yours | Default if no answer |
|---|---|---|---|
| F-1 | **Acknowledge the scope deltas D-1…D-6** (student portal, rewards redemption, three ledgers, commercial records, public website, UP pilot) as Phase 1 | Expands cost/estimate (§12 doc re-estimate) | Work proceeds on the new brief as written (it is the governing instruction) |
| F-2 | **Repository:** use transferred GitHub `campus-rewards-sa` as the single origin for this working repo? | Ownership/handover (R-02); must not create duplicates | ✅ **Done:** history unified + pushed to `smksxcvi/campus-rewards-sa` `main` (`dbc1a29`); branch protection = founder console step ([`handover-and-repository.md`](handover-and-repository.md)) |
| F-3 | **Remove accidental `C:\.git`** at drive root? | It's outside project scope; removal needs your stated reason | ✅ **Approved & done** (verified empty first) |
| F-4 | **Firebase project `campus-rewards-sa`:** keep as labelled sandbox or decommission? | It's your Google account asset | ✅ **Decided:** keep as labelled prototype sandbox (synthetic data only) |
| F-5 | **Firebase console check:** security rules state, auth users, billing tier | Only you can log in | Audit finding S-1 stays open (flagged high) |
| F-6 | **GCP billing / hosting option A or B** (≈US$13–19/mo prod) | Paid resources need explicit approval (ADR-9) | No billing touched; dev continues free-tier/local |
| F-7 | **External website?** Is CRSA hosted anywhere today (Wix/etc.)? URL + monthly cost | Cost register completeness | Assumed none; audit §10 marked unknown |
| F-8 | **Engage a qualified legal/privacy adviser** (launch gate for real data) | You confirmed none engaged yet | Legal drafts remain `pending-qualified-review` |
| F-9 | **Points rules** (README table: PET 10, Alu 20 …) — approve as starting configuration, or set your own? | Reward economics = business decision | Used only as *synthetic seed defaults*, clearly labelled, never as approved policy |

## 5. Acceptance-criteria crosswalk (new brief §17 → where it gets tested)

| §17 test group | Covered by |
|---|---|
| Student and rewards testing | Priority 5 + 8 (points rules, duplicate prevention, redemptions, disputes) |
| Material traceability testing | Priority 4 (100→96→94→92→90 golden test, corrections keep originals, stage-labelled reports) |
| Data ownership / technology independence | Priorities 2 + 11 (export CSV/JSON, documented APIs, manual intake without RVM, tested restore) + F-2 |
| Commercial functionality testing | Priority 6 (customer, subscription, programme budget, restricted vs income, scoped reports) |
| Security and reporting testing | Priorities 3 + 7 + 9 (cross-org tests, audit, suppression, exports, backup drills) |

These become test-suite groupings in the backlog acceptance criteria — each must be
**executed and evidenced** before pilot readiness is claimed (new brief §19: no feature is
"functional" until implemented and tested).

---

*Status: for founder review. Items F-1…F-9 are open decisions; coding priorities 1–2 begin
once F-1/F-2 are confirmed (or by default per the table above).*
