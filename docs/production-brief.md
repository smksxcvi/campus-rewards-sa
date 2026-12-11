# CRSA Production Brief

**Campus Rewards SA** · SMKSXCVI (Pty) Ltd · University of Pretoria pilot · PET, HDPE #2, metal
**Basis:** what has actually been built in `C:\Users\Victor\CRSA`, what testing proves, what the
documentation promises, what failed during development, and what stands between here and a real
production launch. **Status:** buildable, tested MVP on branch `reconcile/safe`; nothing paid,
no production data, nothing legally approved. **35/35 tests + API & web builds green.**

Tagline: *Making recycling rewarding. Making impact measurable.*

---

## 1. What CRSA is

A **multi-tenant campus circular-economy platform** that lets a university (and recycling
partners) *measure, incentivise and report* on recycling — without taking its data hostage,
and without treating one recycling stage as proof of another.

Core journey: **Recycle → Verify → Reward → Recover → Measure.**

Full chain per material stream, each stage separately recorded and reconciled:
**deposited → verified → collected → sorted_and_accepted → consolidated → dispatched →
received_by_partner → accepted_by_partner → confirmed_recycled_or_recovered.**

One rule above all: **stage honesty.** Deposit ≠ verification ≠ collection ≠ dispatch ≠
receipt ≠ acceptance ≠ recycling. **Missing downstream data renders `unknown`, never `0`.**
Synthetic results are never presented as real UP/CRSA performance. Nothing deferred is
presented as live. No paid anything has been started.

---

## 2. Architecture as built

```
Public web (React/Vite)               ┌──────────────────────────────────────┐
 + portals (student/university/ops/   │  NestJS modular monolith API         │
   admin) + public site               │  ┌──────────┐ ┌─────────────┐         │
   ┌──────────────┐                   │  │identity  │ │organisations│         │
   │ apps/web     │───HTTPS/REST────▶ │  │auth/MFA  │ │sites        │         │
   └──────────────┘                   │  └──────────┘ └─────────────┘         │
                                      │  ┌──────────┐ ┌─────────────┐         │
                                      │  │collection│ │verification │         │
                                      │  │capture   │ │             │         │
                                      │  └──────────┘ └─────────────┘         │
                                      │  ┌──────────┐ ┌─────────────┐         │
                                      │  │transfers │ │recovery     │         │
                                      │  │receipts  │ │confirmation │         │
                                      │  └──────────┘ └─────────────┘         │
                                      │  ┌──────────┐ ┌─────────────┐         │
                                      │  │reporting │ │rewards      │         │
                                      │  │M1–M7     │ │ledger       │         │
                                      │  └──────────┘ └─────────────┘         │
                                      │  ┌──────────┐ ┌─────────────┐         │
                                      │  │audit     │ │privacy/DSR  │         │
                                      │  │append-   │ │retention    │         │
                                      │  │only      │ │             │         │
                                      │  └──────────┘ └─────────────┘         │
                                      │  ┌──────────┐ ┌─────────────┐         │
                                      │  │evidence  │ │enquiries +  │         │
                                      │  │signed    │ │admin        │         │
                                      │  │links     │ │             │         │
                                      │  └──────────┘ └─────────────┘         │
                                      └──────────────┬───────────────────────┘
                                                     │ Drizzle + SQL migrations
                                      ┌──────────────▼──────────────┐   ┌────────────────┐
                                      │ PostgreSQL 16                │   │ Private object │
                                      │ single system of record      │   │ storage +      │
                                      │ (dev local; prod Cloud SQL)  │   │ expiring links │
                                      └─────────────────────────────┘   └────────────────┘
```

**Stack:** TypeScript monorepo (pnpm + Turbo); NestJS API + React/Vite SPA + shared package;
**PostgreSQL + Drizzle ORM + SQL migrations**; **no microservices**; no Firebase as system of
record; no Keycloak; no vendor-locked data. Same language end-to-end.

**Shape:** `apps/api`, `apps/web`, `packages/shared`, `docs/`, `prototype/`, `infra/`.

---

## 3. The three ledgers (non-negotiable)

