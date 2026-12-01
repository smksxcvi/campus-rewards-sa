# 04 — Data Dictionary

**Project:** CRSA · **Phase:** 0 → extended for Phase 1 MVP
**Source:** Brief Appendix B (minimum data dictionary), §5.2 (transaction fields), §5.1 (entities)
**Extended per:** November 2026 brief §7 (three ledgers), §8 (chain of custody), §9 (devices/weights),
§10 (rewards), §14 (commercial) — new sections 16–18; change list in
[`14-brief-delta-and-plan.md`](14-brief-delta-and-plan.md)
**Status:** Proposed — this dictionary is a required deliverable (§5, §14.1) and must ship with the code.

**Conventions**
- Types use PostgreSQL/TypeScript notation: `uuid`, `text`, `numeric(p,s)`, `timestamptz`, `jsonb`, `enum(...)`.
- **Every quantity is stored with its unit.** Never a bare number (Appendix B).
- Timestamps stored UTC, rendered `Africa/Johannesburg`.
- `⚠` marks fields classified **Restricted** or holding personal data — see `05-data-classification.md`.
- Enums list their controlled values; adding a value is a reviewed migration.

---

## Appendix B minimum fields (brief)

| Field | Type / example | Rule |
|---|---|---|
| `event_id` | UUID | Server-generated, stable, non-sequential, unique. |
| `org_id` / `site_id` | UUID / FK | Required; every query and mutation must validate the caller's scope. |
| `occurred_at` | `timestamptz` | When activity happened, distinct from `created_at`; preserve source time, render SA local time. |
| `created_at` / `updated_at` | `timestamptz` | System-managed; normal users cannot modify. |
| `material_code` | controlled reference | Must exist in an active or historically valid material catalogue version. |
| `submitted_quantity` | `numeric` + unit | Never store a numeric quantity without its unit. |
| `gross_weight` / `tare_weight` / `net_weight` | `numeric` kg or other explicit unit | Validate `gross ≥ tare` and net relationship; preserve actual readings and the derived value. |
| `measurement_method` | enum | `manual`, `scale`, `device`, `rvm`, `import`, `api` or other controlled value. |
| `event_status` | controlled enum | Only defined transitions allowed. |
| `accepted_quantity` / `rejected_quantity` | `numeric` + unit | Must reconcile to submitted quantity, with documented exceptions for corrections or measurement differences. |
| `submitter_id` / `verifier_id` | pseudonymous user reference | Do not duplicate names/contact data into every transaction. |
| `evidence_id` | opaque attachment reference | Private storage, access checks, integrity checksum, retention policy. |
| `source_system` / `idempotency_key` | string / UUID | Used for import provenance and duplicate prevention. |
| `correction_reason` / `reversal_ref` | controlled reason + linked record | Required for material changes, rejection or reversal. |
| `transfer_id` / `receiver_confirmation_id` | FK | Separate transfer from downstream confirmation. |
| `impact_factor_version` | controlled version reference | Required when a derived environmental metric is calculated. |
| `report_definition_version` | controlled version reference | Required to reproduce external report metrics. |

---

## 1. `organisation` (tenant)

| Field | Type | Example | Rule |
|---|---|---|---|
| `id` | `uuid` PK | `9f2c…` | Server-generated. |
| `legal_name` | `text` | `Some University (Pty) Ltd` | Required. |
| `display_name` | `text` | `UCT` | Required; used in UI. |
| `org_type` | `enum` | `institution` | `institution \| recycler \| buyback \| upcycler \| brand \| crsa \| partner_other`. |
| `status` | `enum` | `active` | `active \| suspended \| inactive`. Suspension blocks new events for the tenant. |
| `contract_tier` | `text` | `pilot` | Free text/controlled list agreed with CRSA. |
| `permitted_scopes` | `text[]` | `["reports","exports"]` | Data categories this org may receive — drives report/export authorisation. |
| `contact_details` | separate table/columns ⚠ | — | Stored separately from operational data (§5.1); Restricted class. |
| `created_at`/`updated_at` | `timestamptz` | — | System-managed. |

## 2. `site` (collection point)

