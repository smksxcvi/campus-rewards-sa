# ADR-3: Authentication — Embedded app auth with MFA

**Status:** Approved by founder (SMKSXCVI Product Owner)
**Decided:** November 2026 · **Supersedes:** Phase 0 `docs/02-architecture.md` ADR-3 (which recommended a single auth approach with two variants and was left for selection)
**Related:** `docs/architecture/system-architecture.md`, `docs/security/security-baseline.md`, `docs/security/secrets-management.md`

---

## 1. Context

CRSA's users are students, collectors, staff, organisation administrators and platform
administrators, across multiple tenant organisations. Authentication must:

- Use a **well-maintained authentication framework** — no custom cryptography.
- Support **multi-factor authentication (MFA)**, mandatory for platform administrators and other
  privileged roles.
- Enforce **unique user accounts** (no shared logins) and **server-side, default-deny
  authorisation** with organisation and site scoping.
- Support **secure password recovery, account invitations and session lifecycle** (expiry,
  revocation, admin-initiated reset).
- Keep **rate limiting and brute-force protection** on all credential endpoints.
- Keep the **auth subsystem separate from the internal user/permissions model** where practical,
  so identity can be swapped without rewriting authorisation.
- Not implement Keycloak in this MVP (correctly judged as early complexity), while keeping a
  future university SSO path open.
- Be provable by automated security acceptance tests before launch.

## 2. Decision

**Use an embedded, framework-native authentication module inside the CRSA backend (NestJS),
with TOTP-based MFA for privileged roles — self-hosted, no external identity provider in the
MVP.**

Concretely:

| Concern | Choice |
|---|---|
| Framework | NestJS **`@nestjs/jwt` + passport strategies** (password strategy, refresh-token rotation) |
| Password hashing | **Argon2id** (via `argon2` npm package) — memory-hard, OWASP-recommended |
| MFA | **TOTP (RFC 6238)** via `otplib`, one-time recovery codes (hashed at rest), enforced by role |
| Sessions | Short-lived **access JWT (15 min)** + rotating **refresh token (opaque, stored hashed, revocable)** in an `httpOnly`, `Secure`, `SameSite=Strict` cookie |
| User storage | `app_user` table inside the CRSA PostgreSQL schema — the **same store as all other data**, so tenant scoping is a single query constraint |
| Rate limiting | `@nestjs/throttler` global + stricter per-route limits on login, OTP verify, reset and invitation endpoints |
| Account lifecycle | Admin-invited activation, forced password change on first login, admin password reset (user re-sets via emailed one-time link), account lock after consecutive failures |
| Authorisation | **Server-side RBAC guard** (`RequiredRoles` decorator + `OrgScopeGuard`), default-deny, evaluated after authentication; every query filtered by `organisation_id` / `site_id` from the *authorised session*, never from client-supplied identifiers |

### Why not the alternatives

| Rejected option | Why rejected |
|---|---|
| **Keycloak / external IdP** | Premature operational complexity and a second system to secure and back up at pilot scale. The architecture keeps the auth boundary narrow so this can be revisited (see §5). |
| **Firebase Auth (as in the prototype)** | Couples the system of record's identity to a supplier-owned backend and a separate data model; conflicts with PostgreSQL-as-system-of-record and supplier-independence (R-02). Noted in the audit as an existing-asset question for the founder. |
| **OAuth/OIDC against a university IdP now** | No university partner is contracted in Phase 1; building the adapter before a partner exists is speculative. Path kept open (§5). |
| **Session cookies only (server-side sessions)** | Also a valid, simpler option; rejected only because the approved architecture uses a stateless API intended to also serve the PWA and (later) mobile clients, where rotating refresh tokens are the standard pattern. Server-side sessions remain a fallback if the token design is questioned in review. |
| **Custom crypto / roll-your-own OTP** | Explicitly prohibited by the brief; all primitives come from maintained libraries. |

