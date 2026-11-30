# ADR-9: Hosting — Google Cloud Platform

**Status:** Approved by founder (SMKSXCVI Product Owner)
**Decided:** November 2026 · **Supersedes:** Phase 0 `docs/02-architecture.md` ADR-9 (which compared five options and deferred the decision)
**Related:** `docs/architecture/system-architecture.md`, `docs/architecture/google-cloud-deployment.md`, `docs/security/secrets-management.md`, `docs/security/backup-and-recovery.md`

---

## 1. Context

CRSA needs production hosting that satisfies the production brief's hard requirements:

- Resources owned and controlled by **SMKSXCVI/CRSA**, never a developer-owned account (risk R-02).
- Separate development, staging and production environments.
- Encrypted backups outside the main failure domain, RPO ≈ 24 h / RTO ≈ 2 business days.
- PostgreSQL for structured transactions, private object storage for evidence.
- POPIA §72 consideration: hosting location matters for any personal information.
- Startup-level cost discipline: free tier and credits are attractive; paid infrastructure requires founder approval.

## 2. Decision

**Google Cloud Platform (GCP) is the preferred cloud provider**, chosen for its free-tier and
startup-credit opportunities.

Additional approved constraints:

1. **Investigate the most economical suitable architecture first** — this document.
2. **Consider `africa-south1` (Johannesburg) for live production.**
3. **Free-tier VMs are region-restricted** — investigate rather than assume (see §3).
4. A free-tier US server may be used **only for development or synthetic-data testing**, subject
   to security and data-transfer review.
5. **No real university or student information may be placed on an unsuitable free-tier server.**
6. Development, staging and production stay separate.
7. Managed services preferred **where their cost is justified**.
8. No unnecessary microservices or infrastructure — the modular monolith stands.
9. **No paid resources, billing activation, trial upgrade or production deployment without
   explicit founder approval.**

## 3. Free-tier investigation (findings)

Sourced from Google Cloud free-tier documentation and regional pricing pages, November 2026:

