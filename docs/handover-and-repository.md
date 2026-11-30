# Repository, Branch Protection and Handover (Risk R-02)

**Status:** configuration standard — founder executes the GitHub-side steps (account actions
are theirs alone; no credentials are ever shared with or stored by the implementation assistant)
**Source:** brief (new) §2.1 (data ownership and technology independence), §18.21 (handover),
Phase 0 ADR-10, risk register R-02
**Founder decision recorded:** 2026-11 — *point this working repository at the transferred
GitHub `campus-rewards-sa` repository as its single origin (no duplicate repositories).*

---

## 1. Repository of record

| Item | Value |
|---|---|
| Single repository | `https://github.com/smksxcvi/campus-rewards-sa` |
| Local working copy | `C:\Users\Victor\CRSA` (remote `origin` configured, branch `main`) |
| Owner | SMKSXCVI (GitHub account `smksxcvi`) |
| History | ✅ **Unified 2026-11-30** — merge `fd3be47` combined this repo's history with the GitHub `main` lineage (`--allow-unrelated-histories`); this repo's README kept as the index, the GitHub README preserved at `docs/archive/github-main-readme.md`; local `master` renamed `main` |
| **Push status** | ✅ **Pushed 2026-11-30** — `origin/main` at `dbc1a29`, local in sync |
| Preserved untouched | `feat/mvp-foundation` branch + **PR #9** (Next.js/Firebase scaffold) — integration decision in `docs/13-technical-audit.md` §12.1a |

**Why pushes need the founder:** the only GitHub credential on this machine is a legacy
password-type entry for a personal account, which GitHub rejects for Git operations (password
auth is unsupported — a Personal Access Token or `gh` login is required). The assistant never
requests, receives or stores passwords, PATs or tokens. Setup is a founder-side action.

## 2. Branch protection & PR workflow (to configure on GitHub, founder)

| Rule | Setting |
|---|---|
| Default branch | `main` (rename local `master` → `main` on first push: `git branch -m master main`) |
| Protection on `main` | Require pull request before merging · ≥1 approving review · dismiss stale reviews on new commits |
| Required checks | lint · typecheck · unit + integration tests · **cross-tenant auth tests** · dependency + secret scan |
| Direct pushes | Blocked (including admins, if possible) |
| Force push | Blocked |
| Tags | Protected; releases tagged `vX.Y.Z` |
| Issues/PRs | Issue templates already exist in the repo — keep them |

**PR workflow:** small, reversible changes; one logical change per PR; docs updated in the
same PR as the code they describe; meaningful commit messages; no secrets ever (CI secret
scan is a required check).

## 3. Founder-side repository steps

**Already done (2026-11-30):** repository access works from this machine (stored
credential), history unified, `main` pushed. Remaining GitHub **console** steps for the
founder (account settings — never shared with anyone):

1. Apply the branch-protection settings in §2 (Settings → Branches → `main`).
2. Review PR #9 (`feat/mvp-foundation`) — leave open, or close with a comment pointing at
   the integration recommendation (`docs/13-technical-audit.md` §12.1a). **Do not delete
   the branch.**
3. Optional hygiene: archive or delete the stale `Desktop\campus-rewards-sa` folder (it is
   not a clone and holds no unique code).
4. Optionally install GitHub CLI (`gh auth login`) for future releases — a Personal Access
   Token works too; **never share tokens/passwords in chat, issues or files.**

## 4. Environment separation (recap — detail in ADR-9 / deployment guide)

| Env | Data | Where |
|---|---|---|
| development | synthetic only | local machine / free-tier US VM |
| staging | synthetic only | free-tier US VM or scale-to-zero Cloud Run |
| production | real data (gated) | `africa-south1`, **founder-approved billing only** |

Separate GCP projects (`crsa-dev` / `crsa-staging` / `crsa-prod`), separate databases,
separate buckets, separate secrets. No production personal data outside `crsa-prod`.

## 5. Handover package (deliverable §18.21 — current status)

| Item | Status |
|---|---|
| Complete source code | ⏳ as MVP is built (this repo) |
| Build/deploy instructions | ⏳ `docs/architecture/google-cloud-deployment.md` §8 (local) — pipeline docs with Priority 11 |
| Schema migrations + ERD + data dictionary | ⏳ Phase 0 versions exist (03/04); Priority 2 refresh |
| API documentation (OpenAPI) | ⏳ generated with the API build |
| Configuration inventory | ✅ `.env.example` + `docs/security/secrets-management.md` §2 |
| Operating manual | ⏳ with MVP delivery |
| Exit plan (data export, backup transfer, credential transfer, deletion of dev copies) | ✅ described in ADR-10 + backup/secrets docs; tested at delivery |
| Third-party dependency + cost register | ✅ `docs/legal/07-subprocessor-and-transfer-register.md` + audit §10 |
| This repository pushed to GitHub + branch protection | ✅ pushed 2026-11-30 (`dbc1a29`); ⏳ branch protection is a founder console step (§2) |
| Legal/privacy adviser engaged | ⏳ founder (launch gate) |

## 6. Ownership rules (standing)

- All cloud, storage, domain, email, monitoring and billing under SMKSXCVI control — no
  developer-owned accounts (audit found none; keep it that way).
- Founder + at least one backup admin hold owner-level access to repo and cloud.
- No credentials in the repository, in chat, or with any third party; rotation procedure in
  `docs/security/secrets-management.md`.
- The assistant works only through the founder's configured, revocable access paths.
