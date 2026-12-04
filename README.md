# Campus Rewards SA (CRSA)

**South Africa's digital sustainability infrastructure for higher education.**

CRSA helps universities measure, incentivise and report on campus recycling.
Students deposit recyclables, staff verify and weigh them, material is tracked
through to recovery partners, and everyone gets honest, stage-labelled reporting.

> Tagline: *Making recycling rewarding. Making impact measurable.*

**Owner:** SMKSXCVI (Pty) Ltd · **Pilot:** University of Pretoria (not offcial)
**Repository:** https://github.com/smksxcvi/campus-rewards-sa

---

## What's been built

A working, tested software platform — not just designs:

- **Backend** (`apps/api`): a NestJS API with 28 database tables covering
  organisations, sites, users, materials, collection events, transfers, receipts,
  reconciliation, recovery confirmations, rewards, audit log, privacy requests and
  public enquiries.
- **Frontend** (`apps/web`): a React web app - public marketing site and information
  pages, staff sign-in, six role-specific dashboards, collection capture, CSV import,
  verification queue, transfers, reports and a scoped administration screen.
- **Tests**: 35 automated tests (cross-tenant security, admin scoping, public enquiries,
  full chain-of-custody golden scenario, reporting metrics, rewards) plus a 114-check
  role smoke test (`pnpm smoke`) covering every seeded account, all seven report
  metrics, evidence, transfers and the public/staff routes.
- **Documentation** (`docs/`): architecture, security, privacy, legal drafts,
  KPI definitions, backlog, risk register, cost estimate.

## Where things are

| Folder | What's in it |
|---|---|
| `apps/api` | The backend API (NestJS + PostgreSQL) |
| `apps/web` | The web app (React) |
| `packages/shared` | Shared types and schemas |
| `docs` | All documentation (start with `docs/README.md`) |
| `prototype` | Clickable wireframe screens (design reference) |
| `infra` | Local dev setup (Docker) + deployment proposal (nothing paid yet) |

## Run it locally (for developers)

```bash
cp .env.example .env          # replace local-only placeholders before starting
pnpm install
docker compose -f infra/docker-compose.yml up -d   # or a local PostgreSQL
pnpm db:migrate
CRSA_DEMO_PASSWORD="choose-a-unique-local-password" pnpm db:seed:synthetic  # local demo accounts
pnpm dev                           # api :3000 + web :5173
```

To rebuild the demo database from scratch (development only, refuses production):
`pnpm db:demo:reset`.

With the API and web running, `pnpm smoke` signs in as all six roles and checks
each dashboard summary and all seven report metrics.

Set `CRSA_DEMO_PASSWORD` to a unique local-only password when seeding. The seed never prints it.

Demo staff accounts (one per role): `platform.admin@crsa.invalid`, `up.admin@crsa.invalid`,
`collector@crsa.invalid`, `verifier@crsa.invalid`, `transfers@crsa.invalid`,
`finance@crsa.invalid`. The public site is at `/`; staff sign-in is at `/login`.

## Key decisions (already made)

- **Hosting:** Google Cloud Platform — Johannesburg region for production data,
  free tier for development (synthetic data only). No paid resources enabled yet.
- **Authentication:** built-in (Argon2id passwords, multi-factor for admins).
  No external identity provider in the MVP.
- **Stack:** TypeScript (NestJS + React + PostgreSQL + Drizzle). One language
  end to end.
- **Data ownership:** SMKSXCVI controls the code, database, hosting and backups.
  No supplier lock-in.

## What's still to do

- Student portal (needs participant authentication first)
- Sponsor, recycler and auditor portals
- Full sub-pages and a dedicated verification-detail screen
- Privacy request and consent staff UI (backend endpoints exist)
- Security acceptance checklist + independent penetration test
- Production deployment (founder approval required for billing)
- EPR report builder

Full backlog: `docs/10-mvp-backlog.md`. Founder decisions: `docs/14-brief-delta-and-plan.md`.

## Important notes

- **No real personal data has been loaded.** Development and staging use synthetic
  data only. Production data requires the privacy/security gates to be signed off.
- **Legal documents are drafts**, not legally approved. A qualified South African
  legal/privacy adviser must review them before live data is collected.
  See `docs/legal/README.md`.
- **No billing, paid hosting, or production deployment** has been activated.
  These require explicit founder approval.
- Credentials are never committed. `.env.example` contains placeholders only.

## Ownership and handover

Everything is under SMKSXCVI control: repository, cloud, storage, domain, email,
monitoring and billing. The founder holds owner-level access plus a backup admin.
Handover package status: `docs/handover-and-repository.md`.

---

*Built incrementally with small, reversible changes, docs maintained alongside code,
and meaningful commits. See the commit history for the full trail.*
