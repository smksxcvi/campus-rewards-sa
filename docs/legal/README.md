# CRSA Legal Working Drafts

> ⚠️ **NONE OF THESE DOCUMENTS IS LEGALLY APPROVED.**
> They are working drafts prepared to give CRSA (SMKSXCVI (Pty) Ltd) a concrete starting
> point. They are **not legal advice**, do not create rights or obligations, and must be
> reviewed and approved by a **qualified South African legal/privacy adviser** before any
> is published, signed, or relied upon. The founder has confirmed no lawyer is engaged yet —
> engaging one before live personal information is collected is a **launch gate**, tracked in
> `docs/security/security-baseline.md` §4 and ADR-9 §6.

## Index

| # | Document | Status | Key open question |
|---|---|---|---|
| 01 | [`01-privacy-notice.md`](01-privacy-notice.md) | pending-qualified-review | lawful basis per processing activity |
| 02 | [`02-data-retention-schedule.md`](02-data-retention-schedule.md) | pending-qualified-review | confirm the proposed 7-year defaults |
| 03 | [`03-data-subject-request-procedure.md`](03-data-subject-request-procedure.md) | pending-qualified-review | statutory response deadline + prescribed format |
| 04 | [`04-data-breach-notification-plan.md`](04-data-breach-notification-plan.md) | pending-qualified-review | exact POPIA §22 threshold/content |
| 05 | [`05-controller-processor-agreements.md`](05-controller-processor-agreements.md) | pending-qualified-review | **role determination for partner institutions** (CRSA = operator or responsible party?) |
| 06 | [`06-participant-consent-and-acceptable-use.md`](06-participant-consent-and-acceptable-use.md) | pending-qualified-review | consent vs contract vs legitimate interest for core data |
| 07 | [`07-subprocessor-and-transfer-register.md`](07-subprocessor-and-transfer-register.md) | pending-qualified-review | §72 treatment of Google sub-processors and backup regions |
| 08 | [`08-paia-and-data-rights-outline.md`](08-paia-and-data-rights-outline.md) | pending-qualified-review | whether PAIA manual obligations currently apply |

## Ground rules for these drafts

1. **No claim of compliance.** Nothing here says CRSA is POPIA/PAIA compliant. Compliance
   requires the adviser's review, the Information Officer registration, and operational
   evidence (the security baseline + DSR tooling).
2. **No real data while drafts are pending.** Development and staging use synthetic data only;
   production personal data is gated on these drafts being approved
   (`docs/architecture/google-cloud-deployment.md` §7).
3. **Consistency required.** A change to one draft that affects another must update both in
   the same PR (e.g. retention periods vs privacy notice §7).
4. **Versioning.** Each document carries a status header and last-edited date; when approved,
   replace `pending-qualified-review` with the adviser's name/date and move the signed copy
   into the contract file (not into git if it contains signatures).
5. **The technical side is ready to implement** the operational parts (DSR table, retention
   purge jobs, consent receipts, suppression, breach workflow) — they are in the backlog
   (`docs/10-mvp-backlog.md`); legal wording is the blocker, not the code.

## Cross-references

- Roles/obligations context: `docs/08-privacy-popia-review.md`
- Data inventory feeding these drafts: `docs/04-data-dictionary.md`, `docs/05-data-classification.md`
- Suppression vs anonymity: `docs/09-kpi-definitions.md` (M6 note), `docs/08-privacy-popia-review.md`
- Security controls the drafts rely on: `docs/security/security-baseline.md`
- Risk framing: `docs/11-risk-register.md` (R-04 privacy/legal)
