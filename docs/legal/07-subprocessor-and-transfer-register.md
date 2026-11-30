# Subprocessor and Cross-Border Transfer Register (Draft)

> **DRAFT — NOT LEGALLY APPROVED.** Working register for a qualified South African
> legal/privacy adviser to validate against POPIA §72 (transfers of personal information
> outside South Africa) and the partner agreements.
> Status: `pending-qualified-review`. Owner: founder (approves additions) + implementer
> (maintains). Last edit: November 2026.

---

## 1. Purpose

A single, current list of every third party that touches personal information in CRSA, where
they are, under what agreement, and what the cross-border position is. Required by the privacy
notice, the partner agreement and POPIA §72 accountability.

**Rule:** no new subprocessor/processor is added without (a) a row here, (b) founder approval,
(c) a §72 check if non-SA, (d) an entry in [`05-controller-processor-agreements.md`](05-controller-processor-agreements.md).

## 2. Register

| # | Party | Service | Data processed | Hosting location | SA region? | Agreement in place | §72 position | Status |
|---|---|---|---|---|---|---|---|---|
| 1 | **Google Cloud** (ADR-9) | Cloud Run (app), Cloud SQL (DB), Cloud Storage (evidence), Secret Manager, Logging | all production data | **africa-south1 (Johannesburg)** for `crsa-prod` | ✅ in-country | GCP terms + DPA (to be executed with billing setup) | in-country → §72 not triggered for prod | pending founder billing decision |
| 2 | Google Cloud (same) | `e2-micro` free tier for dev/staging | **synthetic data only** | us-central1 (Iowa) USA | ❌ | same | N/A — no real personal information by policy (enforced: synthetic seeding only) | policy-approved |
| 3 | *Email delivery (invitations, resets, DSR replies)* | transactional email | name, email, token | *TBD — candidate: Postmark/SendGrid/Resend* | ❌ likely | **not yet selected** | requires §72 assessment + DPA before use | **not selected — do not use yet** |
| 4 | *Error monitoring (e.g. Sentry)* | exception tracking | error context (must be PII-scrubbed) | *TBD* | ❌ likely | **not yet selected** | §72 assessment; configure PII scrubbing first | **not selected — do not use yet** |
| 5 | *DNS/domain registrar + CDN (later)* | domain, TLS | none/low | *TBD* | — | TBD | assess if logs hold personal data | not selected |

**Unknowns are marked "not selected" deliberately — no vendor is used until this row is
completed and approved.** *Placeholder rows are not approvals.*

## 3. §72 cross-border assessment template (per non-SA party)

Complete before enabling a non-SA processor for real personal information:

```
Party / service: ____
Data transferred (categories + volume): ____
Purpose of transfer: ____
Destination country + adequacy position under POPIA §72(1): ____
Binding contractual measures used (§72(1)(a) or (b)): ____
  - [ ] contract with the recipient imposing adequate protection
  - [ ] binding corporate rules / other recognised instrument (if applicable)
  - [ ] data subject consent after being informed of risks (if relied upon)
Residual risks + mitigations: ____
Approved by (founder): ____  Date: ____  Reviewed by adviser: ____
Review date: ____
```

## 4. Standing policy decisions (draft — adviser to confirm)

1. **Production data stays in South Africa** (`africa-south1`) wherever the service offers it.
2. **Non-production never holds real personal information** (synthetic only) — this converts
   the free-tier US hosting question from a §72 problem into a policy control.
3. Email/error-monitoring vendors are **deliberately unselected** until their rows are
   completed; interim invitations/resets during early testing use synthetic addresses only.
4. Any transfer of **evidence files** abroad requires the same §72 assessment even for
   short-lived processing (e.g. a future image-scanning service).
5. The register is reviewed **quarterly** and whenever a vendor, region or contract changes;
   partner institutions may request it (contractual transparency).

## 5. Where personal information lives (summary map)

| Data | Location (production) | Cross-border? |
|---|---|---|
| Accounts, collections, transfers, audit | Cloud SQL, `africa-south1` | No |
| Evidence files | Cloud Storage bucket, `africa-south1` | No |
| Secrets | Secret Manager (values; project in `africa-south1`) | No (managed service; confirm Google's sub-processing position with adviser) |
| Logs/metrics | Cloud Logging/Monitoring (project region) | Confirm retention region with adviser |
| Backups | DB backup same region + dump bucket **different region** (see [`../security/backup-and-recovery.md`](../security/backup-and-recovery.md)) | Confirm whether the second region is in SA; **adviser to confirm §72 treatment of backup copies** |

## 6. Open questions for the adviser

1. Confirm §72 treatment of Google's own sub-processors under its standard terms.
2. Preferred email vendor under POPIA (and whether any SA-resident option is preferable).
3. Whether backup copies in a second region (possibly outside SA) need a §72 mechanism —
   and which second region to choose if SA-only.
4. Whether error monitoring can be self-hosted to avoid a transfer entirely.

---

*Working draft — not legal advice. Entries marked "TBD/not selected" are not approvals to
process real personal information with those parties.*