| Field | Type | Example | Rule |
|---|---|---|---|
| `id` | `uuid` PK | | Server-generated. |
| `org_id` | `uuid` FK → organisation | | **Tenant boundary.** Required. |
| `site_code` | `text` | `UCT-JAM-01` | Unique per org; human-shareable, no PII. |
| `name` | `text` | `Jammie Plaza drop-off` | Required. |
| `site_type` | `enum` | `dropoff` | `dropoff \| buyback \| event \| backofhouse`. |
| `location_coarse` | `text` | `Upper Campus, Jammie Plaza` | Only where operationally necessary; **no continuous GPS** (§10.2). |
| `active_from`/`active_to` | `date` | | Inactive sites cannot receive new events. |
| `responsible_operator_id` | `uuid` FK → user_account | | Required for active sites. |
| `status` | `enum` | `active` | `active \| inactive`. |

## 3. `programme`

| Field | Type | Rule |
|---|---|---|
| `id` | `uuid` PK | |
| `org_id` | `uuid` FK | Owning institution/partner. |
| `name`, `contract_ref` | `text` | Contract reference links reporting to commercial scope. |
| `valid_from`/`valid_to` | `date` | Events outside validity are flagged in reports. |
| `status` | `enum` | `draft \| active \| closed`. |

## 4. `user_account` ⚠ (identity boundary)

| Field | Type | Example | Rule |
|---|---|---|---|
| `id` | `uuid` PK | | **Pseudonymous reference** used by transaction tables. |
| `org_id` | `uuid` FK \| null | | null = CRSA staff. |
| `role` | `enum` | `ops_officer` | `crsa_admin \| ops_officer \| institution_admin \| site_operator \| partner_receiver \| brand_analyst \| auditor \| developer_support \| participant` (Phase 2). |
| `site_assignments` | `uuid[]` | | Limits site-operator reach. |
| `account_status` | `enum` | `active` | `invited \| active \| disabled`. Invitations expire. |
| `auth_provider` | `text` | `local` | ADR-3: enables future IdP swap (`keycloak`, `oidc:…`). |
| `auth_subject` | `text` | | External IdP subject; unique per provider. |
| `password_hash` | `text` | | Argon2id; **never** logged, exported, or read by other modules. Not in any reporting view. |
| `mfa_enabled` | `boolean` | `true` | Required true for CRSA privileged roles. |
| `contact_email` ⚠ | `text` | | Restricted class; not in analytics exports. |
| `invited_by`, `invited_at`, `invite_expires_at` | | | Invitation expiry enforcement. |
| `last_login_at`, `failed_attempts_locked_until` | `timestamptz` | | Rate-limit/lockout state. |
| `created_at`/`updated_at` | `timestamptz` | | Changes to role/status write an audit event. |

**Rule:** no other table stores a user's name, email or contact data — only `user_account.id`.

## 5. `org_scope_grant` (permission rows)

| Field | Type | Rule |
|---|---|---|
| `id` | `uuid` PK | |
| `org_id`, `user_id` | `uuid` FK | |
| `scope_type` | `enum` | `org \| site \| programme \| data_category`. |
| `scope_ref_id` | `uuid` null | Reference for site/programme scopes. |
| `permissions` | `text[]` | e.g. `["events:create","events:verify","export:csv"]` — deny by default, grants are additive only. |
| `valid_from`/`valid_to` | `date` | Time-limited grants (auditors, support access). |
| `granted_by` | `uuid` FK | Who granted — audited. |

## 6. `material_version` (catalogue)

| Field | Type | Example | Rule |
|---|---|---|---|
| `id` | `uuid` PK | | |
| `material_code` | `text` | `PET` | Stable code across versions. |
| `version` | `int` | `3` | Increments on change; old versions stay valid-dated. |
| `display_label` | `text` | `PET bottles` | |
| `family` | `text` | `plastics` | Controlled taxonomy for material-mix reporting. |
| `accepted_forms` / `rejected_forms` | `text[]` | `["clean_bottles"]` / `["contaminated"]` | Drives validation at capture. |
| `standard_unit` | `enum` | `kg` | `kg \| g \| litre \| unit \| m3`. |
| `contamination_rule` | `text` | | Quality rule shown to verifiers. |
| `reporting_category` | `text` | | Grouping used in impact reporting. |
| `effective_from`/`effective_to` | `date` | | Historical events keep their version. |
| `approval_status` | `enum` | `active` | `draft \| active \| retired`; `approved_by` required for `active`. |

