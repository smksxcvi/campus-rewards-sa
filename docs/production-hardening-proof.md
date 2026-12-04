# Production hardening — proof pack

Evidence that hardening is **implemented and tested**, separate from what still needs an
**external check**. (Not a substitute for the security acceptance checklist or a penetration
test.)

---

## Implemented + verified (tests/build green, in repo)

| Control | Evidence |
|---|---|
| Default-deny global guards (`JwtAuthGuard`, `RolesGuard`, `OrgScopeGuard`, throttler) | `apps/api/src/app.module.ts`; `docs/security/security-baseline.md` |
| Cross-tenant isolation | `apps/api/test/cross-tenant.spec.ts` (org A ≠ org B, no existence leak) — **green** |
| Tenant scoping in data layer (`org_id` on every query) | repositories require org; cross-tenant tests |
| Append-only audit at DB level | `apps/api/src/database/migrations/0007_append_only.sql` (revoke `UPDATE/DELETE/TRUNCATE`) |
| Append-only rewards ledger / history | `event_status_history`, `event_correction`, `reward_ledger_entry`, `audit_event` insert-only |
| Append-only corrections (originals preserved) | `event_correction`, `event_status_history`, golden-chain test |
| Idempotency | `idempotency_key` partial unique; `Idempotency-Key` on submissions; rewards pre-check + unique; transfer key |
| Argon2id passwords, no enumeration, uniform errors | `auth.service.ts` |
| MFA (TOTP) + one-time hashed recovery codes | `mfa.service.ts`, `mfa.controller.ts`, `mfa_recovery_code` |
| Lockout after 5 fails (15 min) + reset | `auth.service.ts`, `failed_login_count`/`locked_until` |
| Session hygiene | 15-min access + rotating refresh; `SameSite=Strict` `httpOnly`; **revocation** (`sessions_revoked_at` vs `iat`); admin-level fields |
| Rate limiting | `@nestjs/throttler`, per-route on credentials |
| No hardcoded secrets (upstream + this repo) | `CRSA_DEMO_PASSWORD`; production `JWT_SIGNING_KEY` check; no committed keys; `.env.example` placeholders; `.data/` ignored; `safety.ts` local-DB guard |
| Evidence privacy | private store; SHA-256; MIME+size allow-list; scan hook; **HMAC signed expiring URLs**; no-store; traversal guard; access audit |
| Structured logging intent / no PII in logs | policy + `docs/security/security-baseline.md` S-33 |
| Backups process documented | `docs/security/backup-and-recovery.md` (RPO 24h/RTO 2BD) — **restore drill pending** |
| CI secret scan + build/test | `.github/workflows/ci.yml` |

**Test evidence:** `pnpm test` → **27/27 green**; API + web builds pass (this repo state).
Upstream `safety.spec.ts` (local-DB guard) included.

## Still requires external proof (NOT self-issued)

- Independent **penetration test** + triage.
- **Security acceptance checklist signed** (`docs/security-signoff-sheet.md`).
- **Tested production backup restore** (run documented drill).
- **Production monitoring/alerting + uptime + incident drill**.
- **GCP Secret Manager** in production; **PostgreSQL RLS** as defence-in-depth (pending; app-layer scoping proven).
- **CSRF double-submit** verified in a browser flow (SameSite + current design).
- **CI secret scan** actually run on GitHub + **branch protection** enabled.

## Honest scope

Production hardening **proof** = implemented controls + green tests + this checklist; it is
**not** a signed audit, a passed pen test, or a production deployment. None of those has
been claimed.
