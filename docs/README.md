# Documentation index (plain-language map)

Start here if you're not a developer. Every document is written to be readable;
technical detail lives in the sub-folders.

## For the founder / business

- **`01-discovery-brief.md`** — what CRSA is, who uses it, the workflows.
- **`10-mvp-backlog.md`** — what's being built and in what order (with acceptance criteria).
- **`12-mvp-estimate.md`** — cost and timeline estimate (ranges, to be refined).
- **`11-risk-register.md`** — risks and how they're managed.
- **`14-brief-delta-and-plan.md`** — what the November 2026 brief changed, and the
  decisions only the founder can make (F-1 … F-9).
- **`handover-and-repository.md`** — repository, branch protection, environments,
  handover package status.

## For legal / privacy (all drafts — not approved)

- **`legal/README.md`** — index of the 8 working drafts + ground rules.
  ⚠️ None is legally approved. A qualified adviser must review before live data.

## For operations

- **`operations.md`** — health/readiness probes, logging and request IDs, environment
  variables, database lifecycle, demo reset, smoke test and incident basics.

## For architecture and security

- **`decisions/ADR-3-authentication.md`** — how sign-in and MFA work.
- **`decisions/ADR-9-hosting.md`** — Google Cloud hosting + cost estimate.
- **`architecture/system-architecture.md`** — how the system fits together.
- **`architecture/google-cloud-deployment.md`** — deployment plan (proposal only).
- **`security/security-baseline.md`** — security controls + launch checklist.
- **`security/secrets-management.md`** — how credentials are handled.
- **`security/backup-and-recovery.md`** — backups and restore (RPO 24h / RTO 2 days).

## For data and reporting

- **`03-erd.md`** — the database design (three ledgers, chain of custody).
- **`04-data-dictionary.md`** — field-by-field reference.
- **`09-kpi-definitions.md`** — M1–M7 metric definitions (approved for Phase 1).

## Technical reference

- **`02-architecture.md`** — architecture decisions (ADRs 1–10).
- **`03-erd.md` … `07-threat-model.md`** — data model, classification, flows, threats.
- **`13-technical-audit.md`** — audit of the existing codebase and what was reused.

## The product itself

- **`prototype/`** — clickable wireframe screens (open `prototype/index.html`).
- **`apps/web`** — the real web app.
- **`apps/api`** — the backend API.

> If you're not sure where to look, start with `01-discovery-brief.md` and
> `14-brief-delta-and-plan.md`.
