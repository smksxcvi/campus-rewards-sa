# 06 — Data Flow Diagrams

**Project:** CRSA · **Phase:** 0 · **Source:** Brief §5 (data specification), §8.1 (architecture), §10.3 (privacy boundaries), §9 (security)
**Status:** Proposed — feeds the threat model (`07`) and privacy review (`08`).

Trust boundaries are drawn explicitly: **everything crossing a boundary is authorised,
logged, and classified** (see `05-data-classification.md`).

## D1 — System context (actors and external flows)

```mermaid
flowchart LR
    subgraph EXT["External actors"]
        OP["Site operator / collector<br/>(browser, mobile OK)"]
        ADM["CRSA platform admin<br/>(browser)"]
        OPS["CRSA operations officer<br/>(browser)"]
        IADM["Institution admin<br/>(browser)"]
        RECV["Buy-back / recycler<br/>(browser)"]
        BRAND["Brand analyst<br/>(browser, aggregate only)"]
        AUD["Auditor (read-only, time-limited)"]
    end

    subgraph CRSA["CRSA system (CRSA-owned account)"]
        APP["Web app + REST API<br/>(modular monolith)"]
        DB[("PostgreSQL<br/>operational + audit")]
        VIEWS[("Governed reporting views")]
        OBJ[("Private object storage<br/>evidence + exports")]
        JOBS["Background jobs<br/>(exports, scans)"]
    end

    subgraph FUTURE["Phase 3 integrations (adapter layer only)"]
        SCALE["Scale / device adapter"]
        RVM["RVM supplier feed"]
        MSG["Messaging provider"]
    end

    MAIL["Email provider<br/>(invites, security messages)"]

    OP -->|"create/submit event + evidence"| APP
    OPS -->|"verify / adjust / reconcile"| APP
    ADM -->|"config, roles, catalogue"| APP
    IADM -->|"own institution scope"| APP
    RECV -->|"incoming transfers, confirm receipt"| APP
    BRAND -->|"aggregate reports"| APP
    AUD -->|"time-limited read"| APP

    APP --> DB
    APP --> VIEWS
    APP --> OBJ
    APP --> JOBS
    JOBS --> OBJ
    JOBS --> DB
    APP -->|"essential notifications only"| MAIL

    SCALE -.->|"Phase 3: device readings"| APP
    RVM -.->|"Phase 3: machine feed"| APP
    MSG -.->|"Phase 3: opt-in channels"| APP
```

**Notes**
- Every arrow into `APP` passes server-side authz + tenant scoping + audit (§3.1).
- `MAIL` and future providers are **subprocessors** — inventoried and assessed before
  enabling (§9.1 third parties; §10.1 operator contracts).
- No external system talks to the database directly — only through the API.

## D2 — Collection event lifecycle flow (with checkpoints)

```mermaid
flowchart TD
    A["Site operator submits event<br/>site, material, qty+unit, measurement source, time"] --> B{"Server validation<br/>required fields, plausible weights,<br/>allowed materials, duplicates,<br/>site permission"}
    B -->|"fail"| B1["Typed validation error<br/>+ duplicate warning"]
    B -->|"pass"| C[("collection_event<br/>status: submitted<br/>+ idempotency key")]
    B1 -.->|"user corrects"| A

    C --> D{"Authorised reviewer<br/>(≠ submitter unless override reason)"}
    D -->|"verify"| E[("accepted_quantity written<br/>status: accepted")]
    D -->|"partial"| F[("accepted + rejected written<br/>status: partially_accepted")]
    D -->|"reject"| G[("status: rejected<br/>reason required")]
    D -->|"request correction"| H[("event_correction row<br/>old/new value, actor, reason")]

    E --> I{"Material moved?"}
    F --> I
    I -->|"yes"| J[("transfer dispatched<br/>declared qty, proof ref<br/>status: transferred")]
    I -->|"no"| K[("stays accepted at<br/>collection checkpoint")]

    J --> L{"Receiver weighs & accepts"}
    L -->|"confirm"| M[("receipt_confirmation<br/>received weight, quality<br/>status: downstream_confirmed")]
    L -->|"variance ≠ 0"| N[("reconciliation_exception<br/>declared − received")]

    G --> O[("closed with reason<br/>original retained")]
    N --> P["Human exception queue"]
    M --> Q[("reports: submitted / accepted /<br/>transferred / downstream-confirmed<br/>shown SEPARATELY")]

    H -.->|"append-only"| AUDIT[("audit_event + status_history<br/>insert-only")]
    E -.-> AUDIT
    F -.-> AUDIT
    G -.-> AUDIT
    J -.-> AUDIT
    M -.-> AUDIT
    N -.-> AUDIT
```

**Key invariant:** a batch is never labelled fully recovered solely because it left the
collection site (§4.1 step 9). Missing receiver data renders as **unknown**, not zero.

## D3 — Personal-data boundary (privacy by design, §10.3)

