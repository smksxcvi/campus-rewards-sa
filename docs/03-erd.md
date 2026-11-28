# 03 — Entity Relationship Diagram

**Project:** CRSA · **Phase:** 0 · **Source:** Brief §5 (data specification), Appendix B
**Status:** Proposed — feeds `04-data-dictionary.md`, `05-data-classification.md`, `06-data-flow-diagrams.md`

## 1. Design rules

1. **UUID primary keys**, server-generated, non-sequential (Appendix B `event_id` rule).
2. **Every tenant-owned row carries `org_id`** (and `site_id` where site-scoped). Every
   query and mutation validates the caller's scope against it — this is the tenant
   isolation boundary, enforced in the service layer and proven by automated tests.
3. **Append-only history.** Verified quantities, statuses, rewards and verification
   outcomes are never silently overwritten. Corrections write a *new* adjustment/correction
   row linked to the original; reversals keep the original row and add a reversal row.
4. **Account data is separated from operational transaction data** (privacy by design,
   §2.1): `user_account` / `participant_profile` hold identity; `collection_event` holds
   only pseudonymous references (`submitter_id`, `verifier_id`).
5. **Controlled enums** for status, measurement method, reason codes — validated in the
   application against the transition table in `01-discovery-brief.md` §7.
6. **Units are mandatory** with every quantity; decimals are `numeric`, never floats.
7. **Timestamps** stored in UTC (`timestamptz`), rendered in Africa/Johannesburg.
8. **Versioned reference data** (material catalogue, reward rules, impact factors, report
   definitions) uses effective-date ranges — historical records keep pointing at the
   version in force when they were created.
9. **`idempotency_key`** on externally submitted records (API/CSV/device) to prevent
   duplicate transactions on retry.
10. **No PII in analytics/reporting tables** — reports read pseudonymous references only.

## 2. ERD