| Ledger | What it holds | What it never merges with |
|---|---|---|
| **A. Physical material** | deposits, verification, weights, batches, dispatch, receipts, recovery, discrepancies | points, money |
| **B. Student rewards** | append-only points ledger, earned/pending/redeemed/expired/reversed/adjusted, catalogue, redemptions | kg, money; points have **no rand value** |
| **C. Financial & funding** | contracts, subscriptions, invoices, payments, commitments, allocations, spend, sponsorship *(data model planned; core not yet built)* | kg, points |

**Connected by reference, never merged.** A redemption is not revenue; funding attribution
(60% PRO / 40% brand) never multiplies physical kg. Physical material is counted **once**.

---

## 4. Database (as built + planned)

**Built tables:** organisation, site, programme, user_account, org_scope_grant,
participant_profile, material, material_version, collection_event, event_quantity,
event_status_history, event_correction, evidence_attachment, audit_event,
transfer, transfer_line, receipt_confirmation, reconciliation_exception,
recovery_confirmation, reward_rule_version, reward_ledger_entry, reward_catalogue,
redemption, privacy_request, consent_record, retention_rule, mfa_recovery_code,
enquiry.

**Fields everywhere:** UUID PKs · `org_id` tenant boundary (+`site_id`, `programme_id`) ·
UTC `timestamptz` rendered Africa/Johannesburg · `numeric` never floats · **units on every
quantity** · `measurement_source` (device/operator/estimated/reconciled) · `external_reference`
for device dedup · `idempotency_key` · `record_version` · append-only corrections + reversals ·
versioned reference data (material, reward rule, report definitions) · no SA ID / DOB /
continuous location by default · no PII in logs/reports.

**Planned (not yet built):** material_batch, sorting_grading, inventory_movement, device,
weight_record; customer_account, contract, subscription, invoice→payment (partial),
funding_commitment, budget_allocation, expenditure, sponsorship, campaign;
retention schedules per category; PostgreSQL **Row-Level Security** (defence in depth).

**Insert-only tables** (`audit_event`, `event_status_history`, `event_correction`,
`reward_ledger_entry` + `recovery_confirmation`, `weight_record`, `expenditure`, `payment`
where applicable): DB revokes `UPDATE/DELETE` (migration `0007_append_only.sql`).

---

## 5. Chain-of-custody reconciliation

Per-stage records + per-stage weights + per-stage evidence. Saved variance (declared − received
/ collected − dispatched / etc.) with **reason + evidence + authorised adjustment**; originals
are **never overwritten**. 

**Golden scenario verified in tests (new brief §8):** 100 kg deposited → 96 verified
(4 rejected) → 94 dispatched → 92 received → **90 accepted**; reconciliation variance **2 kg**
recorded (declared 94 / received 92); **"recycled" only appears from a `recovery_confirmation`
record**; nothing is claimed recycled from deposit/collection; remaining 4 kg rejected
explained. **Duplicate-transaction prevention, reversals, corrections with history.**

---

## 6. Reporting (M1–M7, approved, reproducible)

| Metric | Definition (summary) | Honesty rules |
|---|---|---|
| **M1 Submitted material (kg)** | all non-draft, non-cancelled submitted quantity | checkpoint labelled |
| **M2 Accepted (kg)** | accepted at *stated checkpoint* — collection-site **or** downstream (two metrics, never merged) | checkpoint + basis shown |
| **M3 Downstream-confirmed recovery (kg)** | only from `recovery_confirmation` evidence | unknown-not-zero; pending counted separately |
| **M4 Rejected / contaminated (kg)** | rejected amounts + reason categories, site vs downstream separate | never silently removed |
| **M5 Transfer reconciliation variance** | declared − received (unit-normalised); open/investigating/resolved/written_off | pending receipt = pending not variance 0 |
| **M6 Chain-of-custody completeness** | share of dispatched quantity/batches with required fields; **numerator/denominator shown** | missing = incomplete; denominator stated |
| **M7 Material mix** | kg + share by material/family/site/date/checkpoint on versioned taxonomy | taxonomy versioned, history not rewritten |

