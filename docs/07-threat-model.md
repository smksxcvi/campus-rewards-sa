# 07 — Threat Model

**Project:** CRSA · **Phase:** 0 · **Source:** Brief §9 (security requirements), §9.2 (mandated scenarios), §13 (launch gates) · **extended per** November 2026 brief §2.1/§7.1/§9/§10 (§7 below)
**Status:** Proposed — lightweight pre-build threat model; a security review/penetration test remains a launch gate.
**Verification benchmark:** OWASP ASVS Level 2 or a documented risk-based equivalent (§9.1).

## 1. Scope and approach

- **System:** CRSA web app + REST API + PostgreSQL + object storage + background jobs,
  hosted in a CRSA-owned account (ADR-4/ADR-9).
- **Method:** scenario-based — the eight scenarios mandated by §9.2, plus assets, trust
  boundaries (see `06-data-flow-diagrams.md`), and abuse cases from §9.1.
- **Out of scope for this document:** physical security of CRSA offices; legal
  determinations (flagged as CRSA action items).

## 2. Assets worth protecting

| Asset | Class | Impact if compromised |
|---|---|---|
| Tenant operational data (events, transfers, quantities) | Confidential | Cross-partner leakage; loss of reporting trust; commercial harm |
| User credentials, MFA secrets, session tokens | Restricted | Account takeover → full tenant visibility |
| Personal information (contact details, privacy requests, consent) | Restricted | POPIA breach; Regulator notification duty |
| Evidence files (photos/documents) | Internal/Restricted | Tampering undermines chain of custody |
| Audit trail | Confidential | Loss of accountability; undetectable tampering |
| Impact factors & report definitions | Internal | Wrong or indefensible public claims |
| Secrets (DB, storage, API keys, signing) | Restricted | Total system compromise |
| Backups | Restricted (contains all) | Ransomware/wipe → RPO/RTO breach |

## 3. The eight mandated scenarios (§9.2) → controls → tests

### T1 — Account compromise
| | |
|---|---|
| **Threat** | Stolen password, phishing, session hijack, MFA bypass → attacker acts as a legitimate user. |
| **Controls** | Argon2id hashing; rate-limited login; generic errors (no account enumeration); MFA for all CRSA privileged roles; idle + absolute session expiry; session revocation on password/role change; secure reset flow (single-use, expiring, no token in logs/URLs that leak via Referer); invitation expiry; login/failure audit events with alerting (§9.1). |
| **Abuse cases** | Password spraying, reset-token reuse, session fixation, remember-me token theft. |
| **Tests** | Auth test suite: lockout after N failures; reset token single-use; MFA enforced for admin role; session invalid after password change; no user enumeration via timing/error differences. |

### T2 — Cross-tenant leakage
| | |
|---|---|
| **Threat** | User from Partner A reads Partner B data by changing URL/record ID/API parameter/report filter/export request (§13). |
| **Controls** | Every tenant row carries `org_id`; repository layer requires a scope predicate; deny-by-default RBAC + `org_scope_grant`; server-side authz on **every** request, export and record lookup; receiver visibility via `receiver_org_id` only; exports row/field scoped. |
| **Abuse cases** | IDOR on event/transfer/report IDs; report filter injection; export scope escalation; IDOR via evidence object keys; audit-log cross-tenant reads. |
| **Tests** | **Mandatory cross-tenant suite:** for every entity and every read/mutation/export endpoint, a Partner A principal must receive 403/404 (not data) when targeting Partner B IDs — including "change the UUID in the URL". Failures block merge. |

### T3 — Fraud (submissions, weights, rewards)
| | |
|---|---|
| **Threat** | Duplicate submissions, impossible weights, high-frequency spam, self-verification, site-permission mismatch, large manual adjustments, reward reversals (§4.3). |
| **Controls** | Idempotency keys (unique constraint); plausible-weight validation + `gross ≥ tare`; submitter ≠ verifier with documented override reason; rule-based suspicion flags routed to **human review** — no opaque auto-decisions; device/calibration metadata captured; manual measurements labelled manual. |
| **Abuse cases** | Retry storms creating duplicates; operator inflating weights; verifier approving own submissions; CSV import replay. |
| **Tests** | Same idempotency key twice ⇒ one row; weight validation rejects `tare > gross`; self-approval blocked where configured; import replay blocked by dedupe. |

### T4 — Insider misuse
| | |
|---|---|
| **Threat** | Privileged user exports personal data, alters records, or views other tenants; developer reads production data. |
| **Controls** | Least privilege; time-limited, approved, logged production support access reviewed after the task (§9.2); MFA for privileged; export permissions separately granted + logged + re-auth for bulk; high-risk actions require audit reason; access-review function (§3.1); no shared admin accounts; synthetic data in non-production. |
| **Abuse cases** | Bulk export of contact data; disabling audit logging; role self-escalation; support access left open. |
| **Tests** | Role change writes audit event; export requires grant; audit tables reject UPDATE/DELETE from the app role; support-access grants expire automatically. |