```mermaid
erDiagram
    ORGANISATION ||--o{ SITE : "owns"
    ORGANISATION ||--o{ USER_ACCOUNT : "employs"
    ORGANISATION ||--o{ PROGRAMME : "contracts"
    ORGANISATION ||--o{ ORG_SCOPE_GRANT : "granted scopes"
    SITE ||--o{ COLLECTION_EVENT : "receives"
    PROGRAMME ||--o{ COLLECTION_EVENT : "covers"
    USER_ACCOUNT ||--o{ COLLECTION_EVENT : "submits"
    USER_ACCOUNT ||--o{ COLLECTION_EVENT : "verifies"
    USER_ACCOUNT ||--o{ AUDIT_EVENT : "acts in"

    MATERIAL_VERSION ||--o{ COLLECTION_EVENT : "describes"
    COLLECTION_EVENT ||--o| EVENT_QUANTITY : "measured as"
    COLLECTION_EVENT ||--o{ EVIDENCE_ATTACHMENT : "evidenced by"
    COLLECTION_EVENT ||--o{ EVENT_CORRECTION : "corrected by"
    COLLECTION_EVENT ||--o{ TRANSFER_LINE : "moves via"

    COLLECTION_EVENT ||--o{ EVENT_STATUS_HISTORY : "transitioned"
    TRANSFER ||--o{ TRANSFER_LINE : "contains"
    ORGANISATION ||--o{ TRANSFER : "sends"
    ORGANISATION ||--o{ TRANSFER : "receives"
    SITE ||--o{ TRANSFER : "dispatches from"
    SITE ||--o{ TRANSFER : "receives at"
    TRANSFER ||--o{ RECEIPT_CONFIRMATION : "confirmed by"
    TRANSFER ||--o{ RECONCILIATION_EXCEPTION : "flagged as"

    IMPACT_FACTOR_VERSION ||--o{ IMPACT_CALCULATION : "used in"
    REPORT_DEFINITION ||--o{ REPORT_GENERATION : "instantiated as"
    REPORT_GENERATION ||--o{ REPORT_EXPORT : "exported as"

    USER_ACCOUNT ||--o{ PRIVACY_REQUEST : "files"
    USER_ACCOUNT ||--o{ CONSENT_RECORD : "grants"
    AUDIT_EVENT }o--|| ORGANISATION : "scoped to"
    PARTICIPANT_PROFILE ||--o{ REWARD_LEDGER_ENTRY : "credited"
    REWARD_RULE_VERSION ||--o{ REWARD_LEDGER_ENTRY : "governs"
    ORGANISATION ||--o{ REWARD_LEDGER_ENTRY : "funds"

    ORGANISATION {
        uuid id PK
        string legal_name
        string display_name
        string org_type "institution|recycler|brand|crsa|buyback"
        string status "active|suspended|inactive"
        string contract_tier
        string[] permitted_scopes
        timestamptz created_at
        timestamptz updated_at
    }
    SITE {
        uuid id PK
        uuid org_id FK "tenant boundary"
        string site_code "unique per org"
        string name
        string site_type
        string location_coarse "operational only"
        date active_from
        date active_to
        uuid responsible_operator_id FK
        string status
    }
    PROGRAMME {
        uuid id PK
        uuid org_id FK
        string name
        string contract_ref
        date valid_from
        date valid_to
        string status
    }
    USER_ACCOUNT {
        uuid id PK
        uuid org_id FK "null = CRSA staff"
        string role "controlled enum"
        string[] site_assignments
        string account_status "invited|active|disabled"
        string auth_provider
        string auth_subject
        bool mfa_enabled
        string contact_email "restricted class"
        timestamptz created_at
        timestamptz updated_at
        timestamptz last_login_at
    }
    ORG_SCOPE_GRANT {
        uuid id PK
        uuid org_id FK
        uuid user_id FK
        string scope_type "org|site|programme|data_category"
        uuid scope_ref_id
        string[] permissions
        date valid_from
        date valid_to
        granted_by uuid FK
    }
    MATERIAL_VERSION {
        uuid id PK
        string material_code
        int version
        string display_label
        string family
        string[] accepted_forms
        string[] rejected_forms
        string standard_unit "kg|unit|litre"
        string contamination_rule
        string reporting_category
        date effective_from
        date effective_to
        string approval_status "draft|active|retired"
        approved_by uuid FK
    }
    COLLECTION_EVENT {
        uuid id PK
        uuid org_id FK "tenant boundary"
        uuid site_id FK
        uuid programme_id FK
        uuid material_version_id FK
        timestamptz occurred_at "when activity happened"
        timestamptz received_by_system_at
        string source_channel "manual|csv|api|device"
        uuid submitter_id FK "pseudonymous ref"
        uuid verifier_id FK "nullable"
        string measurement_method "manual|scale|device|rvm|import|api"
        string device_id "nullable"
        string status "controlled enum, transition-checked"
        string[] reason_codes
        uuid evidence_primary_id FK "nullable"
        string idempotency_key "unique where not null"
        string source_system_ref "nullable"
        int record_version "optimistic lock"
        timestamptz created_at
        timestamptz updated_at
        uuid updated_by FK
        uuid reversal_of_id FK "nullable, self-ref"
        string reversal_reason "nullable"
    }
    EVENT_QUANTITY {
        uuid id PK
        uuid event_id FK "1:1 current values"
        numeric gross_weight
        numeric tare_weight
        numeric net_weight
        string weight_unit "kg default"
        numeric submitted_quantity
        numeric accepted_quantity "nullable until verified"
        numeric rejected_quantity
        string quantity_unit
        string measurement_confidence "manual|device|derived"
        string quality_category "nullable"
        numeric contamination_pct "nullable"
    }
    EVENT_STATUS_HISTORY {
        uuid id PK
        uuid event_id FK
        string from_status
        string to_status
        uuid actor_id FK
        timestamptz occurred_at
        string reason_code "where required"
        string note "no PII"
    }
    EVENT_CORRECTION {
        uuid id PK
        uuid event_id FK
        string corrected_field
        string old_value
        string new_value
        uuid actor_id FK
        timestamptz occurred_at
        string reason
        uuid approved_by FK "separation of duties"
        uuid audit_event_id FK
    }
    EVIDENCE_ATTACHMENT {
        uuid id PK
        uuid org_id FK
        uuid event_id FK "nullable"
        uuid transfer_id FK "nullable"
        string attachment_type "photo|doc|ticket"
        string object_key "random, private bucket"
        string checksum_sha256
        bigint size_bytes
        string content_type
        uuid uploaded_by FK
        timestamptz uploaded_at
        string access_classification "internal|confidential|restricted"
        date retention_date
        string malware_scan_status "pending|clean|blocked"
        timestamptz scanned_at
    }
    TRANSFER {
        uuid id PK
        uuid org_id FK "sender tenant"
        uuid source_site_id FK
        uuid receiver_org_id FK
        uuid receiver_site_id FK "nullable until assigned"
        timestamptz dispatched_at
        timestamptz received_at "nullable"
        string proof_reference
        string status "dispatched|received|confirmed|exception"
        uuid created_by FK
        timestamptz created_at
        string idempotency_key "unique where not null"
    }
    TRANSFER_LINE {
        uuid id PK
        uuid transfer_id FK
        uuid collection_event_id FK "chain of custody"
        uuid material_version_id FK
        numeric declared_quantity
        string unit
    }
    RECEIPT_CONFIRMATION {
        uuid id PK
        uuid transfer_id FK
        uuid receiver_org_id FK
        numeric received_weight
        string weight_unit
        numeric accepted_amount
        numeric rejected_amount
        string quality_category
        string contamination_category "nullable"
        uuid receiving_party_id FK
        timestamptz confirmed_at
        string proof_reference
        string discrepancy_reason "nullable"
    }
    RECONCILIATION_EXCEPTION {
        uuid id PK
        uuid transfer_id FK
        uuid org_id FK
        numeric declared_qty
        numeric received_qty
        numeric variance "declared - received, unit-normalised"
        string unit
        string status "open|investigating|resolved|written_off"
        string resolution_note
        uuid assigned_to FK
        timestamptz created_at
        timestamptz resolved_at
    }
    IMPACT_FACTOR_VERSION {
        uuid id PK
        string factor_id
        int version
        string metric "co2e|water|energy|landfill"
        string material_scope
        string geography_scope
        string process_scope
        numeric value
        string unit
        string source_citation
        jsonb assumptions
        string uncertainty_note
        date valid_from
        date valid_to
        string approval_status "draft|approved|retired"
        uuid approved_by FK
    }
    IMPACT_CALCULATION {
        uuid id PK
        uuid report_generation_id FK
        uuid impact_factor_version_id FK
        string basis "measured|calculated_estimate|proxy|modelled|unknown"
        numeric input_quantity
        string input_unit
        numeric output_value
        string output_unit
        timestamptz calculated_at
    }
    REPORT_DEFINITION {
        uuid id PK
        string report_code
        int version
        string audience
        string[] permitted_scopes
        jsonb metric_definitions "definition|units|filters|inclusion"
        string methodology_version
        string owner
        date effective_from
        date effective_to
        string approval_status
    }
    REPORT_GENERATION {
        uuid id PK
        uuid report_definition_id FK
        uuid org_id FK "tenant scope"
        jsonb applied_filters
        timestamptz generated_at
        uuid generated_by FK
        string data_freshness "as_of timestamp"
        string status
    }
    REPORT_EXPORT {
        uuid id PK
        uuid report_generation_id FK
        uuid org_id FK
        uuid requested_by FK
        timestamptz requested_at
        string format "csv"
        string object_key "expiring"
        string[] row_scope "rows/fields within scope"
        bigint row_count
        timestamptz expires_at
        string status
    }
    AUDIT_EVENT {
        uuid id PK
        uuid org_id FK "null = platform-level"
        uuid actor_id FK "user or service"
        string actor_type "user|service|system"
        string action "controlled verb"
        string object_type
        uuid object_id
        timestamptz occurred_at
        bool success
        string failure_reason "nullable"
        string reason "required for high-risk"
        string correlation_id
        jsonb before_after "no unnecessary PII"
        string source_ip "restricted class"
    }
    PRIVACY_REQUEST {
        uuid id PK
        uuid org_id FK
        uuid data_subject_ref "pseudonymous"
        string request_type "access|correction|deletion|objection|withdrawal"
        string identity_verification "pending|verified|failed"
        string status "open|in_progress|fulfilled|rejected"
        date received_at
        date due_by
        date closed_at
        string outcome
        uuid handled_by FK
        string notes "no unnecessary PII"
    }
    CONSENT_RECORD {
        uuid id PK
        uuid org_id FK
        uuid data_subject_ref
        string purpose "specific, versioned notice"
        string notice_version
        string legal_basis "consent|contract|legal_obligation|legitimate_interest"
        string state "granted|withdrawn"
        timestamptz recorded_at
        string source "ui|import|paper"
        timestamptz withdrawn_at
    }
    PARTICIPANT_PROFILE {
        uuid id PK
        uuid org_id FK
        string pseudonymous_ref "no national ID/DOB by default"
        string institution_membership_ref "nullable"
        bool reward_eligible
        string contact_preference
        jsonb privacy_preferences
        string status
        timestamptz created_at
    }
    REWARD_RULE_VERSION {
        uuid id PK
        string rule_code
        int version
        string trigger_event
        jsonb calculation
        string funding_source_ref
        jsonb eligibility
        date effective_from
        date effective_to
        string approval_status
    }
    REWARD_LEDGER_ENTRY {
        uuid id PK
        uuid org_id FK "funding org"
        uuid participant_ref FK
        uuid reward_rule_version_id FK
        uuid source_event_id FK "collection event"
        string entry_type "earned|pending|redeemed|expired|adjusted|reversed"
        numeric value
        string currency "ZAR"
        uuid actor_id FK
        timestamptz occurred_at
        uuid reversal_of_id FK "self-ref"
        string reason "nullable"
    }
```

