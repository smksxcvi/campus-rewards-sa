# 08 — Privacy & South African Compliance Review (POPIA)

**Project:** CRSA · **Phase:** 0 · **Source:** Brief §10 (privacy and SA compliance), §10.1–10.4, §2.1 (privacy by design)
**Status:** Technical capability review — **not legal advice.** CRSA must confirm role allocation,
notices, PAIA, operator agreements, reward terms, retention and cross-border questions with
its legal/privacy adviser before live personal information is collected (§10).

> **November 2026 updates:** named pilot = **University of Pretoria** (material streams PET,
> HDPE #2, metal) — apply institution-specific overlays via `legal/06`; hosting decided
> (GCP `africa-south1`, see table in §5); new-brief visibility rules apply — **sponsors see
> aggregated/de-identified campaign data by default** (§5.5), university dashboards are
> aggregate-by-default (§5.2), and the eight working drafts in `docs/legal/` are the
> operational follow-through (all `pending-qualified-review`).

> "The developer must provide technical capabilities that make compliance possible;
> software alone does not make the organisation compliant." — §10

## 1. Design position (from the brief)

- **Minimise:** collect the minimum personal information needed; fields optional unless
  necessary.
- **Separate:** identifiable account data lives behind a different access boundary from
  operational transactions and reporting (`06-data-flow-diagrams.md` D3).
- **Pseudonymise:** use identifiers instead of names wherever possible; no national ID /
  DOB / student number by default.
- **Never sell** identifiable user-level personal information as a data product (§6.3).
- **Purpose-bound:** every field has a documented purpose, access role and retention rule.

## 2. Data inventory with purpose, lawful basis and retention

| Personal data | Where stored | Purpose (documented) | Proposed lawful basis* | Access roles | Retention |
|---|---|---|---|---|---|
| Name (if collected) | `user_account` only | Account identification, support | Contract / legitimate interest | CRSA admin, own user | Account life + 1 year |
| Contact email | `user_account` | Login, invites, security messages, support | Contract | CRSA admin, own user | Account life + 1 year |
| Authentication credentials (hash, MFA secret, sessions) | `user_account` / auth store | Authentication | Contract / legal obligation (security) | System only | Account life; logs 90 days |
| Login/IP audit data | `audit_event`, auth logs | Security monitoring, incident response | Legitimate interest / legal obligation | CRSA admin (restricted) | 90 days (longer if incident) |
| Participant contact preference (Phase 2) | `participant_profile` | Chosen communication channel | Consent | Own participant, CRSA | Consent life + 2 years |
| Consent records | `consent_record` | Prove consent for specific purpose | Legal obligation (accountability) | CRSA admin | Consent life + 2 years |
| Privacy requests | `privacy_request` | Fulfil data-subject rights | Legal obligation | Privacy handler (restricted) | 3 years from closure |
| Evidence photos (may incidentally show people) | `evidence_attachment` | Prove material transaction | Contract / legitimate interest | Event-scoped roles | Default 1 year; materials/loads only — **faces/ID docs prohibited** |
| Submitter/verifier references | `collection_event.submitter_id/verifier_id` | Accountability for transactions | Contract | Scoped roles | Life of transaction record |

\* Lawful basis is **proposed** for CRSA's legal adviser to confirm per actual processing
activities (§10 opening note).

**Not collected by default** — see §4 below.

## 3. POPIA requirements → product/process response (§10.1)

| Requirement | Product / process response | Phase |
|---|---|---|
| **Purpose and minimisation** | Data inventory above; every field has purpose, collection point, lawful basis, access role, retention rule; fields optional unless necessary; data-subject-facing form labels say what's mandatory and why. | 0–1 |
| **Notice and openness** | Privacy notice rendered at point of collection + linkable from every form; explains what/why/mandatory/who receives/retention/transfers/rights/contact. Versioned (`notice_version` on consent rows). | 1 |
| **Consent where required** | Separate, timestamped, purpose-specific consent records; **marketing consent never bundled** with participation or service access; withdrawal supported as a first-class action. | 1 |
| **Data-subject rights** | Managed `privacy_request` workflow: access, correction, deletion/destruction, objection, withdrawal; identity verified proportionately; outcomes + deadlines recorded; staff-facing private queue. | 1 |
| **Information Officer & governance** | CRSA confirms Information Officer registration; product stores privacy contacts and a record of privacy responsibilities; PAIA/privacy materials reachable from the app. **CRSA action item.** | 0 (CRSA) |
| **Operator contracts** | Written agreements with developers, hosting, messaging vendors: instructions, confidentiality, safeguards, incident reporting, subprocessor approval, return/deletion. **CRSA action item** (legal). | 0 (CRSA) |
| **Security safeguards** | `07-threat-model.md` controls; periodic verification; documented security reviews. | 1 |
| **Security compromise (s.22)** | Breach procedure aligned to POPIA s.22 + Information Regulator guidance; escalation path so the responsible party can assess notification to the Regulator and affected data subjects as soon as reasonably possible where required. Incident plan names decision owners (§9.2). | 1 |
| **Cross-border processing (s.72)** | Subprocessor/hosting inventory (§5 below); any transfer outside SA reviewed against s.72 **before** using the supplier/region; ADR-9 compares an in-country option. | 0–1 |
| **Retention and destruction** | Retention by record category (`05` §5); automated deletion/de-identification where permitted; documented exceptions (audit, dispute, legal holds). | 1 |
| **Direct marketing (s.69)** | Marketing preferences separate; electronic direct marketing follows s.69; **never infer marketing consent from recycling participation.** Phase 1 sends only essential system/security messages. | 1 (minimal) |
| **Automated decisions** | If automated scoring ever affects reward eligibility/rights: legal review first, understandable reasons, route to challenge, meaningful human review. Phase 1 uses rule-based flags routed to humans — no opaque auto-denials (§4.3). | 1 (flags only) |

## 4. Data NOT collected by default (§10.2 checklist)

Enforced as product rules — a new field falling in this list requires documented use case
+ legal review before it can be added:

- [ ] ❌ South African ID number, passport number, date of birth — unless a documented
      use case and legal review establish necessity.
- [ ] ❌ Continuous GPS location, contact lists, device fingerprinting, behavioural
      tracking unrelated to verified collection and service operation.
- [ ] ❌ Photos, identity documents or facial images as **default** evidence of a material
      transaction.
- [ ] ❌ Student number or employee number where a pseudonymous CRSA identifier or
      institution-managed authentication meets the requirement.
- [ ] ❌ Personal information in log lines, report labels, QR payloads, URLs, filenames
      or general analytics events.
- [ ] ❌ National ID / DOB in `participant_profile` (Phase 2) by default.
- [ ] ❌ Marketing consent inferred from participation.

**Implementation hooks:** schema review in PRs checks new columns against this list;
`05-data-classification.md` assigns every field a class; logging uses a field allowlist.

## 5. Subprocessor / cross-border inventory (living document, §10.1)

| Provider category | Purpose | Data touched | Location | Contract (operator agreement) | s.72 review |
|---|---|---|---|---|---|
| Cloud host (**ADR-9 decided: Google Cloud**) | Compute, DB, storage, backups | All classes | **`africa-south1` (Johannesburg) for production** — in-country; dev/staging free-tier US holds **synthetic data only** | GCP terms + DPA | Not triggered for prod (in-country); non-prod holds no real PI by policy |
| Email provider | Invites, security messages | Name, email | **Not selected** — row required in `legal/07-subprocessor-and-transfer-register.md` before use | Required | Required if non-SA |
| Error tracking / monitoring | Reliability | Logs (no PII by allowlist) | **Not selected** — same gate | Required | Assess |
| Identity provider | Authentication | — | **Not applicable** — ADR-3: embedded auth, no external IdP in MVP (university SSO path kept open) | — | — |
| Malware scanning service (if not self-hosted) | File safety | File bytes | TBD (prefer self-hosted to avoid a transfer) | Required | Assess |
| Messaging (Phase 3: SMS/WhatsApp/push) | Notifications | Phone numbers | TBD | Required | Required |

**Rule:** no provider is enabled until access, location, security practices, retention and
contractual terms are assessed (§9.1 third parties).

## 6. Data-subject request (DSR) workflow — product design

```
User submits request (access | correction | deletion | objection | withdrawal)
        │  (from Privacy settings screen, or staff-entered on user's behalf)
        ▼
privacy_request row created ── status: open, due_by = received + statutory window
        ▼
Identity verification (proportionate): pending → verified | failed
        ▼
Handle: locate records across boundaries (user_account, transactions, exports, backups)
        ▼
Action: export / correct / delete-or-destroy / refuse with reason
        ▼
Record outcome + evidence of action taken; notify data subject
        ▼
status: fulfilled | rejected   (overdue requests flagged in Audit & privacy admin)
```

- Requests are visible only to the privacy-handling role (Restricted class).
- Deletion respects documented exceptions: audit trail, disputes, legal holds — the
  response explains what was retained and why.
- "What personal information is held about me" is answerable because the inventory (§2)
  maps every field to a table.

## 7. Privacy-by-design acceptance criteria (feeds `10-mvp-backlog.md`)

1. Privacy notice visible at point of collection; version recorded on consent rows.
2. Optional marketing consent is separate from service access.
3. Privacy requests can be logged, tracked, and show outcome + deadline.
4. Unneeded fields are not collected (§4 checklist enforced).
5. Identifiable data never appears in analytics exports or reporting views (D3).
6. Consent withdrawal is as easy as granting.
7. Small-cohort suppression applied to any aggregate release (default <10 people,
   confirmed after re-identification review).
8. Retention rules automated where permitted; exceptions documented.
9. Subprocessor inventory exists and is reviewed before any new provider is enabled.

## 8. Related SA law — items for CRSA's legal adviser (§10.4)

| Law | Why it matters here | Action |
|---|---|---|
| **POPIA, Act 4 of 2013** | Primary privacy framework: lawful processing, security safeguards, participation, cross-border (s.72), breach (s.22), marketing (s.69). | Confirm role allocation (operator vs responsible party) with each institution/brand; approve notice; register Information Officer. |
| **PAIA, Act 2 of 2000** | Access-to-information procedures; PAIA manual may apply. | Provide a process to locate, assess and respond to record requests; keep PAIA materials accessible. |
| **Cybercrimes Act 19 of 2020** | Evidence preservation and incident escalation. | Legal/security advisers confirm reporting/response duties for actual incidents. |
| **ECTA, Act 25 of 2002** | Electronic records, transactions, online terms, evidence of electronic actions. | Review terms + record retention. |
| **Consumer Protection Act 68 of 2008** | Reward terms, expiry, eligibility, complaints, promotional mechanics (Phase 2). | Review reward terms before Phase 2 launch. |
| **NEMA: Waste Act 59 of 2008** | Credible records of waste type, quantities, movement, recovery. | Software supports records; it does **not** replace permits/licences/statutory reporting. |
| **Payments / stored value** | If rewards become cash-equivalent/transferrable. | Specialist payment/financial/tax/consumer-law review **before** implementation (Phase 2 gate). |

## 9. Explicit CRSA action items (owners outside the dev team)

1. Obtain SA legal/privacy advice on role allocation, privacy notice, PAIA manual,
   operator agreements, reward terms, retention schedule, cross-border providers,
   environmental claims, payment-like functionality.
2. Confirm Information Officer registration and governance responsibilities.
3. Execute operator agreements with all subprocessors in §5.
4. Approve retention periods (`05` §5) — engineering defaults need legal confirmation.
5. Run the re-identification risk review that sets the small-cohort suppression threshold.
