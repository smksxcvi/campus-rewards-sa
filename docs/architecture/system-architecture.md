# System Architecture

**Project:** Campus Rewards SA (CRSA) · **Status:** Approved baseline for implementation
**Source:** ADR-1 (modular monolith), ADR-2 (stack), [ADR-3 (auth)](../decisions/ADR-3-authentication.md), [ADR-9 (hosting)](../decisions/ADR-9-hosting.md), brief §8–§12
**Companion docs:** [`google-cloud-deployment.md`](google-cloud-deployment.md) · [`../security/security-baseline.md`](../security/security-baseline.md) · [`../03-erd.md`](../03-erd.md)

---

## 1. Architecture at a glance

```
                     ┌──────────────────────────────────────────────────────┐
   Browser (PWA) ───▶│  apps/web  — React 19 + Vite + TypeScript (SPA/PWA)  │
   desktop/tablet/   │  design system from prototype/ · WCAG 2.2 AA target  │
   mobile browser    └──────────────────────────┬───────────────────────────┘
                                                │ HTTPS · JSON · REST/OpenAPI 3.1
                                                │ access JWT (15 min) in httpOnly cookie
                     ┌──────────────────────────▼───────────────────────────┐
                     │  apps/api — NestJS modular monolith (single service) │
                     │                                                       │
                     │  ┌──────────┐ ┌────────────┐ ┌─────────────────────┐ │
                     │  │ identity │ │organisations│ │ catalogue (versioned│ │
                     │  │ auth,MFA │ │ sites,roles │ │ materials, units)   │ │
                     │  └────┬─────┘ └─────┬──────┘ └──────────┬──────────┘ │
                     │  ┌────┴─────────────┴───────────────────┴─────────┐ │
                     │  │ collections · transfers · reconciliation        │ │
                     │  │ verification workflow · receipts                │ │
                     │  └────┬───────────────────────────────┬───────────┘ │
                     │  ┌────┴──────────┐  ┌─────────────────┴──────────┐  │
                     │  │ audit (append │  │ reporting (governed views) │  │
                     │  │ -only)        │  │ exports (CSV) · privacy/DSR│  │
                     │  └────┬──────────┘  └─────────────┬──────────────┘  │
                     └───────┼────────────────────────────┼────────────────┘
                             │ Drizzle ORM + SQL migrations│ pg-boss jobs
                     ┌───────▼──────────────┐   ┌─────────▼────────────────┐
                     │ Cloud SQL PostgreSQL │   │ Cloud Storage (private)  │
                     │ single zone · private│   │ evidence · exports       │
                     │ IP · encrypted       │   │ signed expiring URLs     │
                     └──────────────────────┘   └──────────────────────────┘
                             ▲
                     ┌───────┴──────────────┐
                     │ Google Secret Manager│  · Cloud Logging/Monitoring
                     └──────────────────────┘
```

**Shape:** one deployable API (the modular monolith), one database, one private object
store. No microservices, no message broker, no cache layer in the MVP — each was considered
and rejected as unneeded at pilot scale (ADR-1, ADR-9 §7).

## 2. Module boundaries (ADR-1)

| Module | Owns (tables) | Public surface |
|---|---|---|
| `identity` | `app_user`, `auth_credential`, `mfa_factor`, `session`, `invitation` | login, MFA, refresh, reset, invites |
| `organisations` | `organisation`, `site`, `role_assignment` | org/site CRUD, user role grants |
| `catalogue` | `material`, `material_version`, `unit_of_measure` | versioned material catalogue |
| `collections` | `collection`, `collection_item`, `evidence_file` | manual capture, submission |
| `transfers` | `transfer`, `transfer_receipt` | transfers, downstream receipts |
| `reconciliation` | `reconciliation_run`, `reconciliation_line` | matching, variance handling |
| `reporting` | *read-only governed SQL views* | metric queries M1–M7, dashboards |
| `exports` | `export_job` | CSV generation (pg-boss) |
| `audit` | `audit_event` (append-only) | audit queries, admin views |
| `privacy` | `dsr_request`, `retention_rule` | DSR workflow, suppression |

**Rules:**

1. No cross-module table access outside the owning module's service layer.
2. Modules call each other through injected interfaces, never ad-hoc joins in application code.
3. `reporting` reads **only** through versioned, governed SQL views — never live tables — so
   metric definitions stay reproducible and auditable (ADR-5).
4. `audit` is written via a domain event hook; modules never write audit rows directly with
   ad-hoc SQL.
5. Enforcing module boundaries is a lint/architecture-test concern, not a convention: a test
   fails if module A imports module B's repository.

## 3. Request path & cross-cutting concerns

Every API request passes through the same pipeline (NestJS middleware/guards/interceptors):

```
rate-limit → authenticate (JWT) → org/site scope resolution → RBAC (default-deny)
  → Zod validation → module service → DB transaction → audit event (on mutation)
  → response mapping (DTO) → structured log (no PII)
```

- **Authentication** per [ADR-3](../decisions/ADR-3-authentication.md): Argon2id, TOTP MFA for
  privileged roles, 15-min access JWT + rotating opaque refresh token in an `httpOnly` /
  `Secure` / `SameSite=Strict` cookie.