> **Phase note:** `PARTICIPANT_PROFILE`, `REWARD_RULE_VERSION` and `REWARD_LEDGER_ENTRY`
> are **Phase 2** and are shown dashed-in-scope here only so Phase 1 does not paint the
> data model into a corner. Phase 1 creates no participant personal data.

## 3. Entity notes (what the diagram alone doesn't say)

### 3.1 Tenancy and scoping
- `org_id` appears on: `site`, `programme`, `user_account`, `org_scope_grant`,
  `collection_event`, `event_quantity`, `evidence_attachment`, `transfer`,
  `reconciliation_exception`, `report_generation`, `report_export`, `audit_event`,
  `privacy_request`, `consent_record`, `reward_ledger_entry`.
- `transfer` carries **both** `org_id` (sender) and `receiver_org_id` — a receiver sees
  the transfer because it is addressed to them, not because of an org join; sender
  commercial fields are hidden from receivers and vice versa (§6.3 data boundary).
- Reads: `WHERE org_id = :caller_org` (or the relevant receiver/site/programme scope)
  is mandatory in the repository layer; a missing scope predicate is a **test failure**,
  not a code-review nit.

### 3.2 Corrections, reversals and adjustments (append-only)
- `event_correction` records field-level changes: old value, new value, actor, time,
  reason, approver. The original `event_quantity` values remain reviewable — corrections
  add rows, they don't mutate history out of existence.
