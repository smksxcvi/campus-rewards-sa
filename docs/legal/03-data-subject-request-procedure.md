# Data Subject Request (DSR) Procedure (Draft)

> **DRAFT — NOT LEGALLY APPROVED.** Working draft for a qualified South African legal/privacy
> adviser to confirm against POPIA Chapter 5 (participation of the data subject) and operational
> feasibility. Status: `pending-qualified-review`. Owner: founder + legal adviser.
> Last edit: November 2026.

---

## 1. Scope

How CRSA receives, verifies, fulfils and records requests from data subjects exercising their
POPIA rights: access, correction, deletion, objection, withdrawal of consent, information about
recipients, and a copy in the prescribed format.

## 2. Intake channels

| Channel | Detail |
|---|---|
| In-app request (preferred) | "Request my data / correct my data" action for logged-in participants |
| Email | `privacy@` address (to be created under CRSA control) |
| Via institution | A partner institution may relay a request on a participant's behalf (authority evidence required) |
| Post | Physical address to be added when a registered office exists |

Every request is logged as a `dsr_request` record on receipt (timestamp = start of clock).

## 3. Identity verification (proportionate)

- **Do not request SA identity numbers or copies of IDs by default** (data minimisation — the
  MVP deliberately does not hold them).
- Verify by: (a) authenticated in-app session; or (b) email confirmation to the registered
  account address; or (c) institutional vouching where the request comes via a partner.
- Request **only** additional information strictly needed if the above is insufficient, and
  record why. Never collect new sensitive information to answer an access request.

## 4. Workflow and timeframes

```
received ─▶ acknowledged (≤ 3 business days)
        ─▶ identity verified (≤ 5 business days)
        ─▶ scoped & assessed (legal hold? third-party data? disproportionate effort?)
        ─▶ fulfilled (access copy provided / correction / deletion applied)
        ─▶ closed (data subject informed of outcome + escalation rights)
```

- **Target: 30 calendar days** from receipt to completion (POPIA does not set a single fixed
  deadline in the Act's text as commonly applied — *adviser to confirm the applicable timeframe
  and any prescribed form/format*). If more time is needed, respond with a written reason and
  revised date before the target expires.
- Track elapsed time in the `dsr_request` record; alert the founder at 15 and 25 days.

## 5. Request types → technical action

| Request | System action | Notes |
|---|---|---|
| **Access** | export the subject's records (accounts, collections, evidence metadata, audit rows concerning them) into a portable CSV/JSON package | include purpose, categories, recipients (from the subprocessor register) |
| **Correction** | edit field with before/after audit event | corrections never overwrite history silently — audit keeps the prior value |
| **Deletion** | apply [`02-data-retention-schedule.md`](02-data-retention-schedule.md) §5; write a deletion marker so future restores re-apply it | blocked by legal hold if applicable; document refusal reason if partially refused |
| **Objection** | assess and stop the objected processing where no overriding basis exists | document balancing decision |
| **Withdraw consent** | remove the consent-dependent processing (e.g. optional notifications) | core participation processing continues only if another lawful basis applies — adviser to confirm |
| **Recipient list** | supply from the subprocessor register | version-stamped at request time |
| **Copy in prescribed format** | use the Information Regulator's prescribed form when available | *adviser to confirm current prescribed format* |

## 6. Refusals and exceptions

Refuse or limit only where permitted (e.g. third-party privacy, legal professional privilege,
disproportionate effort, active investigation). Refusals must be:

- in writing, with the reason and the complaint route (Information Regulator);
- recorded in the `dsr_request` record with the legal basis for refusal;
- reviewed by the adviser for any refusal of **access** or **deletion** in the first instance.

## 7. Roles

| Role | Responsibility |
|---|---|
| Founder / Information Officer | owns the process, final decisions on refusals |
| Implementer | technical fulfilment, exports, deletion execution, audit evidence |
| Legal adviser | reviews refusals, prescribed formats, novel cases |

## 8. Technical requirements (MVP backlog mapping)

- `dsr_request` table: id, subject reference, type, channel, received_at, verified_at,
  due_at, status, outcome, refusal_basis, closed_at, operator.
- Automated export job (reuses the CSV/export module) scoped to one subject.
- Deletion job with hold-check + deletion marker + audit event.
- Dashboard tile: open DSRs, aging, breaches of target.
- **Suppression caution:** an export of one person's data is not a "report" and is exempt from
  the small-cell suppression rule (it is the data subject's own data) — but must be released
  only after verification.

## 9. Open questions for the adviser

1. Confirm the legally applicable response deadline(s) and prescribed forms.
2. Confirm identity-verification standard acceptable to the Regulator without collecting SA IDs.
3. Which requests may be refused on third-party grounds given evidence photos may show others?
4. How to handle requests for data that has already been aggregated into reports?
5. Does a partner institution's own POPIA obligations change CRSA's role (operator vs
   responsible party) for that institution's participants — see
   [`05-controller-processor-agreements.md`](05-controller-processor-agreements.md)?

---

*Working draft — not legal advice. Must be reviewed and approved by a qualified South African
legal/privacy adviser before use with real requests.*
