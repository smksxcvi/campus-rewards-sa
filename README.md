# Campus Rewards SA (CRSA) — Data-First Software Production

**Venture owner:** SMKSXCVI (Pty) Ltd · **Product:** Campus Rewards SA (CRSA)
**Source brief:** *CRSA Data First Software Production Brief*, Version 1.0, 29 October 2026
**Current phase:** Phase 0 approved decisions → MVP implementation (priorities 1–7)

This repository holds the discovery/design deliverables and the MVP implementation of the CRSA
recycling operations and impact-data platform.

## Repository status

| Item | State |
|---|---|
| Phase 0 documentation (01–12) | ✅ complete (`fb43251`) |
| New-brief audit (13) + delta/plan (14) | ✅ complete |
| Approved decisions: ADR-3 auth, ADR-9 hosting (GCP) | ✅ `docs/decisions/` |
| System architecture / GCP deployment guide | ✅ `docs/architecture/` |
| Security baseline / secrets / backups | ✅ `docs/security/` |
| Legal working drafts (8, **not legally approved**) | ✅ `docs/legal/` — see warning there |
| `.env.example` (placeholders only) | ✅ root |
| Application code (NestJS API + React web) | Done (schema, auth, chain-of-custody, reporting, rewards, audit, CSV, web UI); 21 tests green | `apps/`, `packages/` |
| CI pipeline (GitHub Actions) | Added | `.github/workflows/ci.yml` | ⏳ next — Priority 2 onward |
| Production hosting / billing | ❌ **not enabled** — founder approval required |

> ⚠️ **No GCP billing, trial upgrade or paid deployment has been made.** Real personal data may
> not be loaded until the security acceptance checklist and the `docs/legal/` review are
> complete (`docs/architecture/google-cloud-deployment.md` §7).

## Document index

### Decisions (approved)

| Document | Summary |
|---|---|
| [ADR-3 Authentication](docs/decisions/ADR-3-authentication.md) | Embedded NestJS auth, Argon2id, TOTP MFA for privileged roles, rotating refresh tokens, server-side default-deny RBAC. No external IdP/Keycloak in MVP; SSO path kept open. |
| [ADR-9 Hosting](docs/decisions/ADR-9-hosting.md) | **Google Cloud Platform**; `africa-south1` (Johannesburg) for production; free tier for non-production **synthetic data only**; ≈US$13–19/month pilot production; **no paid resources without founder approval**. |

### Architecture & security

| Document | Summary |
|---|---|
| [System architecture](docs/architecture/system-architecture.md) | Modular monolith, module boundaries, request pipeline, tenancy, environments, NFRs |
| [Google Cloud deployment](docs/architecture/google-cloud-deployment.md) | Project layout, topology, costs, IaC plan, pipeline, gates — nothing executed yet |
| [Security baseline](docs/security/security-baseline.md) | Controls S-01…S-46, role model, **acceptance checklist** (launch gate) |
| [Secrets management](docs/security/secrets-management.md) | Golden rules, secret inventory, CI/runtime/human-access rules |
| [Backup & recovery](docs/security/backup-and-recovery.md) | RPO 24 h / RTO 2 BD, what/where backed up, restore runbooks, drill template |

### Legal working drafts — ⚠️ **not legally approved**

See [`docs/legal/README.md`](docs/legal/README.md) for the index and ground rules. All eight
drafts are `pending-qualified-review`; engaging a qualified South African legal/privacy adviser
is a **launch gate**.

### Phase 0 documentation

| # | Document | Brief reference |
|---|----------|-----------------|
| 01 | [Discovery brief](docs/01-discovery-brief.md) | §14.1 discovery brief; §3 roles; §4 workflows |
| 02 | [Architecture decisions](docs/02-architecture.md) | §8 technical architecture and ownership |
| 03 | [Entity relationship diagram](docs/03-erd.md) | §5.1 core entities |
| 04 | [Data dictionary](docs/04-data-dictionary.md) | Appendix B; §5.2 transaction fields |
| 05 | [Data classification inventory](docs/05-data-classification.md) | §5.3 data classification |
| 06 | [Data flow diagrams](docs/06-data-flow-diagrams.md) | §5, §10.3 privacy boundaries |
| 07 | [Threat model](docs/07-threat-model.md) | §9.2 threat model; §9.1 controls |
| 08 | [Privacy / POPIA review](docs/08-privacy-popia-review.md) | §10 privacy and SA compliance |
| 09 | [KPI and metric definitions](docs/09-kpi-definitions.md) | §6 reporting, metrics and data products |
| 10 | [MVP backlog](docs/10-mvp-backlog.md) | §13 acceptance criteria; §15 Phase 1 |
| 11 | [Risk register](docs/11-risk-register.md) | §14.1 risk register |
| 12 | [MVP estimate and milestones](docs/12-mvp-estimate.md) | §14.2 pre-quote response; §15 phases |
| 13 | [Technical audit of existing codebase](docs/13-technical-audit.md) | New brief §3 (first task), §18.1 |
| 14 | [New brief delta, plan & founder decisions](docs/14-brief-delta-and-plan.md) | New brief §1–§19; supersedes/extends Phase 0 scope |
| — | [Wireframe prototype](prototype/index.html) | Appendix A screen inventory; §7 UX direction |