## 3. How the separation from the internal model works

```
┌────────────────────────────┐      ┌──────────────────────────────────┐
│  Identity (auth module)    │      │  Authorisation (domain module)   │
│  ─────────────────────     │      │  ────────────────────────────    │
│  credentials, password     │      │  role assignment per org/site    │
│  hash, MFA secret,         │ ───▶ │  permission catalogue            │
│  sessions/refresh tokens   │      │  org_id / site_id scoping rules  │
│  login, reset, invites     │      │  default-deny RBAC guards        │
└────────────────────────────┘      └──────────────────────────────────┘
   "who is this?"                       "what may they do, where?"
```

- The auth module issues a **verified principal** (`userId`, `orgId`, `siteIds`, `roles`,
  `mfaComplete`) and nothing else.
- The authorisation module decides using only that principal plus server-side state.
- Swapping the identity source later (university SSO, or an IdP such as Keycloak) means replacing
  only the first box: the principal shape and all guards stay the same.

## 4. Security requirements bound to this decision

1. **MFA is mandatory** for `platform_admin` and `org_admin`, and available (encouraged) for all
   other staff roles. Students in the MVP are not issued privileged accounts.
2. **No shared accounts.** Uniqueness enforced on `app_user.email` per organisation + platform.
3. **Default deny.** A route with no explicit role requirement is denied; a bug that forgets a
   guard must fail closed (guard registered globally, allow-list only for explicitly public
   routes such as health checks).
4. **Tenant isolation in the data layer**, not only the controller: repository helpers require an
   `orgId` argument; cross-org access tests are part of the security acceptance checklist.
5. **No secrets in source.** JWT signing material comes from environment/Secret Manager;
   `.env.example` holds placeholders only. See `docs/security/secrets-management.md`.
6. **Rate limiting + lockout + audit** on every credential endpoint; all auth events
   (login success/failure, MFA enrol/verify, reset, invite, role change) are written to the
   append-only audit log.
7. **Session hygiene:** 15-minute access tokens, refresh rotation with reuse detection, admin
   ability to revoke all sessions for a user, automatic expiry after inactivity.
8. **Recovery flows never leak account existence** (uniform responses and timing on
   login/reset/lookup).

These are verified by the security acceptance checklist in `docs/security/security-baseline.md`.

## 5. Future path (kept open, not built)

- **University SSO:** an OIDC strategy can be added as an alternative "identity provider" that
  maps the external subject onto an internal `app_user`. Roles and org scoping remain internal —
  the IdP only asserts identity. No schema change expected beyond an `external_identity` table.
- **Keycloak:** remains a valid choice if/when the platform must federate multiple institutional
  IdPs at scale; the narrow auth boundary makes this a contained change.

## 6. Consequences

**Positive:** one system to secure and back up; tenant scoping lives next to the data; MFA and
rate limiting are straightforward to implement and test; no supplier-held credentials; the
identity/authorisation split preserves future flexibility.

**Negative/accepted:** we own password recovery, invitation and lockout UX (more code to test
than delegating to an IdP); TOTP MFA requires users to have an authenticator app (mitigated with
recovery codes and clear onboarding copy); if a university later *requires* its own IdP, we will
need an OIDC integration (scheduled as post-MVP).

**Risks:** MFA enrolment friction for admins (accepted — privileged roles only); token design
bugs (mitigated by rotation + reuse detection + security tests).

## 7. Manual steps only the founder can do

| # | Action | Where the result is stored |
|---|---|---|
| 1 | Create the first platform-admin account through the seeded bootstrap flow (one-time, environment-gated) | Local database |
| 2 | Register an authenticator app and store the printed recovery codes offline | Founder's password manager — never in the repo |
| 3 | Approve the security acceptance checklist before any real users are onboarded | `docs/security/security-baseline.md` |

No passwords, MFA secrets, recovery codes or JWT keys are generated, requested, stored or
committed by this project.
