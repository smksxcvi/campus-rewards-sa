# Infrastructure (proposal only)

Nothing in this directory has been applied. No GCP project, billing, or paid resource
has been created.

- `docker-compose.yml` — local dev stack (Postgres + API + web). Run with `docker compose up`.
- `apps/api/Dockerfile`, `apps/web/Dockerfile` — container images for Cloud Run.
- `terraform/` — skeleton. Implement modules per environment after founder approval of
  billing and Option A/B (ADR-9). See `docs/architecture/google-cloud-deployment.md`.

**Manual steps (founder only):** enable billing, create projects, grant IAM, create secrets,
set budget alerts. See `docs/security/secrets-management.md` and
`docs/architecture/google-cloud-deployment.md` §1 and §9.
