# 02 — Architecture Decisions

**Project:** Campus Rewards SA (CRSA) · **Phase:** 0
**Source:** Brief §8 (technical architecture and ownership), §9 (security), §11 (integrations), §12 (non-functional)
**Status:** Approved in principle — **ADR-3 and ADR-9 have been superseded by approved,
founder-signed decision records** (see below). Remaining ADRs (1, 2, 4–8, 10) stand as
proposed and are carried into implementation.
**Also:** module list extended per the November 2026 brief (see ADR-1 note);
[`architecture/system-architecture.md`](architecture/system-architecture.md) is the current
implementation-facing view.

Format: each decision states context, options, decision, and consequences. These are
ADRs in a single document for review convenience; if approved they may be split into
one file per decision later.

> **Superseded decisions (November 2026):**
> - **ADR-3 (authentication)** → see [`decisions/ADR-3-authentication.md`](decisions/ADR-3-authentication.md)
>   — *embedded NestJS auth with TOTP MFA, no external IdP in the MVP.*
> - **ADR-9 (hosting)** → see [`decisions/ADR-9-hosting.md`](decisions/ADR-9-hosting.md)
>   — *Google Cloud Platform, `africa-south1` for production, free tier for
>   non-production/synthetic data only, no paid resources without founder approval.*
>
> The options analysis in this document is retained as decision history.

---

## ADR-1: Application architecture — modular monolith

**Context.** Brief §8.1: "Prefer a modular, maintainable monolith for the MVP over
premature microservices. Separate modules in code and data boundaries so selected
modules can later be scaled independently."

| Option | Trade-offs |
|---|---|
| **A. Modular monolith** ✅ | One deployable, simple ops/backup/localhost dev, transactions span modules naturally, easy audit wiring. Requires discipline to keep module boundaries clean. |
| B. Microservices now | Independent scaling, but network boundaries, distributed tracing, and deployment complexity are cost with no pilot-scale benefit; harms the RPO/RTO and auditability goals. |
| C. Serverless functions | Poor fit for relational integrity, long-lived transactions, and append-only audit chains; cold starts and vendor coupling. |

**Decision:** Option A. A single application with explicit module boundaries —
`identity`, `organisations`, `catalogue`, `collections`, `transfers`, `reporting`,
`audit`, `privacy`, `exports` — each with its own domain services, and **no cross-module
table access outside the owning module's service layer**. Modules communicate through
internal interfaces, never through ad-hoc joins across module boundaries in application
code (reporting reads only through governed views).

> **Extended (November 2026 brief):** three modules added to the boundary list —
> **`rewards`** (points ledger, rules, catalogue, redemption), **`commercial`**
> (customers, contracts, subscriptions, invoices, funding commitments, sponsorships), and
> **`devices`** (device registry, external-reference imports) — plus the chain-of-custody
> entities living inside `collections`/`transfers` (`collection_round`, `material_batch`,
> `sorting_grading`, `inventory_movement`, `recovery_confirmation`, `weight_record`).
> Same rules apply: no cross-module table access, reporting reads governed views only.

**Consequences:** simple deployment and backup; module extraction remains possible for
the one module that proves to need independent scaling (likely `reporting` or `exports`).

## ADR-2: Technology stack

**Context.** Brief: documented REST API, strict server-side validation, relational DB
(PostgreSQL preferred), type-checked code, automated tests, portable/no vendor lock-in,
CRSA controls everything.

### Recommended: TypeScript monorepo

| Layer | Choice | Why |
|---|---|---|
| API | **NestJS (Node 22 LTS, TypeScript)** | Modular-by-default (fits ADR-1), guards/interceptors for RBAC + audit, OpenAPI generation for the documented-API requirement, DI, mature testing story. |
| Frontend | **React 19 + Vite + TypeScript** | Responsive SPA (PWA-capable later); no server-rendering need for an authenticated ops tool; fast dev loop. |
| UI | **Plain CSS + a design-token layer ported from `prototype/`** (Radix only where an interactive primitive genuinely needs it) | §7.1 restrained data-forward design without a utility-CSS or component-kit dependency; shared tokens keep the public site and staff portal visually consistent toward WCAG 2.2 AA. |
| Data access | **Drizzle ORM + SQL migrations** | Type-safe, stays close to SQL (governed views, audit queries, reporting), no opaque query engine; migrations are plain reviewed SQL. *Alternative considered: Prisma — more polish, but its query engine and migration DSL add opacity for an audit-heavy, SQL-first product.* |
| Database | **PostgreSQL 16+** | Brief's stated preference; integrity constraints, transactional audit relationships, window/aggregate queries for reporting views. |
| API style | **REST + OpenAPI 3.1**, JSON | Brief: "documented REST API or equivalent standard interface"; portable and testable. |
| Jobs/queues | **Postgres-backed queue (pg-boss)** | Async exports, malware-scan hooks, report generation — without adding Redis to the pilot footprint. |
| Object storage | **S3-compatible private bucket** | Evidence files; DB stores metadata + checksum; **presigned expiring URLs** after permission checks (brief §8.1, §9.1 file privacy). |
| Auth | See ADR-3 | — |
| Validation | **Zod** (shared package) | One schema source for server validation + client forms + CSV import. |
| Testing | **Vitest** (unit/integration) + **Playwright** (E2E) | Includes a mandatory *cross-tenant authorisation test suite*. |
| Monorepo tooling | **pnpm workspaces + Turborepo** (or pnpm alone) | `apps/api`, `apps/web`, `packages/shared` (types, Zod schemas, constants). |