| Finding | Detail |
|---|---|
| **Always-free VM is region-locked** | The free `e2-micro` VM (1 instance's worth of hours per month, combined across regions) is available **only in `us-west1` (Oregon), `us-central1` (Iowa), `us-east1` (South Carolina)**. |
| **Johannesburg does NOT qualify** | `africa-south1` is **not** an always-free region. An `e2-micro` there is billed at ≈ **$0.0092/h ≈ $6.72/month**. |
| Free disk allowance | 30 GB-months standard persistent disk — again only in the three US regions. |
| Free egress | 1 GB/month outbound from North America (excludes China/Australia). Not useful for serving South African users. |
| Trial credits | **$300 credit for 90 days** on a new account (usage-based, expires). Activating/upgrading billing is a **founder decision** — do not assume it is done. |
| Johannesburg region status | `africa-south1` is a fully launched region offering Compute Engine, Cloud SQL, Cloud Storage, Secret Manager and related services (verified against region availability pages). |

**Conclusion:** free-tier hosting for production in Johannesburg is **not possible**. The honest
choice is either (a) paid `africa-south1` production, or (b) free US hosting for *non-production
only*. Real student/university data on the free US tier is **prohibited** by decision §2.5 and
would also raise a POPIA §72 cross-border question.

## 4. Proposed architecture (modular monolith on GCP)

Consistent with the approved modular monolith and the component list in the brief:

```
                    ┌─────────────────────────────────────────────┐
   Browser (PWA) ──▶│  Cloud Run  — web app + documented REST API │  ← container, scales to zero
   (desktop/tablet/ │  (single service = modular monolith)        │
    mobile browser) └───────────────┬─────────────────────────────┘
                                    │ private IP / Cloud SQL Auth Proxy (no public DB)
                    ┌───────────────▼───────────────┐
                    │ Cloud SQL for PostgreSQL       │  ← managed backups, encryption at rest
                    │ (single zone, smallest tier)  │
                    └───────────────────────────────┘
                    ┌───────────────────────────────┐
                    │ Cloud Storage (private bucket)│  ← evidence + exports, expiring signed URLs
                    └───────────────────────────────┘
                    ┌───────────────────────────────┐
                    │ Google Secret Manager         │  ← app secrets, no JSON key files
                    └───────────────────────────────┘
                    ┌───────────────────────────────┐
                    │ Cloud Logging + Monitoring    │  ← logs, uptime checks, alerting, billing alerts
                    └───────────────────────────────┘
```

Component mapping to the brief's anticipated stack:

| Brief component | GCP service | Notes |
|---|---|---|
| Responsive web app / PWA | Static assets via Cloud Run (or Cloud CDN later) | No native app in MVP |
| Backend + documented API | Cloud Run container, single service | Modular monolith; no microservices |
| PostgreSQL | Cloud SQL for PostgreSQL, single zone | Smallest justified tier; private IP |
| Private object storage | Cloud Storage bucket, uniform access, no public objects | Evidence + exports; signed URLs only |
| Reporting via governed views | Views inside the same Cloud SQL database | No warehouse in MVP |
| Monitoring, logging, backups | Cloud Logging, Monitoring, Cloud SQL automated backups + Cloud Storage | See `backup-and-recovery.md` |
| Secrets | Google Secret Manager | No committed secrets, no downloadable JSON keys |

### Environment separation

| Environment | Purpose | Data | Proposed placement |
|---|---|---|---|
| **development** | Day-to-day building | **Synthetic only** | Free-tier `e2-micro` in `us-central1`, Docker Compose (app + PostgreSQL), or laptop |
| **staging** | Pre-release verification, restore tests, pen-test target | **Synthetic only** | Same free-tier VM with a separate database, *or* a Cloud Run service that scales to zero |
| **production** | Live pilot | Real data (once privacy checks pass) | **`africa-south1` (Johannesburg)** — paid, founder-approved |

> **Free-tier caveat:** the always-free allowance covers **one** `e2-micro`'s worth of hours
> across all three US regions combined. Two always-free VMs are not free. Plan one shared
> non-production VM (separate databases/schemas per environment) or accept a few dollars/month.

## 5. Cost estimation (monthly, USD, pilot scale)

All figures are on-demand list prices for the smallest suitable tiers, November 2026, rounded.
They are **estimates for a business decision**, not a quote; use the GCP pricing calculator to
confirm before enabling billing.

### Option A — Cheapest production: single VM in Johannesburg

| Item | Region | Est. USD/month |
|---|---|---|
| `e2-small` VM (2 vCPU shared, 2 GB) running app + PostgreSQL in containers | africa-south1 | ~$13.50 |
| 20 GB balanced persistent disk | africa-south1 | ~$2.00 |
| Cloud Storage — evidence/exports, ~10 GB | africa-south1 | ~$0.30 |
| Secret Manager — ~10 secrets | global | ~$0.60 |
| Cloud Logging/Monitoring | global | ~$0 (within free-tier volumes at pilot scale) |
| Backups to Cloud Storage | africa-south1 | ~$1.00 |
| **Total** | | **≈ $17–20** |

*Trade-offs:* lowest cost, everything in one place — but **you** patch the OS, manage PostgreSQL
backups/restore tests, and there is no automatic failover. Single point of failure. Acceptable
for a small pilot only with the documented restore procedure actually being run.

### Option B — Managed, recommended: Cloud Run + Cloud SQL (Johannesburg)

| Item | Region | Est. USD/month |
|---|---|---|
| Cloud Run (min-instances = 0, request-based) | africa-south1 | ~$2–8 |
| Cloud SQL `db-f1-micro` PostgreSQL, single zone | africa-south1 | ~$7.70 |
| Cloud SQL 10 GB SSD storage | africa-south1 | ~$1.70 |
| Cloud Storage — evidence/exports, ~10 GB | africa-south1 | ~$0.30 |
| Secret Manager — ~10 secrets | global | ~$0.60 |
| Cloud Logging/Monitoring | global | ~$0 (pilot volumes) |
| **Total** | | **≈ $13–19** |

*Trade-offs:* managed database backups, patching and encryption handled by Google; scale-to-zero
keeps cost low; slightly more moving parts than one VM (build pipeline, Cloud SQL Auth Proxy).
**Recommended** — managed services where their cost is justified (it is: within ~$2 of Option A
while removing the riskiest manual operations).

> Cloud Run can also serve the same container at **staging** with a separate service name and
> database, typically for **$0–2/month** when scaled to zero between releases.

### Option C — Lowest possible: everything on the free tier (non-production only)

| Item | Region | Est. USD/month |
|---|---|---|
| `e2-micro` (always free, one instance's hours) with app + PostgreSQL in Docker | us-central1 | **$0** |
| 30 GB standard disk (free allowance) | us-central1 | **$0** |

*Constraints:* 0.25 vCPU / 1 GB RAM shared — workable for synthetic data and light testing, but
tight for PostgreSQL + app together (set a memory cap and keep datasets small). **US residency →
cross-border → synthetic data only, never real student/university data.** Free egress (1 GB/month
from North America) means it must not be used to serve real users.

### Summary for the founder

| Scenario | Monthly (USD) | Data allowed |
|---|---|---|
| Development + staging on free tier (one VM) | **$0** | Synthetic only |
| Production Option B (Cloud Run + Cloud SQL, Johannesburg) — *recommended* | **≈ $13–19** | Real data after privacy checks |
| Production Option A (single VM, Johannesburg) | **≈ $17–20** | Real data after privacy checks |
| Staging as a scale-to-zero Cloud Run service | ≈ $0–2 | Synthetic only |
| One-off: independent penetration test | one-off (noted in `12-mvp-estimate.md`) | — |

**Indicative first-year total: roughly US$160–250** for production hosting, excluding the
penetration test and any support retainer. In ZAR this is modest, but it is a recurring cost —
**founder decision required before billing is enabled.**

### Cost-control levers (no approval needed to plan, approval needed to apply)

1. `e2-micro` free tier for all non-production work.
2. Cloud Run scale-to-zero (`min-instances = 0`) outside business hours.
3. Cloud SQL smallest tier; **stop** the staging instance when unused (storage charge continues,
   compute stops) if staging moves to Cloud SQL.
4. Budget alert at 50% / 90% of a set monthly budget (required before billing is enabled).
5. Log retention shortened (e.g. 30 days) — logs are a common hidden cost.
6. **Google for Startups / cloud credit programmes** — potentially significant credits for an
   eligible SA startup. *Business decision:* applying requires founder information; not done
   automatically.

## 6. Constraints and approval gates

- [ ] Founder approves enabling billing (or confirms an existing trial/credit situation).
- [ ] Founder chooses production option (A or B above) and confirms monthly budget.
- [ ] Founder decides whether to apply for startup credits.
- [ ] Production deployment is **blocked** until: privacy/legal checks for live data are done
      (`docs/legal/`), and the security baseline is implemented.
- [ ] No production personal data in development or staging — enforced by configuration and by
      the rule that non-production databases are seeded with synthetic data only.
- [ ] Service accounts use **least privilege**; prefer attached service identities / workload
      identity over downloadable JSON key files (see `docs/security/secrets-management.md`).

## 7. Consequences

**Positive:** no vendor lock-in beyond ordinary managed-service usage (container + standard
PostgreSQL + S3-compatible patterns remain portable); data can stay in South Africa for
production; clear cost ceiling; free tier removes friction for development.

**Negative/accepted:** production is never free; free-tier development cannot hold real data;
Cloud Run/Cloud SQL require a build pipeline and proxy configuration rather than a bare VM;
Johannesburg region prices are slightly above US region prices (the price of data residency).

**Rejected alternatives:** (a) *free-tier US production* — rejected: POPIA §72 exposure,
prohibited for real data, and 1 GB egress; (b) *Firebase/other supplier-owned backend as the
system of record* — rejected: conflicts with the PostgreSQL/system-of-record decision and the
supplier-independence requirement (see §8); (c) *Kubernetes* — rejected: unnecessary
microservices/infrastructure at pilot scale.

## 8. Firebase project status

**Founder decision (2026-11): retain as a labelled prototype sandbox.** Rules:
- Non-production only; synthetic data only; clearly labelled as a demo if shown.
- Not connected to, or relied on by, the MVP (PostgreSQL is the system of record).
- The founder performs the console verification (security rules, auth users, billing tier —
  audit finding S-1) and any eventual decommissioning; no action is taken by the
  implementation assistant.

## 9. Manual steps only the founder can do

| # | Action | Where the result is stored |
|---|---|---|
| 1 | Decide/enable GCP billing (or confirm trial credits) | GCP console — never in the repo |
| 2 | Create the GCP project(s): `crsa-dev`, `crsa-staging`, `crsa-prod` | GCP console |
| 3 | Grant founder + backup admin `Owner`/`Editor` on each project | GCP IAM |
| 4 | Create the Cloud SQL instance and Cloud Storage bucket (production) | GCP console |
| 5 | Create secrets in Secret Manager | GCP console — values never leave it |
| 6 | Set budget alerts (50% / 90%) | GCP Billing budget |

No passwords, API keys, private keys or recovery codes are generated, requested, stored or
committed by this project. Placeholders only appear in `.env.example`.