- **M8** cost per kg — **deferred** until a reliable cost register. **M9** participation —
  deferred (ledger summaries only). **M10** reward liability/redemption — deferred
  (ledger summaries only). **M11** derived environmental impact — **framework only, never
  published without an approved methodology + qualified approval**. **No automated carbon
  claims.**
- Stage-labelled views (already collected/dispatched/received/sorted…); reports always carry
  report ID, generated time, period, filters, metric definition, methodology version, data
  freshness; **CSV export**; **small-cohort suppression** (<10 starting safeguard — not
  anonymity); no PII in aggregate reports; **aggregate-by-default** for university/sponsor;
  attribution labels without double counting. **Golden tests + export reconciliation** (partly).

---

## 7. Workflows

**Collection capture (E4):** draft→submit; material + quantity + unit + gross/tare/net +
measurement method + source + evidence; site; time; org; idempotency; plausible-weight warning;
override reason; mobile-friendly. **Manual intake first; CSV import; RVM/device = importer,
never master record.** 

**Verification (E5):** server-enforced transition table; verify / partial-accept / reject;
reason codes; accepted+rejected reconciliation with explicit exception; append-only history;
submitter ≠ verifier; append-only correction + reversal; optimistic concurrency; suspicion
flags to human review (no auto-denial).

**Transfers (E6 + E13):** source/receiver org + site; dispatch; declared lines; proof;
receiver inbox scoped; **receipt** (received vs accepted vs rejected vs discrepancy reason);
**recovery confirmation** (accepted/processed/recycled/rejected/unknown + proof); per-stage
variance; exception workflow; no cross-partner leakage; no double count.

**Rewards (E14):** server-side awarding from verified events; versioned rules; material-specific
+ campaign bonus; catalogue with stock + sponsor + type (practical/experiential/partner-funded);
redemption; adjustments with reason + separation of duties; **no cash-out, no P2P, no
fixed rand value**; no unfulfillable promises.

---

## 8. Security baseline

- Server-side **default-deny RBAC** + org/site scoping; principal derived from verified
  session, **never** client-supplied org/site; **cross-tenant test suite green**; guard
  coverage; no mass-assignment; strict validation; injection-safe; CSRF + secure cookies;
  rate limiting + size limits; lockout (5 → 15 min); no account enumeration.
- **Auth (ADR-3):** embedded; **Argon2id**; unique accounts; **TOTP MFA + one-time hashed
  recovery codes**; mandatory MFA for admins in production; secure invitations/reset;
  15-min access + rotating refresh; `httpOnly` `Secure` `SameSite=Strict`; **revocation**;
  idle + absolute expiry; session revocation on credential/role change.
- **Append-only audit** of mutations + auth + verification + transfers + exports + DSR +
  admin + access; no PII in logs; correlation IDs.
- **Evidence:** private; random keys; checksums; MIME+size; malware-scan hook; EXIF target;
  expiring HMAC links; no public; access audited. 
- **Secrets:** none committed; `.env.example` placeholders; production = **GCP Secret
  Manager**; no JSON keys; scoped service accounts; CI secret scan; rotation.
- **Infra:** separate environments; synthetic-only non-prod; encrypted in transit + at rest;
  private stores; least-privilege IAM; backups + tested restore; incident plan; dependency
  scan. **Production requires pen test + checklist sign-off.**

## 9. Privacy / POPIA

Minimal data; pseudonymous participants; no SA ID/DOB; no continuous location; separate
consent + notice version; DSR (access/correction/deletion/objection/withdrawal + verification
+ due dates + outcomes); retention rules + scheduled purge (append-only protected); incident
→ breach evaluation + notification draft; subprocessor + cross-border register; aggregate +
suppression; no sale; no public personal histories. **8 working drafts in `docs/legal/`,
none approved.** Launch requires qualified adviser, Information Officer registration, DPA,
published notice, retention confirmation. No real data until then.

---

## 10. Hosting, cost, operations (proposal only; no paid resources)

