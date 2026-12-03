# Google Cloud Deployment Guide

**Status:** Proposal for founder approval — **no billing activation, trial upgrade, or paid
deployment has been made or may be made without explicit founder approval.**
**Source:** [ADR-9 (hosting)](../decisions/ADR-9-hosting.md) · brief §8.2 (CRSA-owned accounts), §9.1, §12
**Companion:** [`system-architecture.md`](system-architecture.md) · [`../security/secrets-management.md`](../security/secrets-management.md) · [`../security/backup-and-recovery.md`](../security/backup-and-recovery.md)

---

## 1. What exists today vs what requires the founder

| Step | Who does it | Notes |
|---|---|---|
| Write IaC / Dockerfiles / deploy scripts (Terraform + Cloud Run config) | assistant | In repo, reviewed via PR |
| Create GCP organisation/project, enable billing, set budget alerts | **founder only** | Never delegated; credentials never shared |
| Create `crsa-dev` / `crsa-staging` / `crsa-prod` projects | **founder only** | |
| Grant IAM roles to founder + backup admin | **founder only** | Least-privilege service accounts for the app |
| Create Secret Manager secrets | **founder only** (values entered in console) | Repo holds placeholders only |
| Approve production deployment with real data | **founder only** | Blocked until privacy/security gates pass |

Nothing in this document has been executed. It is the plan to execute **after** approval.

## 2. Project & environment layout

```
GCP organisation (SMKSXCVI-owned)
├── crsa-dev        region: us-central1   data: synthetic only   cost: always-free tier
├── crsa-staging    region: us-central1   data: synthetic only   cost: ~$0–2 (scale to zero)
└── crsa-prod       region: africa-south1 data: real (gated)     cost: ~$13–19/month
```

- Three **separate projects** (not just separate namespaces) so IAM, budgets and secrets
  cannot cross over accidentally.
- Free-tier `e2-micro` is available **only** in `us-west1`, `us-central1`, `us-east1` —
  `africa-south1` is **not** free-tier (ADR-9 §3). Non-production therefore lives in the US
  and holds **synthetic data only** (also a POPIA §72 simplification).

## 3. Target production topology (ADR-9 Option B)

| GCP service | Config | Why |
|---|---|---|
| **Cloud Run** | single container (NestJS API + static web assets), `min-instances=0`, max 3, region `africa-south1` | Scales to zero between bursts; no servers to patch |
| **Cloud SQL for PostgreSQL** | `db-f1-micro`, single zone, private IP, automated daily backups, 10 GB SSD, deletion protection ON | Managed backups/patching/encryption |
| **Cloud Storage** | one private bucket per env, uniform access, no public objects, versioning on for `evidence/` | Evidence + CSV exports |
| **Secret Manager** | one secret per value (DB password, JWT signing key, session salt) | No secrets in source or images |
| **Cloud Logging / Monitoring** | structured JSON logs, uptime check on `/healthz`, error-rate alert, budget alert 50%/90% | Brief §9.2/§12 |
| **IAM** | app runs as a service account with only `cloudsql.client` + bucket objectAdmin on *its* bucket | Least privilege; no downloadable JSON keys (attached identity) |

Networking: Cloud Run → Cloud SQL via **private IP + Auth Proxy sidecar**; no public
database endpoint; bucket reachable only from within the project.

## 4. Cost estimate (monthly USD, pilot scale — list prices, Nov 2026)

| Environment | Composition | Est. USD/month |
|---|---|---|
| dev | always-free `e2-micro` + 30 GB disk (us-central1) | **$0** |
| staging | same VM, separate database — *or* scale-to-zero Cloud Run | **$0–2** |
| prod (recommended, Option B) | Cloud Run $2–8 + Cloud SQL `db-f1-micro` ~$7.70 + 10 GB ~$1.70 + Storage ~$0.30 + Secret Manager ~$0.60 | **≈ $13–19** |
| prod (Option A, single `e2-small` VM) | VM ~$13.50 + disk ~$2 + storage/secrets ~$1 + backups ~$1 | **≈ $17–20** |
| **First-year indicative total (Option B)** | | **≈ US$160–250** (+ one-off penetration test) |