## 7. `collection_event` (core transaction)

| Field | Type | Example | Rule |
|---|---|---|---|
| `id` | `uuid` PK | | Appendix B `event_id`. |
| `org_id` | `uuid` FK | | **Tenant boundary.** |
| `site_id` | `uuid` FK | | Must belong to `org_id`. |
| `programme_id` | `uuid` FK \| null | | |
| `material_version_id` | `uuid` FK | | Version valid at `occurred_at`. |
| `occurred_at` | `timestamptz` | | When the activity happened — not when entered. |
| `received_by_system_at` | `timestamptz` | | Ingest time; difference reveals offline capture. |
| `source_channel` | `enum` | `manual` | `manual \| csv \| api \| device`. |
| `submitter_id` | `uuid` FK → user_account | | Pseudonymous ref only. |
| `verifier_id` | `uuid` FK \| null | | ≠ submitter unless documented override reason. |
| `measurement_method` | `enum` | `manual` | Appendix B enum. Manual measurements **labelled manual**. |
| `device_id` | `text` \| null | `SCALE-LOT7` | Required when a weighing device is used; calibration/maintenance metadata stored with device record. |
| `status` | `enum` | `submitted` | `draft \| submitted \| pending_verification \| accepted \| partially_accepted \| rejected \| transferred \| downstream_confirmed \| cancelled_reversed`. Only defined transitions allowed. |
| `reason_codes` | `text[]` | `["evidence_missing"]` | Controlled reasons for reject/correction. |
| `evidence_primary_id` | `uuid` FK \| null | | |
| `idempotency_key` | `text` \| null | | `UNIQUE WHERE NOT NULL` — retry-safe submissions. |
| `source_system_ref` | `text` \| null | | Import provenance. |
| `record_version` | `int` | `1` | Optimistic concurrency — simultaneous updates rejected (Appendix A review-queue state). |
| `reversal_of_id` | `uuid` FK self \| null | | Points to the original when this row is a reversal. |
| `reversal_reason` | `text` \| null | | Required when `reversal_of_id` set. |
| `created_at`/`updated_at`/`updated_by` | | | System-managed. |

### 7.1 `event_quantity`

| Field | Type | Rule |
|---|---|---|
| `event_id` | `uuid` PK/FK | 1:1 with event — *current* values only; history lives in `event_correction`. |
| `gross_weight`, `tare_weight`, `net_weight` | `numeric(12,3)` | Validate `gross ≥ tare`; `net = gross − tare` where applicable. Preserve readings + derived value. |
| `weight_unit` | `enum` | `kg` default; explicit for all. |
| `submitted_quantity`, `accepted_quantity`, `rejected_quantity` | `numeric(12,3)` | `accepted + rejected = submitted` (documented exceptions only). |
| `quantity_unit` | `enum` | Required — never a bare number. |
| `measurement_confidence` | `enum` | `manual \| device \| derived`. |
| `quality_category` | `text` \| null | e.g. `clean`, `mixed`, `contaminated`. |
| `contamination_pct` | `numeric(5,2)` \| null | Optional. |

### 7.2 `event_status_history` (append-only)

| Field | Type | Rule |
|---|---|---|
| `id`, `event_id` | `uuid` | |
| `from_status`, `to_status` | `enum` | Must be a permitted transition. |
| `actor_id` | `uuid` | |
| `occurred_at` | `timestamptz` | |
| `reason_code`, `note` | `text` | Required for reject/correct; **no PII** in notes. |

### 7.3 `event_correction` (append-only)

| Field | Type | Rule |
|---|---|---|
| `event_id` | `uuid` FK | |
| `corrected_field` | `text` | Controlled list of correctable fields. |
| `old_value`, `new_value` | `text` | Both retained — never a silent overwrite. |
| `actor_id`, `approved_by` | `uuid` | `approved_by ≠ actor_id` where separation of duties configured. |
| `occurred_at` | `timestamptz` | |
| `reason` | `text` | **Required** (Appendix B `correction_reason`). |
| `audit_event_id` | `uuid` FK | Links to the audit trail. |

## 8. `evidence_attachment` ⚠