**Recommended:** GCP **Cloud Run + Cloud SQL + Cloud Storage + Secret Manager + Cloud
Logging/Monitoring**, `africa-south1`. Separate `crsa-dev/staging/prod`. Free-tier US for
non-prod synthetic only. **Approx US$13–19/month** pilot production; first year ≈
US$160–250 + pen test. **Option A single VM ≈ US$17–20.** Dev $0. **Founder approval gates
billing, hosting choice, startup credits.** No billing enabled. `infra/` Docker Compose +
Dockerfiles + Terraform skeleton. **RPO 24h / RTO 2 business days**; backups outside main
failure domain; tested restore; migrations forward-only; rollback/restore plan; monitoring
+ uptime + budget alerts; runbooks; subprocessor list; handover package; no unnecessary
infra. **No paid anything.**

---

## 11. Mistakes made during development + corrections (the "based on the mistakes" part)

These are real failures hit in this project, the diagnosis, and the correction — valuable
because they recur on any build.

### Process & repo
1. **Accidental `C:\.git` at drive root** (`worktree=C:/`, empty). *Risk:* `git add -A`
   swallowing the whole volume. *Fix:* verified empty, removed (founder-approved); audit
   records it. **Lesson:** never `git add -A` at a drive root; check `git rev-parse`.
2. **`git add -A` swept in other agents' uncommitted work + artifacts** repeatedly. *Risk:*
   committing incomplete work to `main`. *Fix:* snapshot to a side branch, not `git add -A`
   on shared `main`; `.data/`, `*.tsbuildinfo`, `.env*`, `dist/`, `node_modules/`
   ignored; **stop pushing `main` while concurrent editing is suspected.** **Concurrency is
   real.** Because of it I kept `main` untouched and worked on `reconcile/safe`.
