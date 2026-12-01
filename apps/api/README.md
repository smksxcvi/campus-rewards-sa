# CRSA API (`apps/api`)

NestJS modular monolith. Modules: identity, organisations, sites, collections,
verification, transfers, reporting, rewards, audit, privacy.

## Run

```bash
cp ../../.env.example .env   # placeholders only
pnpm install                 # from repo root
pnpm db:migrate              # requires DATABASE_URL
pnpm db:seed:synthetic       # synthetic UP pilot data (dev only)
pnpm start:dev               # http://localhost:3000  (health: /healthz)
```

## Test

```bash
pnpm test                    # vitest (cross-tenant, golden chain, reporting, rewards)
```

## Database

PostgreSQL 16. Schema in `src/database/schema/`, migrations in `src/database/migrations/`.
Drizzle ORM. See `docs/03-erd.md` and `docs/04-data-dictionary.md`.

## Documentation

See the repository root `README.md` and `docs/` for architecture, security, privacy and
legal working drafts.