- **Authorisation:** server-side `RequiredRoles` + `OrgScopeGuard`. Default-deny: a route
  without an explicit role requirement is rejected. `organisation_id` and `site_id` are taken
  from the **verified session**, never from client payloads.
- **Validation:** one shared Zod schema package used by API, web forms and CSV import.
- **Idempotency:** `POST /collections` and `POST /transfers` accept an `Idempotency-Key`
  header; duplicates return the original result (brief: idempotent submissions).
- **Audit:** every mutation emits one `audit_event` row in the same DB transaction as the
  change (append-only; no UPDATE/DELETE grants on that table).
- **Errors:** uniform problem+JSON shape; never leak existence of accounts or cross-tenant
  records (404 vs 403 chosen to avoid enumeration).

## 4. Data & storage architecture

| Concern | Design |
|---|---|
| System of record | **PostgreSQL** (Cloud SQL) — transactions, constraints, audit chain, reporting views |
| Evidence files | **Cloud Storage** private bucket; DB stores metadata + SHA-256 checksum; access only via **short-lived signed URLs** after a permission check |
| File hygiene | MIME/extension allow-list, size cap, malware scan hook, EXIF stripping on images |
| Migrations | Forward-only, reviewed SQL (Drizzle); no destructive migration without a documented rollback/restore note |
| Backups | Cloud SQL automated daily + logical dump to a **separate bucket** (see [`../security/backup-and-recovery.md`](../security/backup-and-recovery.md)) |
| Reporting | Governed views inside the same database; CSV exports generated by pg-boss jobs |
| Caching | None in MVP (correctness first; add only if measurement shows need) |
| Queue | **pg-boss** (Postgres-backed) for exports and async file scanning — no Redis |

**Multi-tenancy:** shared database, shared schema, **mandatory `organisation_id` predicate**
on every tenant-scoped query, plus PostgreSQL Row-Level Security as defence-in-depth on the
highest-risk tables (collections, transfers, evidence). Cross-tenant access tests run in CI.

## 5. Environments & delivery

```
developer laptop ─▶ git (branch-protected main, PR review)
                      │ CI: lint · typecheck · unit · integration ·
                      │     cross-tenant auth tests · dependency + secret scan
                      ▼
              STAGING (synthetic data only) ── manual smoke + Playwright E2E gate
                      │ approved release
                      ▼
              PRODUCTION (africa-south1, real data, founder-approved)
```

| Environment | Data | GCP placement |
|---|---|---|
| development | **synthetic only** | free-tier `e2-micro` (us-central1) or laptop + Docker Compose |
| staging | **synthetic only** | same free-tier VM (separate DB) or scale-to-zero Cloud Run |
| production | real (after privacy checks) | `africa-south1`: Cloud Run + Cloud SQL (ADR-9 Option B) |

Detail: [`google-cloud-deployment.md`](google-cloud-deployment.md).

## 6. Integration boundaries (ADR-6)

Phase 1 has **no live third-party integrations**. The design keeps ports/adapters so any
future integration (weighbridge scale, payment provider, university SSO, partner API) plugs in
without touching domain logic:

```
domain service ─▶ port (interface) ─▶ adapter (manual entry | CSV import | future API)
```

- Manual capture and CSV import are the only Phase 1 inputs.
- No API keys or supplier credentials exist yet; when one is added it enters
  [`../security/secrets-management.md`](../security/secrets-management.md) first.

## 7. Non-functional targets (brief §12)

| Target | Approach |
|---|---|
| Availability ≥ 99.5% (pilot) | Cloud Run multi-instance, Cloud SQL single zone, uptime checks + alerting |
| P95 page load < 2.5 s, P95 API < 500 ms | SPA code-splitting, indexed queries, EXPLAIN review on reporting views, no N+1 |
| RPO ≈ 24 h, RTO ≈ 2 business days | daily backups + tested restore (see backup doc) |
| WCAG 2.2 AA | Radix-based accessible components, keyboard paths, contrast checks, Playwright a11y checks |
| AUDIT retention per policy | append-only table + retention rules in `privacy` module |

## 8. Explicitly out of architecture (MVP)

Native apps · RVM control · AI waste identification · automated impact predictions ·
wallets/stored value · P2P transfers · full reward redemption · data warehouse ·
public personal histories · Keycloak · Redis/Kafka/Kubernetes. Each would change this
document; none is built or stubbed as live.

## 9. Traceability

| Architecture element | Brief / doc source |
|---|---|
| Modular monolith, module list | ADR-1, brief §8.1 |
| NestJS + React + PostgreSQL + Drizzle | ADR-2, brief §8.1 |
| Embedded auth + MFA, default-deny RBAC | ADR-3, brief §8.1/§9.1 |
| Governed metric views, unknown ≠ zero | ADR-5, `docs/09-kpi-definitions.md` |
| Private evidence, expiring links | ADR-7, brief §9.1 |
| Audit in database, not logs | ADR-8, brief §9.2 |
| GCP, env separation, no paid resources w/o approval | ADR-9, brief §8.2 |
