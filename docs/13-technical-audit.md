# 13 — Technical Audit of the Existing CRSA Codebase

**Deliverable:** Brief §3 (first task) and §18.1 (audit of existing application)
**Auditor:** CRSA technical implementation assistant · **Date:** November 2026
**Method:** Full local filesystem inspection, code review of every source file, static
analysis (`dart analyze`), test-suite execution (`flutter test`), git/remote inspection.
No code was modified or deleted. Public-web verification was unavailable at audit time —
see §10.

**Companion:** [`14-brief-delta-and-plan.md`](14-brief-delta-and-plan.md) — what the new brief
changes versus the approved Phase 0 set, and the updated implementation plan.

---

## 0. Executive summary

**There is no substantial existing application to preserve.** Three related artifacts exist on
this machine; none contains a working product:

| # | Artifact | What it actually is | Verdict |
|---|---|---|---|
| 1 | **GitHub `smksxcvi/campus-rewards-sa`** (repository of record) | `main`: README-only lineage (4 commits). **`feat/mvp-foundation` (PR #9): Next.js 14 + Firebase scaffold** — `package.json`, strict `tsconfig`, `.env.example`, `.gitignore`, `types/domain.ts` (10 domain types), `data/mock-rvm-transactions.json` (2 synthetic UP-tagged records), `docs/architecture.md` (RVM-primary flow) | **Preserved as-is** (branch + PR untouched); useful pieces mined during Priority 2 scaffold — see §12.1a |
| 2 | `Desktop\campus-rewards-sa` (local copy) | Stale snapshot of `main`'s README + issue templates — **no code, not a git clone** | Superseded by the GitHub repo; archive/delete at founder's discretion |
| 3 | `Campus Rewards\` (Flutter) | 5-file Flutter/Firebase demo: email login, a dashboard, a QR scanner that adds a **flat +10 points** counter in Firestore | **Demo/prototype grade** — archive, do not build on |
| 4 | `CRSA\` (this repo) | Phase 0 documentation set + static HTML wireframe prototype — **history now merged with GitHub `main`** | The real asset — extend with MVP code |
| — | `C:\.git` (drive root) | Accidental git repository initialised at `C:\` with `worktree = C:/` | ✅ **Removed** (empty, founder-approved, 2026-11-30) |

The declared stack in the transferred README (Next.js + Firebase + Resend + Maps + PostHog +
Sentry + PayFast) exists **only as prose**. None of those integrations is present in any code.
The Flutter demo's actual dependencies are `firebase_core`, `firebase_auth`,
`cloud_firestore`, `mobile_scanner` — nothing else.

**Recommendation (§12): keep the approved TypeScript monorepo (NestJS + React + PostgreSQL +
Drizzle, ADR-2) and GCP hosting (ADR-9).** The audit found no existing *application* whose
preservation would justify the two conflicting alternatives (continuing on Firebase, or
extending Flutter): the existing work is a **scaffold** — a Next.js package manifest, ten
domain type definitions, two mock records and an RVM-centric architecture note. It is
genuinely useful as a starting reference (and is preserved untouched on its branch), but it
contains no running application, no tests, no data model with integrity, and its
Firestore-as-system-of-record direction conflicts with the new brief's data-ownership
requirement (§2.1) and three-ledger model (§7.1). Preserve the *ideas and flows*, keep the
branch, and record the founder's decision on the Firebase project.

---

## 1. Existing frontend structure and implemented pages

### 1.1 GitHub repository `smksxcvi/campus-rewards-sa` (repository of record)

Verified live during the audit (fetched, read-only inspection of both branches):

```
main (4 commits)                      feat/mvp-foundation (PR #9, 9 commits)
├── README.md  ← RVM-based MVP        ├── README.md (same as main)
│   rewrite + ecosystem positioning   ├── package.json   Next 14 / React 18 / Firebase 10
│   (archived to                     ├── tsconfig.json  strict mode
│   docs/archive/github-main-readme   ├── next-env.d.ts
│   .md in this repo)                 ├── .env.example   Firebase placeholders + note:
│                                     │                    "RVM integration values will be
│                                     │                    be added when a supplier is chosen"
│                                     ├── .gitignore     node/next/env hygiene (good)
│                                     ├── types/domain.ts  77 lines, 10 types: UserRole,
│                                     │                    MaterialType, TransactionStatus,
│                                     │                    Student, University, Campus, RVM,
│                                     │                    MaterialStream, RVMTransaction,
│                                     │                    RewardTransaction
│                                     ├── data/mock-rvm-transactions.json  2 synthetic
│                                     │                    records (RVM-DEMO-UP-001)
│                                     └── docs/architecture.md  RVM-primary flow +
│                                         adapter-layer principle + security principle
```

- **No `src/`, no components, no pages, no tests** — the Next.js scaffold never grew an
  application (no `app/` or `pages/` directory exists).
- `docs/architecture.md` on the branch is **RVM-primary**: "The RVM is the primary physical
  verification layer… CRSA should not require students to manually report recycling as the
  normal path." The new brief (§15 Phase 1) is the opposite: **manual intake first, do not
  wait for RVM**, and RVM data is *imported* — never the master record. Its **adapter-layer
  integration principle is correct and retained**; its flow must be re-sequenced.
- Domain types are a reasonable sketch but have **no tenancy (`org_id`), no weight chain,
  no audit model** — superseded by [`03-erd.md`](03-erd.md) (kept as cross-reference).
- Mock data is properly labelled synthetic (`RVM-DEMO-*`) — reusable as a fixture seed.
- **Disposition: `feat/mvp-foundation` and PR #9 left untouched on GitHub** (preserved,
  zero risk). Integration decision recorded in §12.1a.

**Desktop copy (`Desktop\campus-rewards-sa`):** a stale, non-git snapshot of `main`'s
README + the two issue templates (`bug_report.md`, `feature_request.md` — both usable,
CRSA-labelled, **retained**). Its README claims a full stack (Next.js, Tailwind, shadcn,
Resend, Maps, PostHog, Sentry, PayFast) and an 8-step journey; roadmap items are all
unchecked (`[ ]`) — self-described as not started, and superseded by the archived
[`archive/github-main-readme.md`](archive/github-main-readme.md). The folder is not a clone
and is safe to delete or archive at the founder's discretion.

### 1.2 `Campus Rewards\` (Flutter demo) — every source file

| File | Lines | Function | Status |
|---|---|---|---|
| `lib/main.dart` | 33 | App shell: Firebase init, Material 3, green theme, routes to login | Works |
| `lib/screens/login_screen.dart` | 86 | Email/password form → `FirebaseAuth.signInWithEmailAndPassword`; onboarding-style navigation to dashboard; error snackbar | Works (basic) |
| `lib/screens/dashboard_screen.dart` | 93 | Shows user email + points; `awardPoints()` writes `users/{uid}` = `{email, points: +10, last_scanned_bin}`; links to scanner & logout | Works (demo logic) |
| `lib/screens/scanner_screen.dart` | 26 | `mobile_scanner` QR capture → returns raw string to dashboard | Works |
| `lib/firebase_options.dart` | 90 | FlutterFire-generated config (project `campus-rewards-sa`) | Generated |

- Platform scaffolds exist (android/ios/web/windows/linux/macos) — default Flutter templates,
  `com.example.campus_rewards` package name (placeholder-grade, must be renamed before any
  store/release use).
- Flutter web output scaffold exists (`web/index.html`, manifest) — no customisation.
- **Pages implemented: 3** (login, dashboard, scanner). The README's 8-step user journey is
  represented by roughly 1.5 steps (scan → +10 points).
- **No parity with `prototype/`** (13-screen wireframe set) — the demo predates and does not
  reflect the Phase 0 UX design.

### 1.3 `CRSA\prototype\` (Phase 0 wireframes)

13 static HTML screens + design system (`assets/app.css`, `assets/app.js`) — verified working,
zero console errors, all links resolve. **Retain as the UI reference for MVP screens** (note:
brand palette update required, see [`14`](14-brief-delta-and-plan.md)).

---

## 2. Existing backend services and database

| Aspect | Finding |
|---|---|
| API server | **None.** No backend code of any kind (no NestJS/Express/Django/Functions) |
| Database | **Cloud Firestore only**, project `campus-rewards-sa` (project no. 1071323898762, bucket `campus-rewards-sa.firebasestorage.app`) |
| Collections found | `users` only — `{email, points, last_scanned_bin}` |
| Cloud Functions | **None** (`functions/` absent) |
| Security rules | **No `firestore.rules` / `storage.rules` in any project** — rules state in the Firebase console is **unknown and must be verified by the founder** (§8) |
| SQL / migrations | None |
| Seed/fixture data | None; the only "data" path writes live demo data |

**Assessment:** the backend is a default Firebase project with one collection. There is no
data model to migrate, no relationships, no indexes, and — per the new brief §7.1 — no ledger
structure (points are a mutable counter, not an append-only ledger).

---

## 3. Authentication and user management

| Requirement (new brief §13, ADR-3) | Existing state |
|---|---|
| Unique user accounts | Firebase email/password — present, but no invitation flow, no uniqueness policy beyond Firebase's per-project email uniqueness |
| MFA for privileged users | **Not implemented**, not available in the demo |
| Roles/permissions | **None** — single implicit "user" |
| Password recovery | **Not wired in the app** (Firebase supports it; the app has no reset screen) |
| Session management | Firebase SDK defaults only; no revocation UI |
| Organisation/campus association | **Not implemented** — `users/{uid}` has no org/site fields |
| Audit of auth events | **None** |

**Assessment:** authentication exists only as a library default. It does not meet ADR-3 or the
brief's requirements and would be replaced in any stack decision.

---

## 4. Existing roles, permissions and portal functionality

**None implemented.** The README describes Student / University / Corporate Sponsor value
propositions, but there is no role model, no portal, no permission check anywhere in code.
The new brief's seven portals (§5.1–5.7) are **100% not implemented**.

Phase 0 already specifies the target RBAC model (`docs/09`-adjacent role catalogue in
`docs/04-data-dictionary.md`, security baseline §3) — this is the design to build, not extend
from existing code.

---

## 5. Existing forms, workflows and business logic

| Flow | Implementation | Classification |
|---|---|---|
| Sign-in (email/password) | `login_screen.dart` → Firebase | **Partially implemented** (no reset/lockout/MFA/org link) |
| Scan QR → award points | scanner → `awardPoints()`: **flat +10 points, any scan, no material type, no weight, no verification, no duplicate check** | **Static/demonstrational only** — contradicts brief §5.1 ("Points must only be awarded according to approved verification rules… prevent duplicate transactions") |
| Points balance display | reads `users/{uid}.points` counter | **Partially implemented** (counter ≠ ledger) |
| Points rules from README (PET 10 / Alu 20 / Paper 3 …) | **Not implemented** — README table only | Not implemented |
| GPS/location verification (README step 3) | **Not implemented** | Not implemented |
| Material selection, weighing, verification | **Not implemented** | Not implemented |
| Leaderboards/challenges/rewards redemption | **Not implemented** | Not implemented |
| Duplicate-transaction prevention | **Not implemented** (each scan increments unconditionally) | Requires redesign |
| Default widget test | **BROKEN — fails to compile** (`MyApp` constructor not found; template test never updated) | Requires redesign |

`dart analyze` on `lib/`: only informational lints (`use_build_context_synchronously` ×7) —
code style is clean; it is the *scope* that is demo-grade.

---

## 6. Existing integrations and third-party dependencies

**Declared (README) vs found (code):**

| Service | Claimed | Present in code? |
|---|---|---|
| Next.js / React / Tailwind / shadcn | ✅ | ❌ |
| Firebase Auth, Firestore, Functions, Hosting, FCM | ✅ | Auth + Firestore only (client SDKs) |
| Resend (email) | ✅ | ❌ |
| Google Maps | ✅ | ❌ |
| PostHog, Sentry | ✅ | ❌ |
| PayFast (payments) | ✅ | ❌ |
| mobile_scanner (QR) | not claimed | ✅ (Flutter only) |

**Actual `pubspec.yaml` dependencies:** `firebase_core`, `firebase_auth`, `cloud_firestore`,
`mobile_scanner` + Flutter SDK. No API keys beyond Firebase's client config (see §8).

**Connected services inventory (verified during this audit):**
1. **GitHub repository `smksxcvi/campus-rewards-sa`** — ✅ accessible; branches `main`
   (README lineage) and `feat/mvp-foundation` (scaffold, PR #9). **Now the configured
   `origin` of this working copy; history unified** (see §12.4). No other remotes.
2. **Firebase project `campus-rewards-sa`** — live, holds the Flutter demo data. *Billing
   tier, auth providers enabled, and security-rules state: founder must verify in console
   (finding S-1). Founder decision: keep as labelled sandbox.*
3. No other third-party services found anywhere (no `.env`, no config files, no keys;
   Resend/PostHog/Sentry/PayFast/Maps claimed in READMEs but present in no code).

---

## 7. Database structure and data relationships

Complete and current schema of everything that exists:

```
Cloud Firestore (project campus-rewards-sa)          ← Flutter demo
└── users/{uid}
      ├── email: string              # personal information — no consent record, no privacy notice linkage
      ├── points: number             # mutable counter (client-writable if rules permit)
      └── last_scanned_bin: string   # last QR payload, overwritten each scan
```

Plus, on `feat/mvp-foundation` (code, not a database): `types/domain.ts` defines
`Student`, `University`, `Campus`, `RVM`, `MaterialStream`, `RVMTransaction`,
`RewardTransaction` and three enums — **TypeScript interfaces with no persistence, no
tenancy, no constraints**. Superseded as a design by [`03-erd.md`](03-erd.md); retained as
a cross-reference during scaffold integration.

- **No** materials, transactions, weights, evidence, orgs, sites, batches, transfers,
  rewards-ledger, commercial, or audit structures.
- **No** relationships, **no** declared indexes, **no** migrations, **no** ERD to reconcile.
- The Phase 0 data model (`docs/03-erd.md`, `docs/04-data-dictionary.md`) is therefore a
  **greenfield design with no migration burden** — a rare advantage: no legacy constraints,
  no data cleanup, no dual-write period.

---

## 8. Security, privacy and access-control weaknesses

| # | Finding | Severity | Action |
|---|---|---|---|
| S-1 | **Firestore/Storage security rules not present in any repo — console state unknown.** If set to test-mode rules, *anyone with the project reference can read/write `users`* (including arbitrary `points`) | **High** | Founder verifies console rules immediately; treat as potential incident if test rules are active |
| S-2 | **Points are a client-side mutable counter with no server authority** — trivially forgeable if rules allow writes; no duplicate protection | **High** | Ledger design (new brief §7.1B) with server-side awarding replaces this entirely |
| S-3 | **No audit log** of any action | High | Append-only `audit_event` per security baseline S-30 |
| S-4 | **No MFA, no admin concept** anywhere | High | ADR-3 |
| S-5 | **PII (emails) stored with no privacy notice, consent receipt, retention rule or DSR path** — POPIA gap | High | `docs/legal/` drafts + DSR tooling before real data |
| S-6 | Firebase **client config committed** (`firebase_options.dart`, `android/.../google-services.json` incl. API key + OAuth client id) | Low (client identifiers, not server secrets) — but must not be treated as secret material; ensure no server credentials ever join them | Documented; no action needed beyond classification |
| S-7 | **Accidental `C:\.git` repository at drive root** (`worktree = C:/`) — any `git add -A` from `C:\` could sweep the entire drive (incl. Downloads full of business documents) into a repository | **Medium** | ✅ **Resolved 2026-11-30** — removed with founder's stated reason (hygiene; prevents accidental whole-drive commits); verified empty (0 objects, 0 refs) before removal |
| S-8 | **`Campus Rewards\` is not version-controlled at all** — no history, no backup, no review | Medium | Archive copy committed under `archive/` *or* left in place with this audit as its record — founder decision (§12) |
| S-9 | No rate limiting, no lockout, no enumeration protection (Firebase defaults unverified) | Medium | ADR-3 controls |
| S-10 | No `.env` discipline anywhere (nothing to discipline yet) | Low | `.env.example` already added; enforce on new code |
| S-11 | No backup/restore process for Firestore | Medium | PostgreSQL + Cloud SQL backups (ADR-9) supersede this |
| S-12 | Placeholder package name `com.example.campus_rewards` | Low | Rename if any Flutter artifact is ever shipped (none planned) |

---

## 9. Feature classification (brief §3 required classification)

| Feature / component | Classification | Retain / improve / replace |
|---|---|---|
| GitHub `feat/mvp-foundation` scaffold (Next.js config, types, mock data, architecture note) | **Partially implemented** (config + types only; no app, no tests) | **Preserve branch untouched**; mine useful pieces (mock fixtures, adapter principle, `.gitignore`/`.env.example` discipline) into the monorepo — §12.1a |
| RVM-primary flow in feat `docs/architecture.md` | **Requires redesign** | Re-sequence per new brief §15 (manual first, RVM later as importer); keep the adapter-layer principle |
| Email/password sign-in (Flutter) | **Partially implemented** | Replace (ADR-3 auth) — reuse flow concept only |
| QR scan → record | **Static/demonstrational** | Replace (scan-as-intake-intent is a good idea; flat +10 logic is not) |
| Points counter | **Requires redesign** | Replace with append-only points ledger (§7.1B) |
| Dashboard screen | **Static/demonstrational** | Replace with role dashboards from `prototype/` |
| Points-per-material table (README) | **Not implemented** | Reimplement as configurable catalogue (already in backlog) |
| GPS check (README) | **Not implemented** | Defer — not in MVP scope; document as planned |
| Leaderboards/challenges | **Not implemented** | Deferred (post-MVP; brief doesn't require in Phase 1) |
| Rewards redemption | **Not implemented** | **Now in Phase 1** per new brief §15 — build new |
| University dashboard | **Not implemented** | Build new (Phase 1) |
| Sponsor/PRO/recovery portals | **Not implemented** | Phase 2 (recovery **receipt records** are Phase 1) |
| Public website | **Not found / not implemented** | Build new (§6 of new brief) |
| Firestore rules/audit/security | **Requires redesign** | Replace (security baseline) |
| Broken `widget_test.dart` | **Broken** | Excluded — Flutter app archived |
| README product narrative | **Stale/inaccurate** | Improve — rewrite to new brief's tagline/IA, remove false stack claims |
| GitHub issue templates | **Complete and functional** | Retain as-is |
| Firebase project | **Functional demo backend** | Founder decision: keep as prototype sandbox or decommission (ADR-9 §8) |
| Phase 0 docs + prototype (this repo) | **Complete** | Retain and extend (palette update) |

**Summary counts:** complete/functional: 2 (issue templates, Phase 0 assets) · partial: 2 ·
static/demo: 3 · not implemented: 10+ · requires redesign: 3 · broken: 1.

---

## 10. Hosting, deployment and ongoing operating costs

| Item | State | Cost |
|---|---|---|
| Firebase project `campus-rewards-sa` | Exists; **billing tier unknown (founder to check Spark vs Blaze)** | $0 on Spark; usage-based on Blaze |
| GitHub repo `smksxcvi/campus-rewards-sa` | ✅ repository of record; `main` (docs) + `feat/mvp-foundation` (scaffold, PR #9); now the remote of this working copy | Free tier presumed (verify) |
| Flutter demo hosting | **None** (no Firebase Hosting config, no deployment) | $0 |
| Public website | **None found**; web search unavailable at audit time — *if a site exists on an external builder (Wix etc.), founder must provide the URL and its monthly cost* | Unknown |
| Proposed production (ADR-9 Option B) | Cloud Run + Cloud SQL, `africa-south1` | ≈ US$13–19/month — **founder approval required before any billing** |
| Non-production | always-free `e2-micro`, synthetic data only | $0 |
| Third-party subscriptions (Resend/PostHog/Sentry/PayFast/Maps) | **None active** — claimed only in README | $0 today; each future pick needs a cost row in the dependency register (brief §2.1) |

No paid services are active in any code. Nothing has been provisioned by this project.

---

## 11. Reusable assets — explicit inventory

**Reuse directly:**
1. `prototype/` 13-screen wireframe + design system (update palette per new brief §6).
2. GitHub issue templates.
3. Product narrative *ideas* in the README (problem statement, 8-step journey, stakeholder
   benefits) — rewritten under the new tagline.
4. Phase 0 documentation set (01–14) as the specification baseline.
5. The Firebase project as a **throwaway demo/sandbox** if the founder wants to show the QR
   concept — clearly labelled non-production, synthetic data only.

**Archive (do not delete, do not build on):**
- `Campus Rewards\` Flutter demo — record this audit as its disposition; optionally copy to
  `archive/flutter-demo/` in a later PR if the founder wants it inside the repo.

**Discard-with-reason (documented, pending founder confirmation):**
- False/stack-claim sections of the transferred README (replaced by this repo's README).
- Broken template test (moves with the archived Flutter app).
- Stray `C:\.git` (§8 S-7) — removal is a hygiene fix, stated reason: accidental
  repository at drive root risks committing the entire volume.

---

## 12. Recommendations before major architectural changes (brief §3 closing requirement)

1. **Proceed on the approved stack (ADR-2: NestJS + React + PostgreSQL + Drizzle monorepo;
   ADR-9: GCP).** The audit found no substantial existing *application* to preserve; neither
   the Flutter/Firebase demo nor the Next.js scaffold can satisfy §2.1 (data independence
   from any single supplier — a Firebase-only system of record makes Google the
   system-of-record operator) or §7.1 (three separate ledgers). Re-auditing the stack
   question against actual code is complete: **the answer is unchanged, now with evidence.**
   1. **a. `feat/mvp-foundation` integration (recommendation):** leave the branch and PR #9
       open and untouched until the Priority 2 scaffold exists; then cherry-pick the
       useful, conflict-free pieces — `data/mock-rvm-transactions.json` → synthetic test
       fixtures, the **adapter-layer integration principle** → `system-architecture.md` §6,
       `.gitignore`/`.env.example` discipline → already matched. Close PR #9 with a
       comment pointing at the integrated equivalents (or merge it first if the founder
       prefers the history visible on `main`). *No branch is deleted either way.*
2. **Verify the Firebase console (founder-only):** security rules (test-mode?),
   auth providers, billing tier, list of users. If test-mode rules are live, treat existing
   Firestore data as potentially exposed (it contains only demo emails/points — low impact,
   but the finding must be closed).
3. **Firebase project fate:** ✅ *decided — keep as labelled prototype sandbox*
   (ADR-9 §8); console check in item 2 still outstanding.
4. **Repository reconciliation (no duplicates):** ✅ *founder decision 2026-11* — `origin`
   points at `smksxcvi/campus-rewards-sa`; **history unified with `origin/main`** (merge
   `fd3be47`, this repo's README kept as the index, theirs archived at
   `docs/archive/github-main-readme.md`); local branch renamed `master` → `main`.
   Branch protection + PR workflow: [`handover-and-repository.md`](handover-and-repository.md).
   One repository only.
5. **Remove `C:\.git`** with the stated reason (hygiene; prevents accidental whole-drive
   commits). ✅ *done 2026-11-30 with founder approval, after verifying it was empty.*
6. **Adopt the scope deltas** in [`14-brief-delta-and-plan.md`](14-brief-delta-and-plan.md)
   (rewards in MVP, commercial data model, student portal, public website, UP pilot) — these
   expand Phase 0 scope and need the founder's acknowledgement before Priority 2 coding starts.
7. **Do not start paid anything.** All hosting decisions remain behind the ADR-9 approval
   gates.

---

## 13. Audit answers mapped to the brief's 10 required areas

| Brief §3 area | Primary section of this document |
|---|---|
| 1. Frontend structure and pages | §1 |
| 2. Backend services and database | §2 |
| 3. Authentication and user management | §3 |
| 4. Roles, permissions, portals | §4 |
| 5. Forms, workflows, business logic | §5 |
| 6. Integrations and third-party dependencies | §6 |
| 7. Database structure and relationships | §7 |
| 8. Security, privacy, access-control weaknesses | §8 |
| 9. Feature classification (6 categories) | §9 |
| 10. Hosting, deployment, operating costs | §10 |
| Retain/improve/reuse + recommendations | §11–§12 |

*No functional claims are made beyond what was executed and observed: `dart analyze`,
`flutter test`, directory inventories, and full file reads. Anything unverifiable from this
machine (Firebase console state, GitHub remote settings, a possible external website) is
explicitly marked as requiring founder verification.*