3. **Not `git pull` before pushing** → rejected pushes; remote `main` had moved (PR #10).
   *Fix:* fetch, reconcile on a branch, merge, re-test. No force-push, no reset, no
   history loss. `master`→`main`. Repo stub on Desktop was not the real repo; transferred
   repo verified. Hardcoded passwords in history were dev-only fakes but *recommend rotation
   before real use*.
4. **Line-ending + PowerShell pitfalls:** CRLF/LF noise (harmless); heredoc `<<` invalid in
   PowerShell; `$` expansion; embedded quotes; regex `\` escaping; `Set-Content` newline.
   *Fix:* use file-write tools; `git add` + repo `.gitattributes`. Not product bugs but
   time sinks.
5. **Build artifacts committed:** `tsconfig.build.tsbuildinfo`, `.data/`. *Fix:* remove +
   gitignore.

### Scaffold & language
6. **Broken Flutter `widget_test.dart`** references `MyApp`; app renamed; nothing built.
   *Fix:* not used; archived. **Greenfield simpler.**
7. **Flutter/Firebase + Next.js scaffold on the *real* repo** discovered late. *Fix:*
   audited before assuming; preserved; recommended approved stack anyway.
8. **NestJS scaffold noise** (`AGENTS.md`, `CLAUDE.md`, `.agents/`, `.claude/`,
   `@nestjs/observe`, my own controller) cleaned. **Default test fails.**
9. **Relative imports** need `.js` in NestJS ESM; `.ts` in tsx. **Missing `integer`,
   `boolean`, `sql`, `db` imports**; `sql` is from `drizzle-orm`, not `pg-core`.
10. **`whereSql`** not a method → `.where(sql\`...\`)`; my regex inserted a stray `\` once.
11. **Drizzle types:** `numeric` needs string; `effectiveFrom` `date` not `Date`; `@nestjs`
    `numeric` returns string; `returning()` shape `[x] =`; `db.query.*` needs relations →
    used `db.select().from()`.
12. **OTP lib v13 API changed** (`authenticator` removed) → `generateSecret`, `generateURI`,
    `verify`; `verify` returns `{valid}`.
13. **TransactionStatus / stage vocabulary too shallow** originally; **tried to replace a
    method accidentally** (`confirmReceipt`); restored; merge conflicts in `git`.
14. **Type error** `Cannot read properties of undefined`; **`ParticipantProfile`** imported
    from wrong module; **`eventQuantity` vs `eventQuantities`**; `recoveredAmount` vs
    actual column names. **Check actual exports.**

### Auth & login (a whole saga; user hit "Email or password is incorrect")
15. **MFA blocking login.** I required MFA for privileged roles *even when none enrolled* →
    org_admin locked out. *Fix:* require MFA **only when `mfaEnabled`**; production enforces
    enrolment. 
16. **No CORS** on API. *Fix:* `app.enableCors`. 
17. **`500` empty body** confusion: server hadn't rebuilt; `EADDRINUSE` stale node processes;
    `Cannot find module dist/main.js` (build cleared while killing node); `NODE_ENV`
    inheritance in `Start-Process`; `PowerShell 5` `Start-Process -Environment` absent;
    `GIT_TERMINAL_PROMPT`. *Fix:* rebuild → kill node → restart; verify port; check logs;
    not a code bug in the end.
18. **Login hint said a removed password** (`DevOnly!ChangeMe-2026`) after upstream removed
    hardcoded demo credentials. **Already-seeded users are not re-passworded by re-seed.**
    *Fix:* require `CRSA_DEMO_PASSWORD` (≥16, local-only, uncommitted) for *fresh* seed;
    or reset local synthetic user; don't print secrets. **Don't share/handle real
    passwords; don't commit secrets.**
19. **Lockout** from repeated failed attempts; reset count + `locked_until`.
20. **A hardcoded `DevOnly!ChangeMe-2026`, `dev-only-insecure-key-*`, committed
    `run-dev.bat`, `.env.dev`, evidence/JWT fallbacks** were added during dev. *Fix:*
    removed; aligned to upstream "no hardcoded secrets"; `.env.example` placeholders;
    **production requires real secrets; rotate anything used in earnest.**

### Security & data correctness
21. **Flat +10 points for any scan** in the Flutter demo + client-writable `points`. *Fix:*
    server-side awarding from verified events; append-only ledger; no client-supplied
    amounts; duplicate protection. **Points have no rand value.**
22. **Firebase `google-services.json`** committed in prototype with API key + OAuth client
    (it's a *client* identifier, not a server secret, but) — flag; keep Firebase as labelled
    synthetic sandbox; verify console rules; production uses Postgres. **S-1 unverified.**
23. **RVM-primary architecture** in transferred repo docs conflicts with "manual first, don't
    wait for RVM; RVM never master record." *Fix:* re-sequence; adapter layer.
24. **POPIA/DSR** almost shipped as paper. *Fix:* implement tables + workflow; but **no
    claim of compliance**; drafts pending adviser; no real PII; synthetic `.invalid`
    emails; no hardcoded secrets; synthetic seed guarded to local DB; stage honesty.
25. **Scope creep / "add everything."** Repeated. *Fix:* keep MVP boundary; note
    commercial/public website/portals status honestly; M8–M10 deferred; M11 unpublished;
    no paid anything.

---

## 12. What's actually built (verified)

- Working API + web on local PostgreSQL; seeded **synthetic University of Pretoria** + sites
  (UP-HAT-01 etc.) + PET/HDPE2/metal + `.invalid` users; `.invalid` emails; **not real UP**.
- Auth + MFA + roles + org/site scoping + cross-tenant; org/site CRUD; materials; collections;
  verification; transfers; receipts; recovery; reconciliation; **M1–M7 + CSV**; rewards;
  audit; evidence (local + signed); DSR + consent + retention; enquiries + admin (upstream);
  dashboards (partial); public landing + `/privacy` + audience pages (some merged upstream);
  CI; Docker + Terraform skeleton; docs (39+).
- **35/35 tests + API & web builds green** (incl. cross-tenant, golden chain, reporting,
  rewards, upstream safety, admin/enquiries).
- Cleaned repo for non-technical reading; plain README + `docs/README` + status docs.

## 13. What's missing for production (honest)

**Features:** commercial ledger (E15); full role dashboards; material_batch/sorting/
inventory/device/weight_record; CSV-import UI; offline sync; full chain screens; EPR
builder; production reward fulfilment; DSR admin UI; full public website; M8–M10; M11
(approved-but-unpublished); RLS; Secret Manager; scanner/EXIF; session
revocation-on-role-change proof; CSRF browser proof. **Still on `reconcile/safe`, not
`main`.**

**Hardening proof pending external:** pen test; checklist signed; tested production restore;
monitoring/alerting/uptime; incident drill; CI secret scan run; branch protection.

**Legal:** adviser; POPIA sign-off; retention; notice; DPA; registered Information Officer;
§72; PAIA; consent basis; sponsor/PRO boundary; no real data.

**Infra:** GCP project + billing approval; production DB/bucket; secrets; domain; production
email; TLS; backups; budget; backup admin.

---

## 14. Launch gates (must ALL pass before real data)

1. Founder + implementer sign `docs/security-signoff-sheet.md`.
2. Qualified SA adviser approves `docs/legal/`.
3. Pen test passed; findings triaged; checklist complete.
4. Production GCP approval + budget + secrets + backups + tested restore + monitoring.
5. No secrets in repo; `.env.example` only; secret scan clean; incident runbook ready.
6. Cross-tenant + golden + reproducibility tests + security tests all green in CI.
7. DSR + retention + audit + privacy notice live; data inventory accurate.
8. Branch protection on `main`; PR review; merge `reconcile/safe`; confirm no concurrent agent.
9. Feature-status labelling accurate; nothing planned shown as live; no M11; no synthetic-as-real.
10. Backup admin + handover package; ownership with SMKSXCVI; no paid anything unapproved.

---

## 15. Phased plan forward

**Phase A — Finish MVP (free, internal):** merge `reconcile/safe`; add commercial core; full
role dashboards; batch/sorting/inventory/device; CSV-import UI; retention admin; DSR admin;
EPR preview; complete docs; harden. Pilot rehearsals on synthetic UP. 

**Phase B — Pilot-ready (small spend + legal, needs approvals):** adviser approves legal;
security signed; pen test; GCP + billing; production email + domain; monitoring; tested
restore; MFA enforced; secrets; production UP pilot data; train staff; founder backup admin. 

**Phase C — Pilot (UP, real data, controlled):** onboard UP students/staff; material streams;
monitor data quality + reconciliation + DSR + incident; review KPIs; no scaling promises. 

**Phase D — Commercial scale:** other institutions; PRO + sponsor + recovery portals; RVM
imports; reporting automation; commercial ledger; M8–M10; possible M11 with approved
methodology; multi-campus; advanced analytics. 

---

## 16. What it should look like (product shape)

- **Public site:** honest landing; how-it-works; stakeholders; truthfully-labelled features;
  rewards; university services; PRO/brand; traceability; impact; enquiries; privacy/terms;
  contact; UP pilot; brand palette (navy `#18365D`, cobalt `#2459C4`, green `#23966B`,
  `#F0F3F7`, white); restrained enterprise SaaS; WCAG 2.2 AA; mobile-first. 
- **App:** clean, data-forward; shared shell; per-role scope; stage-labelled everything;
  unknown-not-zero; exceptions-above-trends; empty/loading/no-permission/stale states; no
  overstated impact. 
- **Wireframe reference:** `prototype/` (13 screens) + merged upstream pages.

---

## 17. The three requirements that must never be compromised

1. **SMKSXCVI retains control:** source, DB, hosting, backups, secrets; export CSV/JSON;
   documented APIs; replace developer/supplier; no vendor lock-in. 
2. **Every material movement is accountable:** chain of custody; per-stage records; variances;
   evidence; originals preserved; no false "recycled"; no double count. 
3. **Commercial viability is built in:** subscriptions, PRO, sponsorship, recovery,
   commercial records + reporting *(partially built)*; committed/allocated/spent/remaining;
   restricted vs unrestricted; no PII sold. 
4. **(Added) No paid anything, no legally-approved claim, no real data, no M11, no synthetic-
   as-real, no undisclosed work** — ever.

---

*Prepared from the repository's actual state, tests, decisions, risks and the failures
encountered during development. Honest about what's built, what's missing, and what cannot
be solved without the founder, money, qualified professionals, or external verification.*