### Alternative: Python Django + DRF + React

| Strengths | Weaknesses |
|---|---|
| Batteries included: admin surface (useful for CRSA platform admin), auth, permissions, migrations, ORM, CSRF/session security defaults. | Two languages across the stack; the admin UI's look-and-feel would need restyling to §7.1; DRF/OpenAPI tooling is more assembly. |
| Very fast CRUD-heavy MVP. | — |

**Decision:** TypeScript monorepo (NestJS + React + PostgreSQL + Drizzle). Rationale:
one language end-to-end (shared Zod validation, shared types for the status model and
enums), and NestJS's module/guard architecture maps directly onto the brief's RBAC +
audit + tenant-scope requirements. Django remains the fallback if CRSA's implementers
are Python-first — it satisfies every brief requirement as well; this is a team-fit
choice, not a capability one.

**Consequences:** all dependencies are open-source and CRSA-controlled; no proprietary
format or supplier-owned runtime. Vendor-specific code is confined to adapter modules.

## ADR-3: Identity and authentication

> **Superseded (approved):** see [`decisions/ADR-3-authentication.md`](decisions/ADR-3-authentication.md)
> — embedded NestJS auth (`@nestjs/jwt` + passport), Argon2id, TOTP MFA for privileged roles,
> rotating refresh tokens, server-side default-deny RBAC with org/site scoping. No external IdP
> in the MVP; university SSO path kept open. Options analysis below retained as history.

**Context.** Brief §8.1: "Secure managed identity provider or a well-maintained
authentication implementation. MFA for privileged users; avoid custom cryptography."
§11: institution SSO only if justified later. §9.1: unique accounts, MFA for admins,
secure hashing, rate-limited login, no account enumeration, session revocation, idle +
absolute expiry.

| Option | Trade-offs |
|---|---|
| A. **Embedded well-maintained TS auth library** (e.g. better-auth or Auth.js with DB sessions) ✅ for MVP | No extra service to run; MFA (TOTP), sessions, reset, invitation flows fit MVP; users table designed with an `auth_provider` reference so an IdP swap is additive. Risk: library is a dependency to track (dependency scanning required anyway). |
| B. Self-hosted Keycloak (CRSA-owned Docker service) | Standards-based OIDC/SAML → native path to Phase 3 institution SSO; org/realm model. Cost: a Java service to operate, secure, back up, and monitor during a pilot — real ops burden for pilot scale. |
| C. Managed IdP SaaS (Auth0/Clerk/etc.) | Fastest, but a supplier-owned account handling identity contradicts the independence principle unless contractually de-risked; cross-border processing to assess. |

**Decision:** Option A for Phase 1 — embedded auth with Argon2id password hashing,
TOTP MFA required for all CRSA privileged roles, short idle timeout + absolute session
expiry, session revocation on password/role change, rate-limited login with generic
errors (no account enumeration), invitation tokens with expiry. The `user` table stores
`auth_provider` + `auth_subject` so Option B can be introduced later without schema
redesign.

**Review trigger:** if any Phase 1 pilot partner requires SSO at launch, switch to
Option B (Keycloak) — this changes cost/ops and must be flagged to CRSA before
commitment (brief §2 change-control rule).

## ADR-4: Environments, CI/CD and secrets

Brief §8.2 (CRSA-controlled accounts), §9.1 (separate dev/staging/prod, no production
data in dev by default), §12 (RPO 24h / RTO 2 business days).

```
Developer laptop ──▶ git (CRSA org, branch protection + PR review)
                        │
                        ▼  CI: lint, typecheck, unit + integration tests,
                   cross-tenant auth tests, dependency + secret scan
                  ┌─────────────┐
                  │  STAGING    │  synthetic data only; deploy on merge to main
                  └──────┬──────┘  manual smoke + E2E gate
                         │ approved release
                  ┌──────▼──────┐
                  │ PRODUCTION  │  real data; migrations run forward-only
                  └─────────────┘  with reviewed SQL; rollback = restore plan
```

