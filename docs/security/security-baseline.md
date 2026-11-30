# Security Baseline

**Status:** Requirements for implementation — acceptance checklist must be signed before any
real users or real data are onboarded.
**Source:** brief §9 (security and access control), §12 (non-functional), [`../07-threat-model.md`](../07-threat-model.md), [ADR-3 (auth)](../decisions/ADR-3-authentication.md)
**Companion:** [`secrets-management.md`](secrets-management.md) · [`backup-and-recovery.md`](backup-and-recovery.md) · [`../architecture/system-architecture.md`](../architecture/system-architecture.md)

---

## 1. Principles

1. **Default deny.** No permission is granted implicitly; a missing guard fails closed.
2. **Server-side everything.** The browser is never trusted for identity, tenancy, roles,
   amounts, weights or status transitions.
3. **Least privilege**, for humans (IAM/RBAC) and machines (service accounts).
4. **Defence in depth**: authentication → authorisation → tenant scoping → validation →
   audit → monitoring.
5. **No secrets in source**, ever ([`secrets-management.md`](secrets-management.md)).
6. **Append-only audit** — the audit trail is evidence, not a log file.
7. **Fail loudly, log safely** — structured logs contain no personal data or credentials.

## 2. Control set

### 2.1 Identity & authentication (ADR-3)

| ID | Control | Implementation |
|---|---|---|
| S-01 | Unique accounts, no shared logins | unique email per org + platform; invitation flow |
| S-02 | Strong password hashing | Argon2id, per-user salt, tuned parameters |
| S-03 | MFA for privileged roles | TOTP required for `platform_admin`, `org_admin`; recovery codes hashed |
| S-04 | Rate limiting + lockout | `@nestjs/throttler`; stricter limits on login/OTP/reset; lockout after N failures with backoff |
| S-05 | No account enumeration | uniform responses/timing for login, reset, lookup |
| S-06 | Secure recovery & invites | single-use, expiring, hashed tokens; forced password change on first login |
| S-07 | Session hygiene | 15-min access JWT; rotating opaque refresh token with reuse detection; revocation on password/role change; admin "revoke all sessions" |
| S-08 | Transport security | HTTPS only (TLS 1.2+), HSTS, secure cookies, no mixed content |

### 2.2 Authorisation & tenancy

| ID | Control | Implementation |
|---|---|---|
| S-10 | Server-side RBAC, default-deny | global `RolesGuard`; explicit `@RequiredRoles` per route; public allow-list limited to `/healthz` |
| S-11 | Org/site scoping | `OrgScopeGuard` derives `organisation_id`/`site_ids` from the verified session; repositories require an org predicate |
| S-12 | Defence in depth | PostgreSQL Row-Level Security on `collection`, `transfer`, `evidence_file` |
| S-13 | Privilege separation | role grants are per-organisation; `platform_admin` is audited and MFA-gated |
| S-14 | Cross-tenant test suite | automated tests proving org A's principals cannot read/write org B — runs in CI, must be green to merge |
| S-15 | Status transitions | verification/acceptance/rejection/transfer state machines enforced server-side; no client-supplied status |

### 2.3 Input, output & application security

| ID | Control | Implementation |
|---|---|---|
| S-20 | Validation | shared Zod schemas on every request body/query; reject unknown fields |
| S-21 | Mass-assignment protection | DTOs whitelist fields; `organisation_id`, `id`, `created_at` never client-settable |
| S-22 | Injection defence | parameterised SQL only (ORM); no string-built SQL; reporting views take bound parameters |
| S-23 | CSRF | `SameSite=Strict` cookie + double-submit token on mutations |
| S-24 | File upload safety | MIME/extension allow-list, size cap, random server-generated names, SHA-256 recorded, malware-scan hook, EXIF strip, stored private |
| S-25 | Idempotency | `Idempotency-Key` on submission endpoints; unique constraint prevents duplicates |
| S-26 | Error handling | uniform problem+JSON; stack traces never returned; detailed errors server-side only |
| S-27 | Dependencies | lockfile committed; CI dependency + secret scanning; timely patching |

### 2.4 Audit & monitoring

| ID | Control | Implementation |
|---|---|---|
| S-30 | Append-only audit | `audit_event` table: no UPDATE/DELETE grants; captured in the same transaction as the change |
| S-31 | Audit coverage | login/MFA/role change, create/update/delete of domain objects, verification decisions, exports, DSR actions, evidence access |
| S-32 | Audit fields | who, what, when (UTC), org/site, object id, before/after diff (redacted), request id, source IP |
| S-33 | Structured logging | JSON logs with request id; **no PII, no tokens, no file contents** |
| S-34 | Alerting | auth-failure spikes, 5xx rate, export volume, budget alerts, uptime failure |
| S-35 | Evidence access logging | every signed-URL issuance and evidence download is audited |