| Field | Type | Rule |
|---|---|---|
| `id` | `uuid` PK | Opaque reference (`evidence_id`). |
| `org_id` | `uuid` FK | Tenant boundary. |
| `event_id` / `transfer_id` | `uuid` FK \| null | Exactly one link required. |
| `attachment_type` | `enum` | `photo \| document \| ticket`. Photos show materials/loads only — **not faces or ID documents**. |
| `object_key` | `text` | Random object name; private bucket; no meaningful data in filename. |
| `checksum_sha256` | `text` | Integrity check. |
| `size_bytes`, `content_type` | | Allowlisted types + size limits. |
| `uploaded_by`, `uploaded_at` | | |
| `access_classification` | `enum` | Defaults `internal`. |
| `retention_date` | `date` | Deletion per retention policy; legal holds documented. |
| `malware_scan_status` | `enum` | `pending \| clean \| blocked` — read links issued only when `clean`. |
| `exif_stripped` | `boolean` | Metadata stripped on image upload (§4.3). |

## 9. `transfer` and `transfer_line`

| Field | Type | Rule |
|---|---|---|
| `id` | `uuid` PK | `transfer_id`. |
| `org_id` | `uuid` FK | **Sender** tenant. |
| `source_site_id` | `uuid` FK | Dispatch site. |
| `receiver_org_id`, `receiver_site_id` | `uuid` FK | Receiver sees transfers where `receiver_org_id = their org`. |
| `dispatched_at` / `received_at` | `timestamptz` | Separate — dispatch ≠ receipt. |
| `proof_reference` | `text` | Proof-of-transfer reference. |
| `status` | `enum` | `dispatched \| received \| confirmed \| exception`. |
| `idempotency_key` | `text` | Retry-safe. |
| **`transfer_line.*`** | | `collection_event_id` (chain of custody), `material_version_id`, `declared_quantity` + `unit`. |

## 10. `receipt_confirmation`

| Field | Type | Rule |
|---|---|---|
| `id` | `uuid` PK | `receiver_confirmation_id`. |
| `transfer_id` | `uuid` FK | Separate entity from the transfer (Appendix B). |
| `receiver_org_id` | `uuid` FK | |
| `received_weight` + `weight_unit` | `numeric` + enum | What the receiver weighed. |
| `accepted_amount`, `rejected_amount` + unit | `numeric` | Quality outcome. |
| `quality_category`, `contamination_category` | `text` | |
| `receiving_party_id` | `uuid` FK | Accountable actor. |
| `confirmed_at` | `timestamptz` | |
| `proof_reference` | `text` | |
| `discrepancy_reason` | `text` \| null | Required when variance ≠ 0. |

## 11. `reconciliation_exception`

| Field | Type | Rule |
|---|---|---|
| `transfer_id` | `uuid` FK | |
| `declared_qty`, `received_qty`, `variance` + `unit` | `numeric` | `variance = declared − received`, unit-normalised. |
| `status` | `enum` | `open \| investigating \| resolved \| written_off`. |
| `resolution_note`, `assigned_to`, `created_at`, `resolved_at` | | Exception workflow (§4.1 step 8). |

## 12. `impact_factor_version`

| Field | Type | Rule |
|---|---|---|
| `factor_id` + `version` | `text` + `int` | Versioned; never a hard-coded universal CO2e/kg (§6.2). |
| `metric` | `enum` | `co2e \| water \| energy \| landfill_diversion`. |
| `material_scope`, `geography_scope`, `process_scope` | `text` | Applicability limits — a factor does not apply to every recycling route. |
| `value` + `unit` | `numeric` + `text` | |
| `source_citation` | `text` | **Required** — provenance for every number. |
| `assumptions` | `jsonb` | |
| `uncertainty_note` | `text` | |
| `valid_from`/`valid_to` | `date` | |
| `approval_status` | `enum` | `draft \| approved \| retired`; `approved_by` required. |

## 13. `report_definition`, `report_generation`, `report_export`

