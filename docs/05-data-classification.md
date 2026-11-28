# 05 — Data Classification Inventory

**Project:** CRSA · **Phase:** 0 · **Source:** Brief §5.3 (data classification), §9.1 (controls), §10 (privacy)
**Status:** Proposed — every field in `04-data-dictionary.md` is assigned a class below.

## 1. Classes and default handling (brief §5.3)

| Class | Definition | Default handling |
|---|---|---|
| **Public** | Public material definitions, public methodology summaries, published aggregate impact reports approved for release. | May be published after approval. No personal or partner-confidential fields. |
| **Internal** | Operational guides, non-sensitive site configuration, internal dashboards. | Authenticated access; not publicly indexed. |
| **Confidential** | Commercial rates, partner-specific reports, transfer disputes, unreleased performance data. | Least privilege, tenant scope, controlled exports, access logging. |
| **Restricted** (personal / security) | Contact details, account recovery data, authentication logs, privacy requests, security incidents, raw user-level activity. | Strict role restrictions, minimal retention, encrypted storage/transfer, no routine analytics export, incident access audited. |

## 2. Inventory by field/table

### Public
| Data | Notes |
|---|---|
| `material_version` display labels, families, accepted/rejected forms, standard units | Catalogue is shareable; approval_status gates publication. |
| Methodology summaries and approved impact factor **citations** (not partner-scoped values). | |
| Published aggregate impact reports **after disclosure review** | Remove personal + confidential partner data; suppress low-count groups that could be re-identified (§6.3). |

### Internal
| Data | Notes |
|---|---|
| `site` name, `site_code`, `site_type`, coarse location | Authenticated; not indexed. |
| Non-sensitive `programme` config, dashboard definitions, report definitions (before release). | |
| Operational guides, status transition tables, KPI definitions. | |

### Confidential
| Data | Notes |
|---|---|
| `transfer` commercial fields: declared quantities, proof references, disputes. | Sender/receiver scoped — no unrelated partner sees them (§6.3). |
| `receipt_confirmation` and `reconciliation_exception` records. | Partner-specific. |
| Partner-specific reports and `report_export` files. | Export permission + logging + expiry. |
| Unreleased performance data, programme economics/cost data (§6.1). | |
| `audit_event.before_after` values with operational detail. | Readable by authorised auditors only. |
| Contract/programme references, buyer/receiver, material price/transaction value (§5.2 commercial). | Restrict commercial fields from unrelated partners. |

### Restricted (personal / security)
| Data | Notes |
|---|---|
| `user_account.contact_email`, `password_hash`, `auth_subject`, MFA enrolment, invitation tokens. | Never in reporting views or exports. |
| Authentication and session logs, `audit_event.source_ip`, failed-login records. | Retention-limited; incident access audited. |
| `privacy_request` records and identity-verification status. | Strict role restriction. |
| `consent_record` (purpose, state, timestamps). | |
| `participant_profile` (Phase 2): pseudonymous ref, contact preference, privacy preferences. | No national ID/DOB by default. |
| `evidence_attachment` files (may incidentally contain visual data) — classified `internal` by default, `restricted` where they could identify people. | Photos of materials/loads only; EXIF stripped. |
| Security incidents, breach records, subprocessor assessments. | |

## 3. Handling rules by class

| Control | Public | Internal | Confidential | Restricted |
|---|---|---|---|---|
| Encryption in transit (TLS ≥ 1.2) | ✅ | ✅ | ✅ | ✅ |
| Encryption at rest | — | ✅ (disk) | ✅ (managed keys) | ✅ (managed keys, key rotation planned) |
| Server-side authz check | public read | ✅ | ✅ | ✅ + role restriction |
| Tenant (`org_id`) scoping | n/a | ✅ where tenant-owned | ✅ | ✅ |
| Included in analytics exports | ✅ | ✅ | ❌ by default | ❌ never |
| Included in CSV exports | ✅ | scoped | ✅ scoped + logged | ❌ (except DSR workflow output) |
| Audit on access | — | on change | ✅ read + change | ✅ read + change, reviewed |
| Retention | per approval | standard | per contract | **minimal** + documented |
| Log lines | ✅ | ✅ | IDs only, no values | ❌ never logged |

## 4. Rules that cut across classes

1. **Personal data never travels in analytics exports** — identifiable account/contact
   data stays behind a separate access boundary from material transactions and reporting
   datasets (§10.3).
2. **Pseudonymous ≠ anonymous** — before any aggregate release, assess whether a
   recipient could re-identify people by combining data with other information (§10.3).
3. **Small-cohort suppression** — default threshold of fewer than 10 people is a starting
   control, agreed after a re-identification risk review, not a guarantee of anonymity.
4. **Export scope** — every export is permission-checked, row/field scoped by tenant +
   date range, logged, and re-authenticated for bulk sizes (§3.1, §13).
5. **No PII in**: log lines, report labels, QR payloads, URLs, filenames, analytics
   events, error messages (§10.2).
6. **Change of class** requires review — e.g. publishing a report re-classifies it from
   Confidential to Public only after a disclosure review (§6.3).

## 5. Retention baseline (to be confirmed with CRSA legal)

| Category | Proposed baseline | Exception |
|---|---|---|
| Operational transactions (`collection_event`, transfers, receipts) | Contract term + 3 years | Dispute/legal hold |
| `audit_event` | 3 years | Security incidents: longer, per investigation |
| Evidence attachments | Per `retention_date`, default 1 year | Legal hold |
| Auth logs / source IPs | 90 days | Incident investigation |
| Privacy requests | 3 years from closure | Regulator correspondence |
| Consent records | Life of consent + 2 years | Withdrawal disputes |
| Backups | 30 days rolling (daily) + monthly snapshot 12 months | Restore testing |
| Exports (`report_export` files) | 7 days (link expiry), metadata 1 year | Contractual audit |

> Retention periods are **proposed engineering defaults** — CRSA's legal/privacy adviser
> confirms them before live personal information is collected (brief §10.1).

## 6. Classification of future data products (§6.3 boundary reminder)

| Customer | Product | Boundary |
|---|---|---|
| University/institution | Site & programme dashboard, verified flows, trends, exceptions, exports | Own institution + contracted programme only; no personal info in routine reporting. |
| Brand/sponsor | Aggregated programme results, campaign results | Aggregate + suppress small cohorts; no individual histories, contact lists, raw student records. |
| Buy-back/recycler/upcycler | Incoming forecasts, batch records, reconciliation, agreed commercial details | Only relevant transfers/batches/contract fields. |
| CRSA internal | Cross-programme performance, data quality, costs, SLAs, verified impact | Need-to-know; personal data out of general analytics. |
| Public | Approved high-level results, methodology summaries, case studies | Disclosure review; no low-count re-identifiable groups. |

**Commercial rule:** do not sell or share identifiable personal information as a data
product. Contractual data rights must distinguish partner-supplied raw data,
CRSA-generated operational records, derived analytics, and personal information
protected by law.
