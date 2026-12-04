# Operations baseline

**Status:** implemented and locally verified; production provisioning is not done.
This is the operator-facing runbook for the API and web app. It records what exists
today, how to check it, and what still depends on founder-side infrastructure.

---

## 1. Service map

| Component | Local URL | Production target (proposal) |
|---|---|---|
| Web (React SPA) | `http://localhost:5173` | Cloud Run or static hosting + CDN |
| API (NestJS) | `http://localhost:3000` | Cloud Run, `africa-south1` |
| PostgreSQL | `localhost:5432/crsa` | Cloud SQL, private IP |
| Evidence store | `./.data/storage` (local driver) | Google Cloud Storage bucket |

The public site and the staff portal are one web build. There is no separate
public deployment.

---

## 2. Health and readiness

| Endpoint | Purpose | Behaviour |
|---|---|---|
| `GET /healthz` | Liveness | Answers `200` while the process can serve HTTP. Does not touch the database. |
| `GET /readyz` | Readiness | Runs `select 1`; returns `200` with `checks.database = "ok"` or `503` with `checks.database = "unavailable"`. |

Use `/healthz` for restart decisions and `/readyz` for load-balancer or deploy
gating. Both are public and contain no tenant data. Example:

```bash
curl -fsS http://localhost:3000/healthz
curl -fsS http://localhost:3000/readyz
```

The Docker API healthcheck currently uses `/healthz`; point orchestrator
readiness probes at `/readyz` instead.

---

## 3. Logging and correlation

- Every request gets an `x-request-id` response header. A caller-supplied ID is
  reused when it is 8–128 characters of `A-Z a-z 0-9 . _ -`; otherwise the API
  generates a UUID.
- One JSON access log line is written per request with `requestId`, `method`,
  `path` (no query string), `status`, `durationMs`, `time` and `level`.
- Audit rows record the same correlation ID and source IP, so an audit entry can
  be traced back to the access log line.
- The logger deliberately omits cookies, authorization headers, bodies and query
  strings. Do not add them.
- `LOG_FORMAT` and `LOG_LEVEL` exist in `.env.example`; the current access logger
  always emits JSON. Container platforms should collect stdout as structured logs.

Useful local check:

```bash
curl -i http://localhost:3000/healthz
# look for x-request-id, then search the API log for that ID
```

---

## 4. Configuration

Copy `.env.example` to `.env` for local work. Never commit `.env` or real values.

Required for any non-demo run:

| Variable | Notes |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string. |
| `JWT_SIGNING_KEY` | 64+ random characters; unique per environment. Also the fallback signing key for evidence URLs. |
| `CORS_ORIGINS` | Comma-separated browser origins allowed to call the API. |
| `MFA_ISSUER_NAME` | Label shown in authenticator apps. |
| `EVIDENCE_SIGNING_KEY` | HMAC key for signed evidence URLs. Set a separate value in production; development falls back to `JWT_SIGNING_KEY`. |
| `EVIDENCE_SCAN_SECRET` | Shared secret for the malware-scanner callback. Leave empty to disable the callback; production uploads stay `pending` until a scanner reports. |
| `EVIDENCE_SCAN_MODE` | `clean` or `pending`. Defaults to `clean` outside production and `pending` in production. |

Local demo only:

| Variable | Notes |
|---|---|
| `CRSA_DEMO_PASSWORD` | Minimum 16 characters. Required by the seed; never printed or committed. |
| `ALLOW_DEV_MFA_BYPASS` | Non-production convenience only. Production always enforces MFA for privileged roles. |

Storage and reporting:

| Variable | Notes |
|---|---|
| `STORAGE_LOCAL_DIR` | Local evidence directory; defaults to `./.data/storage`. |
| `EVIDENCE_URL_TTL_SECONDS` | Signed evidence URL lifetime; defaults to 300 seconds. |
| `JOB_QUEUE_ENABLED` | Enables scheduled jobs such as retention. |

The evidence store is currently the local filesystem driver. The GCS driver and
the `STORAGE_DRIVER`/`GCS_*` variables are planned but not wired; do not assume
object storage is active in production yet. `REPORTING_TIMEZONE` and
`SUPPRESSION_THRESHOLD` are documented intentions in `.env.example` and are not
read by the current code.

Production secrets belong in Google Secret Manager. See
`docs/security/secrets-management.md`.

---

## 5. Database lifecycle

```bash
pnpm db:migrate          # apply pending SQL migrations
pnpm db:seed             # idempotent synthetic demo data (requires CRSA_DEMO_PASSWORD)
pnpm db:demo:reset       # DESTRUCTIVE local reset: truncate + reseed
```

Safety rules:

- `db:demo:reset` refuses to run when `NODE_ENV=production` or when the database
  host is not local. It preserves migration history.
- The seed is idempotent: re-running repairs missing child rows rather than
  duplicating events or transfers. Safe for demos.
- The API container runs `node dist/database/migrate.js` before `node dist/main.js`,
  so a fresh database becomes usable without a separate migration job.
- `0007_append_only.sql` revokes `UPDATE/DELETE/TRUNCATE` from the `crsa_app`
  role. It is a no-op until that role exists and the app connects as it. Current
  local connections use the `crsa` owner role.

---

## 6. Demo reset and smoke test

```bash
# With API (:3000) and web (:5173) running:
CRSA_DEMO_PASSWORD="..." pnpm db:demo:reset
CRSA_DEMO_PASSWORD="..." pnpm smoke
SMOKE_WRITE=1 CRSA_DEMO_PASSWORD="..." pnpm smoke   # adds one real enquiry row
```

- The smoke suite is read-only by default. It signs in as all six roles, checks
  dashboards, reports, collections, evidence, verification, transfers, finance
  write denial, admin scoping and cross-tenant guards, and checks the public SPA
  routes.
- `SMOKE_WRITE=1` submits one public enquiry through the real endpoint. Reset the
  demo database afterwards to remove it.
- Login is throttled at 10 attempts per minute. Repeated smoke runs can return
  `429`; restarting the API clears the in-memory throttler.
- The smoke suite requires `SMOKE_PASSWORD` or `CRSA_DEMO_PASSWORD`.

---

## 7. Backup and retention

- Backup policy, RPO/RTO and the restore drill are documented in
  `docs/security/backup-and-recovery.md`. A restore has **not** been tested
  against real production infrastructure.
- The retention job is implemented and scheduled; it is safe to re-run and is
  audited. Rules must be configured before it deletes anything.
- Audit events, status history, corrections and reward ledger entries are
  intended to be append-only. Database-level enforcement depends on the
  `crsa_app` role described above.

---

## 8. Incident basics

1. Check `/healthz`, then `/readyz`.
2. If readiness fails, verify the database is reachable and migrations are applied.
3. Collect the failing `x-request-id` and matching JSON log line.
4. For suspected credential compromise, disable the account in Administration and
   revoke sessions (role/status changes already revoke sessions).
5. For a bad deploy, roll back the container image; migrations are forward-only,
   so restore from backup if a migration must be undone.
6. Record the incident and any data impact; privacy incidents may trigger the
   POPIA notification process.

---

## 9. Known operational limits

- Docker/Podman are not installed on the current development machine, so the
  images and compose stack have **not** been built or run locally.
- No production hosting, domain, TLS, email, monitoring, alerting or uptime
  checks are provisioned.
- No independent penetration test or legal/POPIA approval has been completed.
- The app connects as the database owner locally; the append-only role split is
  not active until `crsa_app` is created and configured.
- Demo data is synthetic. Never present seeded M1–M7 figures as real CRSA impact.