| Entity | Key fields | Rule |
|---|---|---|
| `report_definition` | `report_code`, `version`, `audience`, `permitted_scopes[]`, `metric_definitions jsonb`, `methodology_version`, `owner`, `effective_*`, `approval_status` | Metric definitions carry: definition, units, source fields, inclusion/exclusion, refresh timing, owner, version (§6). |
| `report_generation` | `report_definition_id`, `org_id`, `applied_filters jsonb`, `generated_at`, `generated_by`, `data_freshness`, `status` | Reproducible: same filters + same definition version ⇒ same numbers. |
| `report_export` | `report_generation_id`, `org_id`, `requested_by`, `format`, `object_key`, `row_scope[]`, `row_count`, `expires_at`, `status` | Export logged (§13); file contains only in-scope fields/rows; expiring link. |

## 14. `audit_event` (append-only, insert-only at DB level)

| Field | Type | Rule |
|---|---|---|
| `id` | `uuid` PK | |
| `org_id` | `uuid` FK \| null | null = platform-level event. |
| `actor_id`, `actor_type` | `uuid` + `enum` | `user \| service \| system`. |
| `action` | `text` | Controlled verbs: `event.verify`, `role.change`, `export.request`, `record.reverse`, … |
| `object_type`, `object_id` | `text` + `uuid` | What changed. |
| `occurred_at` | `timestamptz` | |
| `success` + `failure_reason` | `boolean` + `text` | Failed access attempts logged too (§9.1). |
| `reason` | `text` | **Required** for high-risk actions (admin changes, reversals). |
| `correlation_id` | `text` | Ties to request logs. |
| `before_after` | `jsonb` | Relevant before/after values **without unnecessary personal data**. |
| `source_ip` ⚠ | `inet` | Restricted class; retention-limited. |

## 15. `privacy_request` ⚠ and `consent_record` ⚠

| Entity | Fields | Rule |
|---|---|---|
| `privacy_request` | `data_subject_ref` (pseudonymous), `request_type` (`access \| correction \| deletion \| objection \| withdrawal`), `identity_verification` (`pending \| verified \| failed`), `status`, `received_at`, `due_by`, `closed_at`, `outcome`, `handled_by`, `notes` | Identity verified proportionately; outcomes recorded; deadline tracked (§10.1). |
| `consent_record` | `data_subject_ref`, `purpose`, `notice_version`, `legal_basis`, `state` (`granted \| withdrawn`), `recorded_at`, `source`, `withdrawn_at` | Separate, timestamped, purpose-specific. Marketing consent never bundled with participation (§10.1). |

## 16. Rewards entities

> **Updated for the November 2026 brief:** rewards moved from Phase 2 to **Phase 1**
> (§15: student points ledger, reward catalogue and redemption).

### `participant_profile` ⚠
`id`, `org_id`, `pseudonymous_ref` (**no national ID, passport or DOB by default** — §10.2),
`institution_membership_ref?`, `reward_eligible`, `contact_preference`,
`privacy_preferences jsonb`, `status`, `created_at`.
Contact method stored only if chosen; no student number if a pseudonymous ID or
institution-managed auth suffices (§10.2).

### `reward_rule_version`
`rule_code`, `version`, `trigger_event`, `calculation jsonb`, `funding_source_ref`,
`eligibility jsonb`, `effective_*`, `approval_status`. Rules are configurable and
versioned — never buried in code (§2.1).

### `reward_ledger_entry`
`org_id` (funding org), `participant_ref`, `reward_rule_version_id`, `source_event_id`,
`entry_type` (`earned \| pending \| redeemed \| expired \| adjusted \| reversed`),
`value` + `currency` (`ZAR`), `actor_id`, `occurred_at`, `reversal_of_id?`, `reason`.
**Append-only.** Rewards are reported issued/pending/redeemed/expired/reversed separately
and reconciled to the ledger (§6.1). Material events never carry participant personal
details — only the pseudonymous reference (§5.2).

### `reward_catalogue` *(new)*
`org_id` (sponsor, null = CRSA-funded), `reward_code` + `version`, `title`, `description`,
`reward_type` (`practical \| experiential \| partner_funded`), **`points_cost` (never a
rand value)**, `stock_quantity`, `redemption_limit_per_participant?`, `valid_from/to`,
`status` (`draft \| active \| retired`). Availability must reflect real stock or a firm
partner commitment — no unfulfillable promises (new brief §10).

