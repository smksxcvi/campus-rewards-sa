# Infrastructure (proposal only)

Nothing in this directory has been applied. No GCP project, billing, or paid resource
has been created.

- `docker-compose.yml` — local stack built from the repository root (Postgres + API + web).
  Run `docker compose -f infra/docker-compose.yml up --build`, then open
  `http://localhost:5173`. API migrations run automatically when the API container starts.
- `apps/api/Dockerfile`, `apps/web/Dockerfile` — container images for Cloud Run. Both build
  from the repository root, e.g. `docker build -f apps/web/Dockerfile --build-arg
  VITE_API_URL=https://api.example.com -t crsa-web .`.
- `terraform/` — skeleton. Implement modules per environment after founder approval of
  billing and Option A/B (ADR-9). See `docs/architecture/google-cloud-deployment.md`.

**Web image:** nginx serves the SPA and falls back to `index.html` for client-side routes.
`VITE_API_URL` is compiled into the bundle, so rebuild the image when the API origin changes.
The API must include the web origin in `CORS_ORIGINS`.

**Demo data:** the compose stack starts with an empty database. After it is healthy, seed the
demo dataset with `docker compose -f infra/docker-compose.yml exec api node dist/database/seed.js`
(the seed is idempotent and can be re-run; this is the container equivalent of `db:seed:deploy`).
For a destructive rebuild outside the container, use `pnpm db:demo:reset`; it refuses to run
when `NODE_ENV=production`.

**Manual steps (founder only):** enable billing, create projects, grant IAM, create secrets,
set budget alerts. See `docs/security/secrets-management.md` and
`docs/architecture/google-cloud-deployment.md` §1 and §9.