**Founders' decision required:** enable billing / confirm trial credits, choose Option A or B,
set the monthly budget, decide whether to apply for Google for Startups credits.
Full analysis: [ADR-9 §5](../decisions/ADR-9-hosting.md).

## 5. Infrastructure as Code (to be written, not yet executed)

```
infra/
├── terraform/
│   ├── modules/
│   │   ├── project-factory/      # crsa-dev|staging|prod projects + APIs
│   │   ├── cloud-run-service/    # service, IAM, invoker, autoscaling
│   │   ├── cloud-sql-pg/         # instance, db, user, backups, private IP
│   │   ├── storage-bucket/       # evidence/export buckets, uniform access
│   │   └── secret-manager/       # secret shells (values entered by founder)
│   ├── envs/{dev,staging,prod}/  # one root per environment
│   └── backend.tf               # remote state bucket (created manually once)
└── scripts/
    ├── bootstrap-dev.sh          # local Docker Compose dev stack
    └── smoke-test.sh             # post-deploy health + auth smoke checks
```

- Terraform state lives in a **private, versioned GCS bucket** (bootstrap step the founder
  runs once).
- `terraform plan` runs in CI (read-only) for review; **`apply` on production requires a
  merged, approved PR and is a founder-approved action.**
- No service account key files: CI authenticates via Workload Identity Federation.

## 6. Deployment pipeline

```
PR ─▶ CI (lint, typecheck, unit+integration, cross-tenant tests, secret scan, build image)
  ─▶ merge to main ─▶ build + push image to Artifact Registry ─▶ deploy to STAGING (synthetic)
  ─▶ Playwright E2E + smoke gate ─▶ manual release approval ─▶ deploy to PRODUCTION
```

- Migrations run forward-only as a **release step before** new code goes live (expand →
  migrate → contract pattern).
- Rollback = redeploy previous image; for data issues = documented restore
  (see [`../security/backup-and-recovery.md`](../security/backup-and-recovery.md)).
- Production deploys are blocked in CI unless the environment's privacy/security gate flag
  is satisfied (tracked in the security acceptance checklist).

## 7. Security & privacy gates before production data

- [ ] Security acceptance checklist complete ([`../security/security-baseline.md`](../security/security-baseline.md))
- [ ] Cross-tenant isolation test suite green
- [ ] `.env.example` only in repo; secret scan clean; no credentials in git history
- [ ] Evidence bucket private; signed-URL expiry verified
- [ ] Backups configured **and a restore tested** end-to-end
- [ ] `docs/legal/` drafts reviewed with a qualified adviser for live-data launch
- [ ] Founder approves billing + production deployment explicitly

## 8. Local development (no cloud needed)

```bash
# prerequisites: Node 22 LTS, pnpm, Docker (for PostgreSQL only)
cp .env.example .env            # placeholders only
pnpm install
docker compose up -d db         # local PostgreSQL
pnpm db:migrate
pnpm db:seed                    # synthetic demo fixtures — never real personal data
pnpm dev                        # api :3000 + web :5173
```

Development uses **synthetic data only**, on the developer machine or the free-tier US VM.
Real university/student data is prohibited outside `crsa-prod`.

## 9. Open items for the founder (business decisions)

1. Enable (or confirm) GCP billing / trial credits.
2. Choose production option: **B (recommended, ≈$13–19/mo)** or A (≈$17–20/mo).
3. Set monthly budget + 50%/90% alerts.
4. Decide on applying for startup cloud credits.
5. Decide the fate of the existing Firebase project `campus-rewards-sa` (keep as prototype
   sandbox vs decommission) — documented in the technical audit; no action taken.
6. Confirm the production data-residency decision (`africa-south1`) with the privacy review.