### T5 — Malicious uploads (evidence)
| | |
|---|---|
| **Threat** | Malware in evidence files; polyglot files; huge files exhausting storage; EXIF leaking identity/location; guessable public URLs (§13 files gate). |
| **Controls** | Allowlisted content types + size limits; private bucket; **random object names**; SHA-256 checksum; malware scan before any read link; short-lived presigned URLs after permission check; EXIF stripping; retention-based deletion; photos of materials only (§4.3). |
| **Abuse cases** | `.html`/`.svg` stored and served inline (XSS); scan bypass via re-upload; URL guessing; content-type spoofing. |
| **Tests** | Rejected types/oversize files fail; blocked-scan file issues no link; object key returns 403 without permission; served files use `Content-Disposition: attachment` + safe `Content-Type`. |

### T6 — Data export abuse
| | |
|---|---|
| **Threat** | Over-broad CSV export leaking personal/commercial data beyond the requester's scope; export links shared onward. |
| **Controls** | Separate export permission; scope + date-range limits; row/field filtering server-side; every export logged (`report_export`); expiring links; re-authentication for bulk; **no personal data in reporting views at all** (D3 boundary). |
| **Abuse cases** | Filter manipulation; link sharing after expiry; exporting "everything" via empty filters; brand analyst pulling person-level rows. |
| **Tests** | Export contains only in-scope fields/rows (golden-file tests per role); expired link 403; export without grant 403; export appears in audit log. |

### T7 — Device spoofing (weighing devices / integrations)
| | |
|---|---|
| **Threat** | Forged device readings, replayed integration payloads, fake calibration status. |
| **Controls** | Phase 1 is manual/import — device identity is a recorded field, not trusted input; integration ports require idempotency keys + source authentication when Phase 3 lands; measurement method recorded and displayed; manual labelled manual; device/calibration metadata stored for audit. |
| **Abuse cases** | Claiming `device` method for a manual entry to appear "verified"; CSV import claiming a false source system. |
| **Tests** | Measurement-method field is a controlled enum; import provenance (`source_system`) recorded and shown in report headers. |

### T8 — Backup loss / ransomware
| | |
|---|---|
| **Threat** | Backups deleted, encrypted by ransomware, or unrestorable → breach of RPO 24h / RTO 2 business days (§12). |
| **Controls** | Automated encrypted backups; **separate failure domain** where practical; restricted restore permissions; documented recovery steps; retention limits; **regular restore tests with recorded outcome** (launch gate §13); restore-test in staging using synthetic data. |
| **Abuse cases** | Backup creds = app creds (ransomware reaches both); restore never tested; backup of encryption keys stored with data. |
| **Tests** | Quarterly documented restore test; backup credentials scoped separately; recovery steps executable by CRSA, not only the developer (§14.1 handover). |

## 4. Additional abuse cases (§9.1 and beyond)

| # | Scenario | Control |
|---|---|---|
| A1 | SQL injection via filters/search | Parameterised queries (ORM/query builder), no string-concat SQL; WAF/rate limits at edge. |
| A2 | CSRF on state-changing endpoints | SameSite cookies + CSRF tokens where cookie auth is used; CORS allowlist (§9.1). |
| A3 | CORS misconfiguration allowing third-party reads | Explicit allowlist; credentials mode restricted. |
| A4 | Session/cookie theft via XSS | Output encoding, CSP, no `innerHTML` with user data; HttpOnly + Secure cookies. |
| A5 | Privilege escalation via role parameter tampering | Roles from DB/session only, never from request body; server re-checks per request. |
| A6 | Denial of service / credential compromise | Rate limiting, request size limits, health checks, incident plan (§9.1 availability). |
| A7 | Secrets committed to the repository | Pre-commit + CI secret scanning; secrets manager only (§9.1). |
| A8 | Dependency supply-chain compromise | Dependency scanning in CI; monthly critical/high vulnerability review; expedited fixes for exploited/internet-exposed criticals (§9.2). |
| A9 | Audit trail tampering by app-level compromise | Insert-only DB grants; logs protected from ordinary-user edits; alert on high-risk activity (§9.1). |
| A10 | Log leakage of personal data/tokens | Structured logging with field allowlist; no passwords/tokens/PII in lines (§8.1, §10.2). |
| A11 | Report re-identification of small cohorts | Small-cohort suppression + disclosure review before release (§10.3). |
| A12 | CSV formula injection into Excel | Escape leading `= + - @` in exported cells. |
| A13 | Race condition double-verification | Optimistic concurrency (`record_version`) → conflict state (Appendix A). |
| A14 | Offline/dropped-network duplicate submit | Idempotency key + draft persistence (§7.1 mobile). |

