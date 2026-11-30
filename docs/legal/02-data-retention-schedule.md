# Data Retention Schedule (Draft)

> **DRAFT — NOT LEGALLY APPROVED.** Working draft for a qualified South African legal/privacy
> adviser to confirm under POPIA (storage limitation / further processing) and any sector rules.
> Retention periods below are **proposed engineering defaults**, not legal advice.
> Status: `pending-qualified-review`. Owner: founder + legal adviser. Last edit: November 2026.

---

## 1. Principles applied

1. Keep only what is necessary for the stated purpose (data minimisation).
2. Define a purpose and a period for every category before collection.
3. When the period ends: delete, or aggregate/anonymise beyond re-identification.
4. Audit evidence and financial-grade records may need longer retention than operational data —
   justify each exception explicitly.
5. Deletion must cover **backups too** (delete from live; age out of backups per backup
   retention in `docs/security/backup-and-recovery.md`).

## 2. Retention table (proposed defaults)

| # | Data category | Examples | Retention (default) | Trigger / basis | Disposal method |
|---|---|---|---|---|---|
| R1 | Account records (staff/admin) | name, email, role assignments | **Duration of engagement + 2 years** | audit accountability for actions taken while active | hard delete + audit anonymisation |
| R2 | Authentication/session records | password hash, MFA enrolment, refresh tokens | **Until account deletion + 90 days** | security incident window | hard delete |
| R3 | Login/security logs (non-audit) | IP, user agent, success/fail events | **12 months** | security monitoring | automated purge job |
| R4 | Collection operational records | material, weight/quantity, site, timestamp, submitter | **Programme period + 7 years** * | contractual/reporting obligations | hard delete or irreversible aggregation |
| R5 | Evidence files (photos, documents) | verification images | **Same as R4** | audit/verification defence | delete object + versioning expiry |
| R6 | Audit trail (`audit_event`) | who/what/when for mutations | **7 years** * | accountability, dispute resolution | append-only; purge by age after period |
| R7 | Transfers + downstream receipts | transfer records, receipts | **Same as R4** | reconciliation + commercial record | as R4 |
| R8 | Reconciliation/variance records | runs, exceptions, resolutions | **7 years** * | financial-grade record-keeping | as R4 |
| R9 | CSV exports (generated) | report extracts | **12 months** (files) — reports remain regenerable | working copies | delete file; regenerate on demand |
| R10 | DSR request records | requests, identity checks, outcomes | **3 years** after closure | accountability to regulator | hard delete |
| R11 | Breach/incident records | incident notes, assessments | **5 years** after closure | regulatory accountability | hard delete |
| R12 | Consent/notification records | consent receipts, notice versions | **Duration + 3 years** | proof of consent | hard delete |
| R13 | Marketing/optional comms data | preferences | **Until withdrawal + 12 months** | consent-based | hard delete |
| R14 | Backups (DB dumps, evidence copies) | per backup policy | **30 days daily / 12 months monthly** | recovery capability | automatic age-out |
| R15 | Synthetic/dev/staging data | seeds, fixtures | **Indefinite (non-production)** | no real personal data allowed | rebuild from seed |

\* **Adviser to confirm** the 7-year defaults against contractual, tax, institutional and
POPIA requirements. 7 years is an engineering placeholder reflecting common commercial
record-keeping practice — it is **not** a legal conclusion.

## 3. Suppression vs deletion

- **Suppression** (hiding small cells in reports, `< 10` persons) is a *reporting* control, not
  a retention rule — see `docs/09-kpi-definitions.md` and the privacy review.
- **Deletion** removes the underlying records per this schedule.
- Reports regenerated after source deletion will no longer contain the deleted data — expected
  behaviour, documented so users are not surprised.

## 4. Technical enforcement (to implement)

| Control | Where |
|---|---|
| `retention_rule` table + scheduled purge jobs (pg-boss) | `privacy` module |
| Soft-delete grace window (e.g. 30 days) before hard purge, with admin recovery | domain modules |
| Evidence object lifecycle rule (bucket age-out aligned to R5) | Cloud Storage |
| Purge runs produce an **audit event** (what was deleted, how many, by which rule) | `audit` module |
| A "retention run" report for the founder/adviser | reporting module |
| Holds: a DSR/legal hold **pauses** purge for affected records | `privacy` module |

## 5. Deletion request handling

Mapped to [`03-data-subject-request-procedure.md`](03-data-subject-request-procedure.md):

1. Verify identity (proportionate — no SA ID collection by default).
2. Check legal/contractual hold; document the decision.
3. Delete or anonymise live data per this schedule.
4. Age out backups naturally; do not re-inject deleted data on next restore **unless** the
   restore is older than the deletion — then re-apply the deletion marker after restore
   (deletion ledger). *Implementation note: keep a `deletion_marker` table for this purpose.*
5. Record completion in the DSR log.

## 6. Open questions for the adviser

1. Are the 7-year defaults appropriate for institutional records under the partner agreement?
2. Is a shorter period defensible for evidence photos given they may contain people/incidents?
3. Does any university/sector rule require longer retention (e.g. environmental reporting)?
4. What does POPIA require for retention of *consent* records specifically?
5. Should participants have a shorter default retention than institutional records?
6. PAIA implications of retention choices (see [`08-paia-and-data-rights-outline.md`](08-paia-and-data-rights-outline.md))?

---

*Working draft — not legal advice. Must be reviewed and approved by a qualified South African
legal/privacy adviser before implementation as policy.*