```mermaid
flowchart LR
    subgraph BOUND1["Identity boundary (Restricted)"]
        UA[("user_account<br/>name?, email, password hash,<br/>MFA, auth provider")]
        PP[("participant_profile — Phase 2<br/>pseudonymous ref, contact pref")]
        PR[("privacy_request / consent_record")]
    end

    subgraph BOUND2["Operational transaction boundary (Internal/Confidential)"]
        CE[("collection_event<br/>submitter_id, verifier_id<br/>(pseudonymous refs ONLY)")]
        TR[("transfer / receipt / reconciliation")]
        EV[("evidence attachments")]
    end

    subgraph BOUND3["Reporting boundary"]
        V[("governed views<br/>aggregate + scoped")]
        EX[("CSV exports<br/>field/row scoped + logged")]
    end

    UA -->|"ID references only — no names/emails cross"| CE
    PP -->|"pseudonymous participant_ref"| CE
    CE --> V
    TR --> V
    V --> EX

    UA -.->|"❌ NEVER"| V
    PR -.->|"❌ NEVER"| V
    UA -.->|"❌ NEVER"| EX

    style BOUND1 fill:#fff3f3,stroke:#c0392b
    style BOUND2 fill:#f4f8ff,stroke:#2c5fd6
    style BOUND3 fill:#f2fff6,stroke:#1e8449
```

**Rules enforced by this boundary**
1. Identifiable account/contact data lives in a separate access boundary from material
   transactions and reporting datasets; operational analytics use pseudonymous IDs.
2. Reports and exports read from `BOUND3` only — there is no join path from reporting
   views to `user_account` contact fields.
3. Log lines, filenames, URLs and QR payloads contain no personal data (§10.2).

## D4 — Evidence and export file flow

```mermaid
flowchart TD
    U["User uploads photo/document<br/>(materials/loads only — no faces/ID docs)"] --> V1{"Size + content-type<br/>allowlist"}
    V1 -->|"reject"| R1["Typed error, nothing stored"]
    V1 -->|"pass"| S1["Store in private bucket<br/>RANDOM object name<br/>EXIF stripped"]
    S1 --> S2[("DB row: checksum, type,<br/>retention date, scan status=pending")]
    S2 --> S3["Malware scan"]
    S3 -->|"blocked"| S4["Mark blocked; no read link<br/>+ audit event"]
    S3 -->|"clean"| S5["scan_status = clean"]

    S5 --> R1D{"Permission check<br/>(org/site scope)"} -->|"deny"| D1D["403 + audit"]
    R1D -->|"allow"| L1["Short-lived presigned URL<br/>(expires)"]
    L1 --> L2["Access logged (audit_event)"]

    subgraph EXP["Export flow"]
        E1["User requests CSV<br/>(export permission + scope + date range)"] --> E2["Bulk: re-authentication"]
        E2 --> E3["Background job generates CSV<br/>row/field scope applied"]
        E3 --> E4[("report_export row<br/>logged: who, what, when, rows")]
        E4 --> E5["Expiring download link"]
        E5 --> E6["Link expires → object deleted<br/>per retention"]
    end
```

**No public or guessable URLs, ever** (§9.1 file privacy, §13 files acceptance gate).

## D5 — Cross-border / residency view (POPIA §72)

```mermaid
flowchart LR
    subgraph SA["South Africa (preferred)"]
        APP2["Application"]
        DB2[("PostgreSQL")]
        OBJ2[("Object storage")]
        KEY2[("Secrets manager")]
    end

    subgraph SUB["Subprocessors (inventory + contract required)"]
        MAIL2["Email provider"]
        ERR["Error tracking / monitoring"]
        IDP["Identity provider (if SaaS chosen)"]
    end

    subgraph DEV["Developer environment"]
        SYN["Synthetic data only<br/>❌ no production personal data"]
    end

    APP2 --> MAIL2
    APP2 --> ERR
    APP2 -.->|"only if SaaS IdP chosen"| IDP
    SYN -.->|"never"| DB2

    MAIL2 -.->|"POPIA §72 review<br/>before use"| X["Cross-border transfer"]
    ERR -.->|"POPIA §72 review"| X
```

- Hosting location + subprocessor list maintained as a living document (§10.1) —
  `docs/legal/07-subprocessor-and-transfer-register.md`.
- Any transfer of personal information outside SA is reviewed against **POPIA §72**
  *before* the supplier or region is used — resolved for hosting by **ADR-9** (GCP
  `africa-south1` for production = in-country; free-tier US for non-production holds
  **synthetic data only**, so no real PI crosses the border). Email/error-monitoring
  vendors remain unselected until their register rows are completed.
- Developer machines hold **synthetic data only**; production data is never copied into
  development by default (§9.1 secure development).

## D6 — Audit and correction flow (append-only guarantee)

```mermaid
flowchart LR
    ACT["High-risk action<br/>(verify, reverse, role change,<br/>export, config change)"] --> SVC{"Service checks<br/>authz + separation of duties"}
    SVC -->|"deny"| F1["403 + failed-access audit event"]
    SVC -->|"allow"| TX["DB transaction"]
    TX --> MUT["Update business row<br/>(controlled method only)"]
    TX --> HIST[("event_status_history<br/>INSERT only")]
    TX --> CORR[("event_correction<br/>old + new value, reason,<br/>actor, approver — INSERT only")]
    TX --> AUD[("audit_event<br/>actor, action, object,<br/>before/after, correlation id<br/>INSERT only")]
```

- The application DB role has **no UPDATE/DELETE grants** on history tables — the
  append-only rule is enforced by the database, not by convention.
- Corrections never mutate history out of existence; the event-detail timeline renders
  `status_history + corrections` as the authoritative story.
