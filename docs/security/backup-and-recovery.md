# Backup and Recovery

**Status:** Requirement — backups must be configured **and a restore tested** before real
data is onboarded.
**Source:** brief §8.2/§9.1 (encrypted backups outside the main failure domain), §12
(RPO ≈ 24 h, RTO ≈ 2 business days), ADR-4, [ADR-9](../decisions/ADR-9-hosting.md)
**Companion:** [`security-baseline.md`](security-baseline.md) · [`../architecture/google-cloud-deployment.md`](../architecture/google-cloud-deployment.md)

---

## 1. Targets

| Metric | Target | Meaning |
|---|---|---|
| **RPO** | ≈ 24 hours | at most one day of transactions may be lost in a disaster |
| **RTO** | ≈ 2 business days | service restored within two working days |
| Scope | database **and** evidence files | both are required to reconstruct a collection record |

## 2. What is backed up

| Asset | Mechanism | Retention | Copy location |
|---|---|---|---|
| PostgreSQL (Cloud SQL) | automated daily backup (point-in-time-recovery window also enabled) | 7 days (configurable to 30) | same region as instance |
| Logical dump (`pg_dump` custom format) | nightly pg-boss/Cloud Scheduler job → GCS | 30 days daily, 12 monthly | **separate bucket, separate region from the DB** |
| Evidence files (Cloud Storage) | bucket versioning + (if needed) soft-delete | versioning keeps overwritten/deleted objects | dual-region or cross-region bucket |
| CSV exports | regenerate on demand from DB — *not* backed up | n/a | n/a |
| Audit table | included in DB backups (same transactional domain) | per retention policy | as DB |
| Secrets (Secret Manager) | versioned automatically; replication configured | version history | as configured |
| Terraform state | GCS bucket versioning | versioned | backend bucket |

**Design rule:** backups live **outside the main failure domain** (different region and
different bucket from the live data) — a compromised app or bucket credential must not be
able to destroy both copies.

## 3. Environments

| Environment | Backup expectation |
|---|---|
| development | none (synthetic data; rebuild from seed) |
| staging | none mandatory; weekly logical dump optional for restore *practice* |
| **production** | all of the above; **restore test is mandatory before launch and quarterly after** |

## 4. Encryption & access

- All backups encrypted at rest (Cloud SQL / GCS default encryption; add CMEK later if the
  privacy review requires it).
- Backup bucket: uniform access, no public access, IAM limited to the backup service account
  + platform admin; **no delete permission** for the application identity.
- If a client-side/transferable backup copy is taken for handover, it is encrypted with a
  passphrase held **only** by the founder (password manager + offline copy).

## 5. Restore procedures

### 5.1 Point-in-time DB restore (Cloud SQL)

1. Stop writes (scale Cloud Run to zero / block deploys).
2. Cloud SQL → create instance from backup or PITR timestamp (`gcloud sql instances restore`).
3. Verify row counts + latest `audit_event` timestamp match expectations.
4. Point the app at the restored instance (or promote it), redeploy.
5. Reconcile any transactions that occurred after the backup window (§5.3).
6. Document actual elapsed time against RTO.

### 5.2 Full disaster (region loss or account loss)

1. Provision `crsa-prod` equivalent in a target region from Terraform.
2. Restore latest logical dump to the new Cloud SQL instance.
3. Restore/replicate the evidence bucket (versioned objects).
4. Rotate secrets (they may have been exposed in the incident).
5. Run smoke tests + cross-tenant tests before reopening to users.
6. Post-incident: evaluate POPIA notification duties
   ([`../legal/04-data-breach-notification-plan.md`](../legal/04-data-breach-notification-plan.md)).

### 5.3 Reconciling writes after a backup

Backups are not continuous: transactions after the snapshot must be replayed or accepted as
lost (within RPO). The `audit_event` table + reconciliation module provide the trail to
identify the gap. **Unknown/missing data must be recorded as unknown — never silently zero**
(KPI rule, `docs/09-kpi-definitions.md`).

## 6. Testing schedule

| When | Test | Evidence |
|---|---|---|
| Before first real data | full restore into staging from production-equivalent dump, timed | dated restore note in this doc (append below) |
| Quarterly | PITR restore drill (latest backup → staging), timed | same |
| After every schema migration | confirm backup compatibility (migrations forward-only help here) | CI/release note |
| On demand | bucket object recovery (deleted file restored from versioning) | ops note |

**Restore drill template (copy per run):**

```
Date: ____  Operator: ____  Source backup: ____  Target: staging
Steps completed: ____  Actual RTO: ____  Data verified (counts/audit head): ____
Issues found: ____  Follow-up actions: ____
```

## 7. Roles

| Task | Who |
|---|---|
| Configure backups + run restore drills | implementer (with founder-approved access) |
| Approve retention changes | founder |
| Hold recovery access (second person) | founder-nominated backup admin |
| Verify backups are running (alert on failure) | monitoring alert → implementer + founder |

## 8. Known limitations (accepted for pilot)

- Single-zone Cloud SQL → brief regional outages are mitigated by PITR + dump, not by
  instant failover (cost trade-off, ADR-9).
- RTO of 2 business days assumes a human operator is available; automate further only if
  the pilot's availability target tightens.
- Free-tier non-production has **no** backups by design (synthetic data only).
