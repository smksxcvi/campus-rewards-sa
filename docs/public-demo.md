# Public synthetic-data demo — zero-cost preparation

Goal: let anyone **see** CRSA working. **No real personal data is used.**
Nothing here costs money. Nothing here requires paid hosting, billing, or legal approval —
because no real data is collected.

---

## What "public demo" means here

- Visitors see the public landing page and can explore the app.
- The database is seeded with **synthetic data only** (no real names, emails, IDs, weights
  that could resemble real activity — see the honesty rule in `docs/11-risk-register.md`
  and the standing instruction never to present synthetic results as real CRSA performance).
- Sign-in, if enabled, uses clearly-labelled demo accounts with public dev credentials.
- **No real student, university-staff, PRO, sponsor, or recovery-partner information exists
  anywhere in the system.**

## Honest labelling (non-negotiable)

- Show a clear **"DEMO — synthetic data, not real CRSA performance"** banner.
- Do **not** present M1–M7 figures from synthetic data as actual CRSA impact.
- Feature-status labels (operational / under development / planned) remain accurate
  (`docs/14-brief-delta-and-plan.md`, E16.6).

## Zero-cost way to make it public

The pieces already exist. To actually expose it you need **one** of:

1. **Free static + free backend combination (synthetic only).** Serve the built `apps/web`
   from any free static host and the API + PostgreSQL from a free tier. **Caveat from ADR-9:
   GCP always-free is US-only** — acceptable for synthetic data only; do **not** put real
   data there. Remember the one shared free-tier allowance limit.
2. **Your own machine + a free tunnel** (e.g. `cloudflared`/`ngrok` free tier) — fine for a
   quick look, not a durable public URL.
3. **A public demo video / screenshots + the wireframe prototype** — no hosting at all.
   `prototype/` is already a clickable static site; a screen recording costs nothing.

**Nothing paid is started.** Any GCP deployment — even free-tier US — requires your
explicit go-ahead, and **production with real data requires the separate approvals**
(see `docs/architecture/google-cloud-deployment.md` §7 and `docs/security/security-baseline.md`).

## Reproducible build (already supported)

```bash
cp .env.example .env            # placeholders only — never real credentials
pnpm install
docker compose -f infra/docker-compose.yml up -d
pnpm db:migrate
pnpm db:seed                                  # synthetic demo data — dev only
pnpm --filter @crsa/web build                 # produces apps/web/dist (static)
```

- Seeded accounts require an explicit local-only `CRSA_DEMO_PASSWORD` (=16 chars, never committed; see `.env.example`); it is not logged.
- API base URL for the built web app: `VITE_API_URL`.

## Privacy/legal status for a *synthetic* public demo

- No real personal information is collected → no live-data POPIA processing to approve.
- The 8 `docs/legal/` drafts are **not** triggered by a synthetic demo, but are required
  before a real-data pilot (see `docs/adviser-checklist.md`).
- A visible privacy note on the demo page is good practice.

## This is a *demo*, not the public pilot

A public **demo** is the cheap first step. A public **pilot with real data** is a separate,
harder track requiring legal sign-off, production hosting, security acceptance, backups and
monitoring — see the ordered list in `docs/public-readiness.md`.