## 5. Pre-launch threat-model checklist (§9.2 "lightweight threat model")

Covered above: account compromise ✅ · cross-tenant leakage ✅ · fraud ✅ · insider
misuse ✅ · malicious uploads ✅ · data export abuse ✅ · device spoofing ✅ · backup
loss ✅.

**Launch-gate deliverables beyond this document:**
1. Independent penetration test or qualified security review before launch (§9.1).
2. Incident response plan with named decision owners, emergency contacts, containment,
   evidence preservation, recovery, and an external notification decision process (§9.2).
3. No known critical/high findings unresolved without written CRSA risk acceptance +
   time-bound remediation plan (§13).

## 6. Control ↔ requirement traceability

| Brief §9.1 control area | Where implemented | Where tested |
|---|---|---|
| Identity & authentication | ADR-3, `04` §4 | Auth test suite (T1) |
| Authorisation (RBAC + scope, deny default) | `01` §5, `03` §3.1, `org_scope_grant` | **Cross-tenant suite (T2)** |
| Encryption | ADR-4/ADR-9 (TLS ≥ 1.2, at-rest, managed keys) | Config review + scan |
| Secrets | ADR-4 secrets manager | Secret scanning CI (A7) |
| Input & API safety | Zod server validation, parameterised queries, CORS allowlist, rate/size limits | Unit + integration + pen test (A1–A6) |
| Audit & monitoring | `03` §3.4 insert-only tables, ADR-8 | Audit tests (T4/A9) |
| Secure development | PR review, dependency+secret scan, env separation, synthetic data only | CI pipeline |
| Backup & recovery | ADR-4, T8 | Quarterly restore test |
| Availability & abuse | Rate limiting, health checks, incident plan | Load/abuse tests (A6) |
| File privacy | ADR-7, D4 | File tests (T5) |
| Third parties | Subprocessor inventory (`08` §5) | Pre-enable review |
| Testing | Unit/integration/E2E/authz/abuse/dependency/security + pen test | §13 acceptance checklist |

## 7. New-brief threat additions (November 2026)

| # | Threat / abuse case | Why it's new | Control | Test |
|---|---|---|---|---|
| N-1 | **Points forgery** — client-side or API attempts to award/adjust points without a verified source event (the Flutter demo allowed exactly this) | Rewards now in Phase 1 (E14) | Server-side awarding only, from verified events via versioned rules; append-only ledger; no client-writable balance | E14.2/E14.3 tests; API rejects balance writes |
| N-2 | **Duplicate rewards via re-import/retry** (same device file or event replayed) | Device imports + idempotency (E13.10) | Unique `external_reference` + `idempotency_key`; award tied to source event uniqueness | Re-import golden test creates one award |
| N-3 | **Double-counted physical material through funding attribution** (60/40 PRO/brand split reported as 2× kg) | Three-ledger model (§7.1) | Physical kg counted once; attribution only as labelled allocation; report tests assert kg in = kg out | E15.7 golden test |
| N-4 | **Sponsor/university over-reach** — sponsor or institution user pivots to personal student data or other tenants' commercial terms | New portals (E16) + commercial records (E15) | Aggregate-by-default dashboards; sponsor scope limited to own campaign; commercial fields hidden per direction; cross-tenant suite extended to commercial entities | E15.8 + E1.7 suite |
| N-5 | **Stage laundering** — reporting "recycled" from deposit/collection data, or zero-filling unknown downstream | New brief §2.2/§11 honesty rules | Only `recovery_confirmation` feeds recycled; unknown ≠ zero enforced in views/exports | E13.6/E13.8 golden tests; E8.3 |
| N-6 | **Weight-source spoofing** — labelling an estimate as device-measured, or editing weights in place | New brief §9 | `measurement_source` recorded per weight; reconciled weights supersede, originals retained | E13.9 test |
| N-7 | **Restricted-fund misuse** — restricted programme/reward money surfaced or spent as unrestricted income | New brief §2.3 financial distinction | Restriction flag on commitments; allocations/spend draw down restricted pools; reports separate states | E15.4/E15.5 tests |
| N-8 | **Offline sync replay/duplication** | Offline capture (E13.11) | Idempotency keys + conflict detection on sync; duplicates flagged not merged silently | Offline → sync twice test |
| N-9 | **Website truthfulness abuse** — marketing site presents planned features as live (reputation/compliance) | New brief §6/§19 | Feature-status labels audited against implemented-and-tested list at release | E16.6 review gate |