### `redemption` *(new)*
`org_id`, `participant_ref`, `reward_catalogue_id`, `ledger_entry_id` (the points **debit** —
append-only), `points_spent`, `status` (`requested \| fulfilled \| cancelled \| expired`),
`fulfilled_by?`, `requested_at`, `fulfilled_at`, `fulfilment_note`. One redemption = one
ledger debit + one catalogue stock decrement, in a single transaction; duplicates blocked by
the same idempotency discipline as submissions.

## 17. Chain-of-custody entities (new brief §2.2/§8/§9)

### `collection_round` *(new)*
`org_id`, `site_id`, `occurred_at`, `collected_by` (operator ref), `recorded_weight`,
`weight_unit`, `source_channel` (`manual \| csv \| api`), `status`
(`recorded \| consolidated \| cancelled`), `idempotency_key`, `created_at`.
The **operator collection** stage: links many `collection_event` deposits to one physical
pickup. Deposits↔round membership is the first reconciliation pair (deposit total vs
round weight).

### `material_batch` *(new)*
`org_id`, `site_id`, `batch_code` (unique per org), `material_version_id`,
`initial_weight`, `weight_unit`, `status` (`open \| sorted \| consolidated \| dispatched \|
closed`), `created_at/by`. Consolidation unit for sorting → dispatch; a batch carries its
own weight history via `weight_record`.

### `sorting_grading` *(new)*
`batch_id`, `org_id`, `performed_at/by`, `accepted_amount`, `rejected_amount`,
`weight_unit`, `quality_grade`, `contamination_category?`, `contamination_pct?`,
`reason_code` (rejections), `evidence_id?`, `note` (no PII). Records contamination and
rejection **as reasons with evidence**, feeding contamination-rate metrics.

### `inventory_movement` *(new)*
`org_id`, `site_id`, `batch_id?`, `movement_type` (`in \| out \| adjustment \| write_off`),
`quantity`, `weight_unit`, `reason_code`, `actor_id`, `occurred_at`, `reference_id?`.
Stock in/out/adjustment at a location — every movement attributable and audited.

### `recovery_confirmation` *(new)*
`transfer_id`, `org_id` (confirming partner), `outcome` (`accepted \| processed \| recycled \|
rejected \| unknown`), `confirmed_amount?`, `weight_unit`, `proof_reference`
(weighbridge/receiving doc), `confirmed_by`, `confirmed_at`, `note`.
**The only source for "recycled/recovered" claims** — never inferred upstream; `unknown`
stays unknown.

### `device` *(new)*
`org_id`, `device_code` (unique; external-ref prefix), `device_type`
(`rvm \| scale \| manual_terminal \| other`), `supplier_name`, `integration_mode`
(`manual_import \| csv \| api \| webhook`), `status`, `registered_at`,
`external_reference_root`. Devices are **registrable, replaceable data sources** — never
the master record (new brief §2.1/§9).

### `weight_record` *(new)*
`org_id`, `subject_type` (`collection_event \| batch \| transfer \| receipt`),
`subject_id`, **`measurement_source` (`device \| operator \| estimated \| reconciled`)**,
`gross?/tare?/net?`, `weight_unit`, **`external_reference` (unique per device source —
dedupes re-imports)**, `device_id?`, `recorded_by?`, `measured_at`,
`verification_status` (`pending \| verified \| superseded`), `superseded_by_id?`.
Append-only: a reconciled weight supersedes rather than overwrites (new brief §9).

## 18. Commercial & funding ledger (new brief §2.3/§14 — Phase 1 structures)

> **Ledger rule:** these tables hold **money**, never kilograms or points. Cross-ledger
> links are references only (`expenditure.invoice_id?`, `funding_commitment` → programme,
> `reward_ledger_entry.funding_source_ref`). *Accounting/tax treatment is the founder's
> accountant's call — this is operational record-keeping, not a general ledger.*

### `customer_account` *(new)*
`institution_org_id`, `crsa_owner_id`, `account_status`
(`prospect \| onboarding \| active \| suspended \| churned`), `onboarded_at`,
`implementation_ref?` (onboarding fee), `created_at`. **The university as a customer.**

### `contract` *(new)*
`customer_account_id`, `org_id` (CRSA scope), `contract_type`
(`onboarding \| subscription \| service \| programme`), `contract_ref` (unique),
`contract_value` + `currency`, `valid_from/to`, `status`
(`draft \| active \| expired \| terminated`), `service_entitlements jsonb`,
`document_object_key` (private bucket), `approved_by`, `created_at`.