- **Three environments** (dev, staging, production) — separate databases, separate
  buckets, separate secrets. Synthetic/seed data in dev and staging only.
- **Secrets:** every secret in a secrets manager (cloud KMS-backed or equivalent);
  never in the repository, client bundles, logs, docs or test fixtures. `.env.example`
  documents variable names only.
- **Migrations:** forward-only, reviewed as code, no destructive migration without a
  documented rollback path.
- **Backups:** automated encrypted DB snapshots + object-storage versioning, retention
  limits, **restricted restore permissions**, quarterly restore test in staging with a
  recorded outcome (launch gate, brief §13). Backups in a separate failure domain where
  practical.
- **Targets:** RPO ≤ 24 h, RTO ≤ 2 business days (brief §12) — validate with CRSA.

## ADR-5: Reporting layer

**Context.** Brief §8.1: "Use governed SQL views or a reporting layer over the
operational database initially. Add a warehouse/BI layer only when data volume,
multi-source reporting or customer needs justify it."

**Decision:**
- All KPIs are **versioned, parameterised SQL views / metric definitions** stored in the
  repository (`reporting` module), each with: definition, units, source fields,
  inclusion/exclusion rules, checkpoint label, owner, version — mirroring `docs/09`.
- Exports run as background jobs producing CSV with a **report header block** (report ID,
  generation time, date range, filters, metric definitions, methodology version).
- Unknown downstream data renders as `unknown`/pending — **never silently zero**.
- No BI vendor dependency in Phase 1; a warehouse/BI layer is a Phase 3 decision requiring
  source lineage, refresh schedules and transformation tests (brief §11).

## ADR-6: Adapter layer for future integrations

Brief §8.1 and §11: scales, RVMs, rewards, identity, messaging, partner systems —
"vendor-specific code should not contaminate the core data model."

**Decision:** an `integrations` module with a narrow port interface:

```
CollectionSourcePort   createEvent(payload, idempotencyKey) -> eventRef
WeighingDevicePort     readMeasurement() -> {value, unit, deviceId, calibrationRef}
MessagePort            send(templateId, recipientRef, consentRef)
ExportSinkPort         push(dataset, scope)   [Phase 3]
```

Phase 1 implements only `manual` (the UI) and `csv_import` behind these ports. Scale/RVM
adapters (Phase 3) implement the same ports. Idempotency keys live on every inbound
integration message so retries never duplicate transactions.

## ADR-7: Evidence/file handling

Brief §5.1, §9.1, §4.3.

- Private bucket, random object names (no meaningful data in filenames), size limits,
  allowlisted content types, malware scan before any read link is issued, checksum
  (SHA-256) recorded in DB, retention date, access classification.
- Access via **short-lived presigned URLs** only after a server-side permission check;
  no public or guessable URLs.
- EXIF stripping on image upload; photos are of materials/loads only.
- Deletion follows retention policy with documented legal-hold exceptions.

## ADR-8: Observability

Brief §8.1, §9.1, §12.

- Centralised structured application logs (JSON) with correlation/request IDs — **no
  passwords, tokens, or unnecessary personal information in log lines** (brief §10.2).
- Metrics: latency, error rate, failed jobs, auth abuse signals, export events,
  integration status, data-quality exceptions — with actionable alerts.
- Uptime checks and error tracking. Choose a tool **operated under a CRSA-owned account**
  (self-hosted or SaaS-billed-to-CRSA); if the vendor processes personal data or is
  cross-border, add it to the subprocessor inventory and assess POPIA §72 (brief §10.1).
- Audit events are **database records**, not log lines — logs are not the audit trail.

## ADR-9: Hosting and deployment options (decision deferred — options covered)

> **Superseded (approved):** see [`decisions/ADR-9-hosting.md`](decisions/ADR-9-hosting.md)
> — **Google Cloud Platform**, `africa-south1` (Johannesburg) for production, always-free
> `e2-micro` US tier for development/staging **with synthetic data only**, Cloud Run + Cloud SQL
> recommended (≈ USD 13–19/month pilot production), no billing activation or paid resources
> without explicit founder approval. Options table below retained as decision history.

Brief §8.2: production resources in a cloud account **owned and controlled by
SMKSXCVI/CRSA**. Brief §10.1: maintain a list of hosting locations; review any transfer
of personal information outside South Africa against **POPIA §72**. CRSA has not yet
chosen a provider — this ADR compares options and states the selection criteria; the
final choice is CRSA's.

