# Public readiness — the ordered, honest path

Two tracks. Pick one.

---

## Track A — public synthetic-data demo (cheapest, no data risk)

1. **Zero-cost preparation** — see `docs/public-demo.md`.
2. Pick a free host (static + free backend, free tunnel, or no hosting via `prototype/` +
   a recording).
3. Clear "DEMO — synthetic data, not real CRSA performance" banner.
4. **No paid action. No real data. No legal approval needed for data processing** (there
   is none).

**Ready when:** it's labelled honestly and contains only synthetic data.

---

## Track B — public pilot with real data (production-grade)

Do these in order. **Nothing paid starts without your explicit approval.**

1. **Zero-cost hardening (you can do now, no spend).**
   - Complete `docs/security-signoff-sheet.md`.
   - Confirm default-deny + cross-tenant tests green; confirm no secrets in git.
   - **Test a backup restore once** end-to-end.
   - Self-review privacy minimality (what you collect, why).
2. **Legal/POPIA sign-off (needs a qualified adviser — money/time).**
   - Engage a qualified South African legal/privacy adviser (`docs/adviser-checklist.md`).
   - Get written approval of the `docs/legal/` drafts; appoint Information Officer;
     register with the Information Regulator; execute DPAs (e.g. with Google).
3. **Production hosting (small recurring cost — needs your approval to enable billing).**
   - Google Cloud, your own account, Johannesburg region, ~US$13–19/month
     (`docs/decisions/ADR-9-hosting.md`, `docs/architecture/google-cloud-deployment.md`).
   - Budget alerts; separate prod project; secrets in Secret Manager.
4. **Operational readiness.**
   - Production email + domain (small cost); registered subprocessor.
   - Backups + tested restore; monitoring + alerts; incident plan.
   - DSR + retention tooling enabled (privacy module exists).
5. **Independent security check (recommended; small one-off cost).**
   - Penetration test; triage findings.
6. **Controlled UP pilot with real data.** Start small, monitor, keep founder + backup
   admin access, hold a documented rollback.

---

## Resources you currently have vs. need

| Have now | Still need |
|---|---|
| Working app, docs, drafts, checklists | Time; a **backup admin** |
| Free tooling (no paid anything active) | **Small GCP billing approval** for production (~US$13–19/mo) |
| Synthetic demo capability | **Qualified SA legal/privacy adviser** |
| Security checklist ready | Optional **independent pen test** |
| No domain/email yet | Optional **domain + production email** (small spend) |

**Bottom line:** Track A you can ship today at no cost. Track B needs a small, known spend
(hosting + adviser + optional test) plus your explicit approvals — nothing is paid yet.
