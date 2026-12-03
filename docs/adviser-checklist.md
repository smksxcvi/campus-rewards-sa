# Adviser checklist — what your legal/privacy adviser needs

One page for the founder to take to a **qualified South African legal/privacy adviser**.
You already have eight working drafts; your adviser reviews, corrects, and approves them.

---

## What to give your adviser

- The eight drafts in **`docs/legal/`** (all marked `pending-qualified-review`).
- `docs/08-privacy-popia-review.md` — the technical privacy review.
- `docs/03-erd.md` + `docs/04-data-dictionary.md` — what data exists.
- `docs/legal/07-subprocessor-and-transfer-register.md` — who else touches data.
- `docs/handover-and-repository.md` — repository/ownership.

## What you need back (in writing)

| # | Confirmation needed | From your adviser |
|---|---|---|
| 1 | **Role determination:** is CRSA a *responsible party* or *operator* for institutional/participant data? | `docs/legal/05-controller-processor-agreements.md` |
| 2 | **Lawful basis** per activity (consent / contract / legitimate interest). | privacy notice §4 |
| 3 | **Privacy notice** wording + where it's shown. | `01-privacy-notice.md` |
| 4 | **Retention periods** approved (the 7-year defaults are placeholders). | `02-data-retention-schedule.md` |
| 5 | **DSR** timeframes + prescribed format. | `03-data-subject-request-procedure.md` |
| 6 | **Breach** threshold + notification content (POPIA §22). | `04-data-breach-notification-plan.md` |
| 7 | **DPA/operator terms** with Google Cloud + any vendor. | `05-controller-processor-agreements.md` |
| 8 | **Cross-border** (POPIA §72) for non-SA processing. | `07-subprocessor-and-transfer-register.md` |
| 9 | **PAIA** — whether CRSA needs a manual; Information Officer registration. | `08-paia-and-data-rights-outline.md` |
| 10 | **Consent/acceptable-use** wording. | `06-participant-consent-and-acceptable-use.md` |

## Hard rules to restate to your adviser

- **No real data until approved.** Dev/staging are synthetic-only today.
- **Information Officer** appointed; **register with the Information Regulator** as required.
- **Don't claim compliance** until your adviser says so in writing.

## What you do NOT need

- To hand over passwords, keys, or credentials to your adviser.
- To pay for anything before you've seen scope. Ask for a fixed quote.