| Option | In-country data residency (POPIA §72) | CRSA control | Portability | Ops burden | Indicative pilot cost | Notes |
|---|---|---|---|---|---|---|
| **A. VPS + Docker Compose** (e.g. Hetzner/DigitalOcean + S3-compatible storage) | ❌ EU/US regions (SA not available on most) | ✅ full | ✅ high (containers + IaC-ish compose) | Medium — CRSA/dev manage OS, updates | ~USD 20–80/mo | Cheapest, simplest footprint, everything in one place; backups/HA are DIY. Requires documented cross-border transfer assessment. |
| **B. AWS** (Lightsail or ECS + RDS + S3) | ❌ No South Africa region | ✅ full (under CRSA org) | ✅ high with Terraform | Low-medium — managed services, more knobs | ~USD 100–400/mo | Broadest tooling; no in-country region → POPIA §72 review required for personal data. |
| **C. Azure** (App Service/Container Apps + Azure SQL/Postgres + Blob + Key Vault) | ✅ **South Africa North (Johannesburg)** region | ✅ full | ✅ high with Terraform | Low — managed, Key Vault, in-country | ~USD 150–500/mo | **Only hyperscaler with SA regions** → keeps personal data in-country, simplifying POPIA §72. Strong identity integration. |
| **D. Local SA provider** (Teraco-hosted / Vox Cloud / similar, Postgres + S3-compatible) | ✅ in-country | ✅ full | ⚠️ depends on provider (favor standard Postgres + S3 API) | Higher — provider-dependent managed surface | ZAR pricing, comparable to B/C | Best residency story with a local provider; must verify backups, patching, monitoring and exit terms meet §8.2/§9.1. |
| **E. PaaS** (Render / Railway / Fly / Vercel-hosted) | ⚠️ often non-SA, platform-defined | ⚠️ account yes, infra partially platform-owned | ❌ low — platform abstractions | Very low | ~USD 20–200/mo | Fastest to pilot, but platform coupling conflicts with the supplier-independence and exit-plan requirements; acceptable only for a throwaway preview environment, not production. |

**Selection criteria (must all hold for production):**
1. Resource account owned/billed by CRSA — no developer-owned accounts (§8.2).
2. Separate dev/staging/prod; encrypted backups outside the main failure domain.
3. Documented hosting location + subprocessor list; POPIA §72 review before personal
   data is stored (§10.1).
4. Standard, portable building blocks (Postgres, S3 API, containers, Terraform) so CRSA
   can appoint a replacement supplier (§8.2 exit plan).
5. Meets RPO 24h / RTO 2 business days with tested restore.

**Provisional recommendation for discussion:** **Option C (Azure, Johannesburg region)**
if CRSA prioritises in-country residency and wants managed services with least ops
burden; **Option A (VPS + Docker)** if cost minimisation dominates and CRSA accepts a
documented cross-border assessment. Any of A–D satisfy the brief; E does not for
production. Decision owned by CRSA at Phase 0 exit.

## ADR-10: Ownership and supplier independence (contractual + technical)

Brief §8.2, §8.3, §14.2.

- Repository created under a **CRSA/SMKSXCVI-controlled organisation from day one**;
  founder has owner-level access plus at least one backup admin.
- Cloud, database, storage, domain, email, monitoring, API keys and billing under CRSA
  control.
- Deliverables that must exist at handover: complete source, build/deploy instructions,
  IaC where practical, schema migrations, data dictionary, ERD, API documentation,
  configuration inventory, operating manual, exit/handover plan (data export, backup
  transfer, credential transfer, open issues, deletion/return of developer copies).
- Third-party and open-source dependencies documented; IP assignment/licence, pre-existing
  developer IP, and rights to appoint another supplier are contract points (§14.2) —
  flagged for CRSA's legal adviser.

## Decision summary

| ADR | Decision | Status |
|---|---|---|
| 1 | Modular monolith with enforced module boundaries | Proposed |
| 2 | TypeScript monorepo: NestJS + React/Vite + PostgreSQL + Drizzle (Django fallback if team is Python-first) | Proposed |
| 3 | Embedded NestJS auth + TOTP MFA; rotating refresh tokens; IdP-swappable user model; no Keycloak in MVP | **Approved** → [`decisions/ADR-3-authentication.md`](decisions/ADR-3-authentication.md) |
| 4 | 3 environments, secrets manager, forward-only migrations, tested backups (RPO 24h / RTO 2 BD) | Proposed |
| 5 | Governed versioned SQL metric definitions; CSV exports with methodology header; unknown ≠ zero | Proposed |
| 6 | Port/adapter integration layer; manual + CSV only in Phase 1 | Proposed |
| 7 | Private bucket, scan, checksums, presigned expiring links, EXIF strip | Proposed |
| 8 | Structured logs + metrics + alerts; audit lives in the database, not logs | Proposed |
| 9 | Hosting: **Google Cloud Platform**; `africa-south1` production; free tier non-prod/synthetic only; no paid resources without founder approval | **Approved** → [`decisions/ADR-9-hosting.md`](decisions/ADR-9-hosting.md) |
| 10 | CRSA-controlled repo/cloud/secrets from day one; full exit/handover package | Proposed (contract) |
