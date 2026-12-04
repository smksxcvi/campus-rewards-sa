# Secrets Management

**Status:** Requirement — enforced by convention, CI checks and code review.
**Source:** brief §8.2 (CRSA-controlled accounts), §9.1 (no secrets in source), ADR-4, ADR-9
**Companion:** [`security-baseline.md`](security-baseline.md) · [`../architecture/google-cloud-deployment.md`](../architecture/google-cloud-deployment.md)

---

## 1. Golden rules

1. **No credential, key, token, password or certificate is ever committed to git** — not in
   source, tests, fixtures, docs, screenshots, logs or issue text.
2. **`.env.example` contains placeholders only** (`YOUR_JWT_SIGNING_KEY_HERE`), never a real
   value. Real `.env` files are git-ignored (verified in `.gitignore`).
3. **Runtime secrets come from environment variables / Google Secret Manager** — never from
   the repository.
4. **No one asks the founder for passwords.** The founder creates credentials in their own
   console (GCP, GitHub, domain registrar) and never sends them to anyone.
5. **No downloadable service-account JSON keys** — use attached service identities /
   Workload Identity Federation instead.

## 2. Secret inventory (CRSA)

| Secret | Used by | Where it lives | Rotation |
|---|---|---|---|
| `DATABASE_URL` / DB password | api | Secret Manager (prod), `.env` (local) | on staff change / annually |
| `JWT_SIGNING_KEY` | api | Secret Manager | quarterly, or on suspected compromise |
| `EVIDENCE_SIGNING_KEY` | api | Secret Manager | with JWT key |
| `EVIDENCE_SCAN_SECRET` | api + malware scanner callback | Secret Manager | on scanner change |
| `SMTP/EMAIL_API_KEY` (invites, resets) | api | Secret Manager | on vendor change |
| GCP service account (attached) | Cloud Run | IAM, no key file | n/a (managed identity) |
| GitHub Actions tokens | CI | GitHub secrets, scoped to least privilege | on revocation |
| Backup encryption passphrase (if client-side) | ops | founder's password manager + sealed envelope | annually |
| Founder password manager master | founder | founder's own manager | founder-owned |
| MFA recovery codes (platform admin) | founder | printed/offline, never digitised into repo | on use |

*New secrets are added to this table in the same PR that introduces them.*

## 3. Local development

```bash
cp .env.example .env      # placeholders
# fill .env locally — it is git-ignored; never paste values into chat/issues/PRs
```

- `.env` and `.env.*` (except `.env.example`) are in `.gitignore`.
- CI runs a **secret scan** (gitleaks/trufflehog-class tool) on every PR; a hit fails the build.
- If a secret *is* accidentally committed: rotate it **first**, then purge history, then note
  the incident — rotation is the only real remediation.

## 4. CI / GitHub

| Practice | Detail |
|---|---|
| Scoped tokens | least-privilege PATs / OIDC — no classic admin tokens |
| No long-lived cloud keys in CI | Workload Identity Federation from GitHub OIDC → GCP |
| Environment protection | production deploy job requires manual approval + environment-scoped secrets |
| Fork PRs | secrets are not exposed to workflows triggered from forks |
| Dependabot | enabled for actions + package ecosystems |

## 5. Runtime (GCP, per ADR-9)

- **Google Secret Manager** holds production secrets; the Cloud Run service account has
  `secretmanager.secretAccessor` on **only** the secrets it needs.
- Secrets are mounted as environment variables at container start; they are not written to
  disk by the app, not logged, and not returned by any API.
- **No secret values in Terraform state plaintext** where avoidable: create secret *shells*
  in Terraform, have the founder enter values in the console; mark sensitive variables.
- Access to a secret is itself an auditable event (Cloud Audit Logs).

## 6. Human access

| Rule | Detail |
|---|---|
| Unique accounts | no shared logins anywhere (GCP, GitHub, DB) |
| MFA | mandatory for GCP, GitHub, email, and CRSA privileged roles |
| Founder owns credentials | founder creates and stores all privileged credentials; the assistant never sees them |
| Offboarding | checklist: revoke GCP IAM, GitHub access, DB users, CRSA sessions, rotate shared secrets |
| Backup admin | at least one second person holds recovery access (brief: backup admin) — documented in the handover pack, not in git |

## 7. What is NOT a secret (avoid over-blocking)

- Public API base URLs, health endpoints, non-sensitive feature flags.
- The Firebase *client* config already public in the prototype (`google-services.json` API
  key is a client identifier, not a server credential) — noted only for completeness; the MVP
  does not use Firebase.
- Synthetic/seed data — must still never resemble real personal data.

## 8. Enforcement checklist

- [ ] `.gitignore` covers `.env*` (except `.env.example`), `*.pem`, `*.key`, `*.p12`,
      `google-services.json`, `*.jks`, `*.keystore`, `terraform.tfstate*`
- [ ] `.env.example` exists with placeholders and a comment block naming each variable
- [ ] CI secret scan green on every PR
- [ ] No service-account JSON keys exist in any environment (IAM → keys page shows none)
- [ ] Rotation procedure documented and tested once (change JWT key, confirm sessions
      behave as designed)
- [ ] This inventory table matches reality (reviewed each release)