### `subscription` *(new)*
`contract_id`, `customer_account_id`, `plan_tier`, `campus_count`, `billing_cycle`,
`recurring_amount` + `currency`, `current_period_from/to`, `renewal_date`, `status`
(`active \| past_due \| cancelled`), `site_scope[]`. Drives renewal reminders and
entitlement checks for reporting access.

### `invoice` + `payment` *(new)*
`invoice`: `contract_id?`, `subscription_id?`, `customer_account_id`, `invoice_number`
(unique), `amount`, `currency`, `issued_at`, `due_at`, `status`
(`draft \| issued \| paid \| partially_paid \| overdue \| void`), `amount_paid`,
`document_object_key`.
`payment`: `invoice_id`, `amount`, `currency`, `method`, `received_at`,
`reference` (bank ref, **no PII**), `recorded_by`. Payments are recorded against invoices —
never merged into the material or rewards ledgers.

### `funding_commitment` *(new)*
`funder_org_id` (PRO/brand), `programme_id?`, `commitment_ref` (unique),
`committed_amount` + `currency`, **`restriction`
(`restricted_programme \| restricted_rewards \| unrestricted`)**, `status`
(`pledged \| allocated \| partially_spent \| spent \| released`), `committed_at`,
`valid_to`, `agreement_object_key`. **Committed ≠ allocated ≠ spent ≠ remaining** — each
state is a distinct record (new brief §2.3 "important financial distinction").

### `budget_allocation` *(new)*
`funding_commitment_id`, `org_id`, `allocation_type`
(`programme \| reward_catalogue \| campaign \| operations`), `target_ref_id`,
`allocated_amount` + `currency`, `status` (`allocated \| frozen \| spent \| released`),
`allocated_at`, `approved_by`.

### `expenditure` *(new)*
`budget_allocation_id`, `org_id`, `amount` + `currency`, `category`, `spent_at`,
`description` (no PII), `evidence_object_key` (invoice/receipt), `recorded_by`,
`invoice_id?`. Spends draw down an allocation; sum(expenditure) ≤ sum(allocations) is a
validation, not a report-time discovery.

### `sponsorship` + `campaign` *(new)*
`sponsorship`: `sponsor_org_id`, `sponsorship_ref`, `sponsorship_type`
(`rewards \| campaign \| collection_drive \| activation`), `agreed_amount` + `currency`,
`valid_from/to`, `agreed_recognition jsonb`, `status`
(`proposed \| active \| completed \| cancelled`, `agreement_object_key`.
`campaign`: `org_id`, `sponsorship_id?` (null = CRSA-funded), `campaign_code`, `name`,
`objective`, `starts_at/ends_at`, `site_scope[]`, `budget_amount?` + `currency`, `status`
(`draft \| active \| completed \| cancelled`), `created_at`. Sponsors see **only**
aggregated, in-scope campaign performance — never personal student data (new brief §5.5).

---

## Cross-cutting rules

1. **No PII duplication** — names/emails live only in `user_account` and
   `participant_profile` (⚠); transactions reference IDs.
2. **No personal data in**: log lines, report labels, QR payloads, URLs, filenames,
   analytics events (§10.2).
3. **Units everywhere**; UTC in storage; Africa/Johannesburg in display.
4. **Versioned reference data** is never edited in place.
5. **Insert-only tables** (`audit_event`, `event_status_history`, `event_correction`,
   `reward_ledger_entry`, `weight_record`, `expenditure`, `payment`) have no
   UPDATE/DELETE grants for the application DB role.
6. Every tenant-scoped read filters by `org_id` — proven by the cross-tenant test suite.
7. **Three ledgers stay separate** (new brief §7.1): material quantities, student points,
   and money are recorded in their own tables, connected by reference ids only — a
   redemption never implies revenue, and funding attribution never multiplies physical kg
   (counted once, labelled allocations only).
8. **Stage honesty**: "recycled" appears in reports only from `recovery_confirmation`;
   missing downstream data renders **unknown, never zero**; every report row labels its
   measurement stage, source and methodology (new brief §11).