### 2.5 Infrastructure & data (ADR-9, backup doc)

| ID | Control | Implementation |
|---|---|---|
| S-40 | CRSA-owned accounts | all GCP projects under SMKSXCVI organisation; no developer-owned resources |
| S-41 | Environment separation | three projects; synthetic data only outside production |
| S-42 | Encryption | TLS in transit; Cloud SQL + Storage encryption at rest (Google-managed keys to start) |
| S-43 | Private data stores | no public DB endpoint; buckets with uniform access and no allUsers/allAuthenticatedUsers bindings |
| S-44 | Least-privilege IAM | per-service service accounts; no user-managed JSON keys (Workload Identity) |
| S-45 | Backups | daily + cross-region copy + **tested restore** ([`backup-and-recovery.md`](backup-and-recovery.md)) |
| S-46 | Secrets | Secret Manager for runtime; env placeholders only in git ([`secrets-management.md`](secrets-management.md)) |

## 3. Role → permission model (MVP)

| Role | Scope | Can do (summary) |
|---|---|---|
| `platform_admin` | all orgs (MFA mandatory) | org/site provisioning, platform config, audit read, DSR admin |
| `org_admin` | own org (MFA mandatory) | users/roles in org, sites, catalogue, reports, exports |
| `collector` | assigned sites | capture collections, upload evidence, submit |
| `verifier` | assigned sites | review queue, verify/reject with reasons, record weights |
| `transfers_officer` | own org | create transfers, attach downstream receipts |
| `finance_reporter` | own org | read reports, run CSV exports (no mutation) |
| `auditor` (optional) | own org | read-only audit + reports |

Students in the MVP are **not** issued privileged accounts; any participant-facing capture
uses a minimal, scoped flow added later. Full catalogue: `docs/04-data-dictionary.md`.

## 4. Security acceptance checklist (must pass before launch)

**Access control**
- [ ] S-10 default-deny proven: hitting an unguarded route without a role is 403
- [ ] S-11/S-14 cross-tenant suite green (org A ≠ org B for every tenant-scoped endpoint)
- [ ] S-03 MFA enforced for privileged roles; bypass attempts fail
- [ ] S-07 session revocation works (password change, role change, admin revoke)

**Data & files**
- [ ] S-24 malicious-file cases rejected (wrong MIME, oversized, double extension)
- [ ] Evidence URLs expire; a stale link returns 403; issuance is audited
- [ ] S-25 duplicate submission with same Idempotency-Key creates one record
- [ ] CSV exports contain only the requesting org's data; methodology header present

**Audit & logging**
- [ ] S-30 no UPDATE/DELETE possible on `audit_event` (DB grant test)
- [ ] S-31 every mutation produces exactly one audit row
- [ ] S-33 log scan shows no PII/credentials in application logs

**Infrastructure**
- [ ] `git log`/secret scan clean; `.env.example` placeholders only
- [ ] No public DB or bucket access; IAM least privilege verified
- [ ] Backup restore tested end-to-end within RTO
- [ ] Independent penetration test (budgeted in `docs/12-mvp-estimate.md`) completed and findings triaged

**Sign-off:** founder + implementer sign this checklist in the release PR before real data
is loaded. *Until signed, only synthetic data may be used.*

## 5. Incident response (pilot-scale)

1. **Detect** — alert or report → open an incident note with request id/time range.
2. **Contain** — revoke sessions/keys, block the endpoint, or pause deploys.
3. **Assess** — was personal information exposed? If POPIA-relevant, this starts the
   notification evaluation in [`../legal/04-data-breach-notification-plan.md`](../legal/04-data-breach-notification-plan.md)
   (draft: notify the Information Regulator and affected data subjects as soon as reasonably
   possible — qualified legal advice required).
4. **Recover** — restore from backup if data was altered; re-run verification.
5. **Learn** — post-incident note, control gap → new checklist item.

## 6. Out of scope for MVP (explicitly not claimed)

WAF/CDN DDoS mitigation · bug bounty · formal SOC 2/ISO 27001 · hardware tokens (WebAuthn
deferred; TOTP now) · runtime RASP · full DLP. These are noted in
[`../11-risk-register.md`](../11-risk-register.md) as accepted/residual risks.