- `collection_event.reversal_of_id` implements `cancelled_reversed`: the original row
  stays; a new reversal row points at it with a reason. Terminal for normal editing.
- `event_status_history` is append-only and is what the event-detail timeline renders.
- High-risk corrections require a **different approver** than the actor where separation
  of duties is configured (submitter ≠ verifier rule, §3.1 permission rules).

### 3.3 Chain of custody (submitted → accepted → transferred → confirmed)
Four distinct quantities, four distinct sources of truth:
1. `event_quantity.submitted_quantity` — set at submission.
2. `event_quantity.accepted_quantity` / `rejected_quantity` — set by verification.
3. `transfer_line.declared_quantity` — set at dispatch.
4. `receipt_confirmation.received_weight` / `accepted_amount` — set by the receiver.

`reconciliation_exception` computes `declared − received` (unit-normalised) and drives
the exception queue. Reports must show these separately and render missing receiver data
as **unknown**, never as zero (§6.1).

### 3.4 Immutability boundaries
| Table | Mutability |
|---|---|
| `audit_event`, `event_status_history`, `event_correction`, `reward_ledger_entry` | **Insert-only** — no UPDATE/DELETE grants at all (DB role permission, not just convention) |
| `collection_event`, `event_quantity` | Mutable only through controlled service methods that write history rows |
| `material_version`, `impact_factor_version`, `report_definition`, `reward_rule_version` | New version on change; old rows stay valid-dated, never edited in place |
| `user_account.contact_details` | Editable; changes write an audit event |

### 3.5 Key indexes (tenant isolation + hot paths)
```
collection_event (org_id, occurred_at DESC)          -- list/scope queries
collection_event (org_id, status)                    -- review queue
collection_event (idempotency_key) UNIQUE WHERE NOT NULL
transfer (org_id, status, dispatched_at)             -- sender views
transfer (receiver_org_id, status)                   -- receiver inbox
audit_event (org_id, occurred_at DESC)               -- scoped audit search
audit_event (object_type, object_id)                 -- record history
evidence_attachment (event_id) / (transfer_id)
report_export (org_id, requested_at DESC)
```
Cross-tenant lookups by primary key (`WHERE id = $1`) **must** still filter on
`org_id` — the "change the UUID in the URL" attack from the §13 acceptance criteria.

### 3.6 Referential integrity highlights
- `collection_event.material_version_id` → a version valid at `occurred_at` (checked in
  service layer; FK prevents dangling refs).
- `accepted + rejected = submitted` is a **reconciliation rule** with documented
  exceptions for corrections/measurement differences — enforced as a validation with an
  explicit exception reason, not a silent pass.
- `gross ≥ tare`, `net = gross − tare` where those inputs apply (Appendix B) — validate
  on write; preserve actual readings and the derived value separately.

## 4. Migration and delivery expectations (brief §5, §14.1)

Before production use the developer supplies: this ERD, the full data dictionary
(`04`), the data classification inventory (`05`), data-flow diagrams (`06`), and
forward-only migration scripts reviewed as code. The schema is designed so reporting
never depends on a vendor-specific dashboard tool.
