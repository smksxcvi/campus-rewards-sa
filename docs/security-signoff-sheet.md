# Security acceptance — founder sign-off sheet

Printable companion to `docs/security/security-baseline.md` §4.
Tick what's verified, then sign. **Do not onboard real users or real data until signed.**

---

## Status at time of signing

| Check | Tick | Notes |
|---|---|---|
| `.git` scan: no credentials/secrets ever committed | ☐ | `.env.example` placeholders only |
| Default-deny + cross-tenant tests green (21/21) | ☐ | `apps/api/test/` |
| MFA available/enforced for admins in production | ☐ | ADR-3; production check `NODE_ENV=production` |
| `.env` / `.env.example` discipline; nothing sensitive in logs | ☐ | `docs/security/secrets-management.md` |
| Evidence storage private; expiring links; access audited | ☐ | (evidence module — confirm before relying on it) |
| Backups configured **and a tested restore** | ☐ | `docs/security/backup-and-recovery.md` |
| Monitoring + alerting configured | ☐ | `docs/security/security-baseline.md` S-33/34 |
| Incident/breach plan understood | ☐ | `docs/legal/04-data-breach-notification-plan.md` (draft) |
| Legal drafts reviewed with qualified adviser | ☐ | `docs/adviser-checklist.md` |
| Pen test completed & findings triaged (recommended for real-data pilot) | ☐ | not started |

## Sign-off

| Role | Name | Date | Signature |
|---|---|---|---|
| Founder | | | |
| Implementer | | | |
| Legal/privacy adviser (where required) | | | |

*Until signed, synthetic data only.*
