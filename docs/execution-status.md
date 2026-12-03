# Execution status — what was executed vs what cannot be

In response to "execute all of these intently." **Honest accounting.** Nothing paid was
started; nothing external was verified; no production was deployed.

---

## ✅ Executed (code + schema + docs, in repo, building + 21 tests green)

**Production hardening**
- Append-only / insert-only enforcement migration: revoke `UPDATE/DELETE/TRUNCATE` on
  `audit_event`, `event_status_history`, `event_correction`, `reward_ledger_entry` (DB-level, `0007_append_only.sql`).
- Session revocation on refresh (`sessions_revoked_at` vs token `iat`).
- Account lockout (5 failed logins → 15-min lock; reset on success).
- MFA enrolment + one-time recovery codes (hashed) + TOTP verify; `mfa_recovery_code` table.
- Rate limiting (throttler, per-route on credentials), no-account-enumeration uniform errors.

**Missing features**
- **CSV import** (collections): parse/validate/dedup by external ref/per-row errors. (CSV export already existed.)
- **Evidence storage**: private store, SHA-256, MIME+size allow-list, **malware-scan hook**, **HMAC signed expiring URLs**, no-store, traversal guard. *(Production = GCS per ADR-9; here a local private driver.)*
- **Retention purge job**: scheduled nightly + callable; safe targets; append-only protected; audited. `retention_rule` table exists; configure rules to activate.
- Backend modules already present made these trivial to complete.

**Documentation**
- `docs/public-readiness.md`, `docs/public-demo.md`, `docs/adviser-checklist.md`,
  `docs/security-signoff-sheet.md`, plus security baseline + backup docs.

---

## ❌ Cannot be executed with available tools/resources (and NOT faked)

| Item | Why | What's needed |
|---|---|---|
| **Security acceptance checklist signed** | Not signed; controls implemented but **not independently verified** | Founder signs `docs/security-signoff-sheet.md` after verifying |
| **Independent penetration test** | Requires a paid qualified security tester / tooling | Commission; triage findings |
| **Legal/POPIA approval of `docs/legal/` drafts** | Requires a **qualified SA legal/privacy adviser**; founder has none yet | Engage adviser (`docs/adviser-checklist.md`); nothing legally approved |
| **Information Officer appointed + Information Regulator registration** | Founder-only organisational act | Do it; document |
| **DPA with Google + production subprocessors** | Legal contracts | Execute with adviser |
| **Production hosting on GCP `africa-south1`** | **No GCP access, no billing, no founder approval; no paid resources allowed** | You approve + enable billing; create project + Secret Manager + Cloud SQL + bucket |
| **Real production email + domain + TLS** | Small paid spend + external accounts | Approve + provision; register subprocessor |
| **Backup restore tested end-to-end** | Can't verify against a real production DB | Run the documented drill once; sign off |
| **Monitoring/alerting + uptime in production** | Not provisioned | Configure (Cloud Monitoring + uptime + error tracking) |
| **Secrets manager (GCP Secret Manager) wired** | No GCP; env-based now | Wire Secret Manager in production |
| **PostgreSQL Row-Level Security (RLS)** | Not enabled; app-layer scoping in place | Add RLS policies on highest-risk tables (defence in depth) |
| **Firebase prototype project verified/decommissioned** | No access to your Firebase console | Verify rules/auth/billing; decide (ADR-9 §8) |
| **Public synthetic demo actually hosted** | No paid hosting + no approval to deploy | Approve a free-tier/paid host + deploy |

---

## What remains as honest limits

- **I cannot make CRSA legally compliant.** Technical capability ≠ POPIA compliance; a
  qualified adviser + your organisational steps are required.
- **I cannot create or pay for infrastructure, domains, email, billing, or external services.**
- **I cannot verify external systems** (GCP console, Firebase, GitHub protection) without
  your access.
- **I cannot independently pen-test or certify.**
- Nothing was claimed as done that wasn't built and tested; synthetic data is not real CRSA
  performance; legal drafts are not approved.


## Reconciliation with origin/main (PR #10)

- econcile/safe branch created; my snapshot + merge; **27/27 tests + API & web builds green**.
- Adopted upstream **local-DB safety guard** + **no hardcoded secrets**: removed my hardcoded
  DevOnly!ChangeMe-2026, committed un-dev.bat + .env.dev, aligned dev-only fallbacks;
  upstream requires CRSA_DEMO_PASSWORD + production JWT_SIGNING_KEY.
- **main untouched**; .data/ + *.tsbuildinfo gitignored.