> **Governing documents:** *CRSA Data First Software Production Brief* v1.0 (Phase 0) and the
> *Product Development, Software Architecture & Commercial Implementation Brief* (November
> 2026, new brief). Where they differ, the new brief governs — deltas tracked in
> [doc 14](docs/14-brief-delta-and-plan.md).

## Implementation priorities (brief §15.1 order)

1. **Data architecture & integrity** — schema/migrations from `docs/03-erd.md` +
   `docs/04-data-dictionary.md`, tenant scoping, idempotency, append-only audit.
2. **Auth & permissions** — per ADR-3: accounts, MFA, default-deny RBAC, org/site scoping,
   cross-tenant tests.
3. **Core workflows** — collection capture → submission → verification (accept/partial/reject)
   → transfers + downstream receipts → reconciliation.
4. **Reporting (M1–M7)** — governed views per `docs/09-kpi-definitions.md`, **synthetic golden
   tests**, CSV exports. (M8–M10 deferred; M11 framework only, unpublished.)
5. **Security & privacy hardening** — baseline controls, evidence handling, DSR/retention tooling.
6. **Usability** — wireframe-faithful screens, accessibility.
7. **GCP deployment preparation** — IaC + pipeline only; **no paid resources**.

Prioritisation rule: data integrity & tenant isolation → privacy/security →
collection/verification/transfer → reproducible reporting → usability → rewards/polish →
automation.

## Getting started (once application code exists)

```bash
cp .env.example .env     # placeholders only — see docs/security/secrets-management.md
pnpm install
docker compose up -d db  # local PostgreSQL
pnpm db:migrate
pnpm seed:synthetic      # synthetic fixtures only — never real personal data
pnpm dev                 # api :3000 + web :5173
```

*Bootstrap commands will appear here as they are implemented. The first platform-admin account
is created via an environment-gated, one-time bootstrap — no default credentials are shipped.*

## Repo layout

```
CRSA/
├── README.md              # This index
├── .env.example           # Placeholders only — never real credentials
├── docs/
│   ├── 01–12              # Phase 0 documentation set
│   ├── decisions/         # Approved ADRs (3, 9) — authoritative over 02 where they differ
│   ├── architecture/      # System architecture, GCP deployment
│   ├── security/          # Security baseline, secrets, backup & recovery
│   └── legal/             # 8 drafts — NOT legally approved (see README there)
├── prototype/             # Static HTML wireframe prototype (no build step)
└── assets/                # Diagrams and images referenced by the docs
```

## Working agreements

- **Small, reversible changes; meaningful commits; docs updated with code.**
- Never commit credentials — `.env.example` placeholders only; CI secret scan must stay green.
- Never delete code without a stated reason; never expose secrets; no deferred features
  presented as live; never publish M11 or present synthetic results as CRSA performance;
  legal drafts are never described as legally approved.
- Business-implication issues (billing, pricing, legal wording, vendor contracts) are
  **documented as decisions for the founder**, not decided unilaterally.

## Ownership & handover (risk R-02)

- Repository, cloud, storage, domain, email, monitoring and billing are to be under
  **SMKSXCVI/CRSA control** — the founder holds owner-level access plus a backup admin.
- ✅ **Repository of record:** [`smksxcvi/campus-rewards-sa`](https://github.com/smksxcvi/campus-rewards-sa)
  — history unified and pushed 2026-11-30; branch protection + PR workflow documented in
  [`docs/handover-and-repository.md`](docs/handover-and-repository.md). The pre-existing
  `feat/mvp-foundation` branch and PR #9 are preserved untouched (integration plan in
  [`docs/13-technical-audit.md`](docs/13-technical-audit.md) §12.1a). **No duplicate
  repositories.**

## Phase 0 exit criteria (brief §15)

- [x] Specification confirmed (scope, roles, workflows, exclusions) — [01](docs/01-discovery-brief.md)
- [x] Architecture decided, with trade-offs and hosting options — [02](docs/02-architecture.md)
- [x] Data model approved (ERD, data dictionary, classification, data flows) — [03](docs/03-erd.md) [04](docs/04-data-dictionary.md) [05](docs/05-data-classification.md) [06](docs/06-data-flow-diagrams.md)
- [x] Threat model and privacy review complete — [07](docs/07-threat-model.md) [08](docs/08-privacy-popia-review.md)
- [x] KPI definitions agreed — [09](docs/09-kpi-definitions.md)
- [x] UX prototype validated with CRSA — [prototype/](prototype/index.html)
- [x] Backlog with fixed acceptance criteria — [10](docs/10-mvp-backlog.md)
- [x] Risk register — [11](docs/11-risk-register.md)
- [x] MVP estimate — [12](docs/12-mvp-estimate.md)
