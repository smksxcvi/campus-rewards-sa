# Controller / Processor (Operator) Agreements — Working Outline (Draft)

> **DRAFT — NOT LEGALLY APPROVED.** Working outline of the data-protection terms CRSA needs in
> its agreements, for a qualified South African legal/privacy adviser to turn into binding
> contract language. **This is not a contract and must not be signed or relied upon as-is.**
> Status: `pending-qualified-review`. Owner: founder + legal adviser. Last edit: November 2026.

---

## 1. Why this matters

Under POPIA, a **responsible party** determines purpose and means of processing and carries
accountability; an **operator** processes on behalf of the responsible party under a written
instruction. Getting this wrong shifts liability, breaches §20/§21 (operator contracts / duties)
and can invalidate the participant notice.

**Open determination (founder + adviser):** for each relationship, who is the responsible
party?

| Relationship | Likely role of CRSA (to confirm) | Notes |
|---|---|---|
| CRSA ↔ participant (student/collector) | **Responsible party** | CRSA determines purpose/means of the platform data |
| CRSA ↔ partner university (programme sponsor) | **Operator** *or* **responsible party** — depends on agreement | *Critical open question:* does the university determine why participant data is collected? If yes, CRSA is its operator for that data. If CRSA determines purpose independently, it is a responsible party and the university is a recipient. |
| CRSA ↔ Google Cloud (hosting) | CRSA = responsible party/operator, Google = **operator** | Standard cloud terms + data processing addendum |
| CRSA ↔ email/error-monitoring vendors | CRSA = responsible party, vendor = **operator** | per subprocessor register |
| University ↔ its own students (outside our contract) | university's own responsibility | we only support their obligations |

*This determination changes privacy-notice wording, DSR routing, breach-notification duties and
which party keeps the PAIA manual — it is the single most important legal question in this set.*

## 2. Minimum terms for any processor/operating agreement (POPIA §21-oriented)

1. **Written instruction** — operator processes only on the responsible party's documented
   instructions, including purpose and duration.
2. **Confidentiality** — operator and its staff under confidentiality obligations.
3. **Security safeguards** — operator implements the measures in
   [`../security/security-baseline.md`](../security/security-baseline.md) (or better), with a
   schedule attached.
4. **Sub-processing** — no sub-processor without prior written authorisation; flow-down of
   terms; maintain the register ([`07-subprocessor-and-transfer-register.md`](07-subprocessor-and-transfer-register.md)).
5. **Assistance with data subject rights** — reasonable assistance to fulfil DSRs
   ([`03-data-subject-request-procedure.md`](03-data-subject-request-procedure.md)).
6. **Breach notification** — notify without undue delay and provide information sufficient for
   the responsible party to meet its own §22 duty (align with
   [`04-data-breach-notification-plan.md`](04-data-breach-notification-plan.md)).
7. **Audit and inspection rights** — right to audit compliance (proportionate: questionnaire
   first, on-site/remote audit for cause).
8. **Return or deletion** — on termination, return or delete personal information at the
   responsible party's election, with written confirmation.
9. **Cross-border transfers** — no transfer outside South Africa without the responsible
   party's prior written authorisation and a §72-compliant arrangement.
10. **Liability and indemnity** — aligned with the master commercial agreement.
11. **Term and termination** for breach of these data-protection terms.

## 3. Minimum terms for the partner-institution agreement (data-protection part)

1. **Role determination** (from §1) stated explicitly — operator or responsible party.
2. **Purpose specification** — exactly what the institution's data may be used for; no
   further processing without agreement.
3. **Categories of data** and **retention** per [`02-data-retention-schedule.md`](02-data-retention-schedule.md).
4. **Lawful basis** the institution relies on for its participants (consent, contract,
   legitimate interest) — CRSA needs to know to word notices correctly.
5. **Reporting boundary** — which aggregates/individual-level reports the institution receives;
   small-cell suppression applies ([`../09-kpi-definitions.md`](../09-kpi-definitions.md)).
6. **Security schedule** referencing CRSA's baseline + institution's own obligations.
7. **Breach notification window** both ways (e.g. as soon as reasonably possible, target ≤ 24 h
   for the institution to notify us or vice versa — adviser to set).
8. **DSR routing** — how requests that arrive at one party are passed to the other.
9. **Audit cooperation** and contact points (Information Officers).
10. **Exit** — data export format, deletion certificate, timeline at contract end.
11. **Governing law** South Africa; dispute resolution.

## 4. Terms for CRSA's own participant-facing documents

Covered by [`01-privacy-notice.md`](01-privacy-notice.md) +
[`06-acceptable-use-and-consent.md`](06-acceptable-use-and-consent.md); those must be
consistent with whatever role determination is made in §1.

## 5. Records to maintain

| Record | Owner | Where |
|---|---|---|
| Executed DPAs / partner data clauses | founder | contract file (not in git) |
| Role determination per relationship (with reasoning) | founder + adviser | this doc, updated after review |
| Subprocessor register | implementer | [`07-subprocessor-and-transfer-register.md`](07-subprocessor-and-transfer-register.md) |
| Consent/notice versions | implementer | app stores notice version with consent receipt |

## 6. Open questions for the adviser

1. **Role determination** for the partner-university relationship (§1) — the key question.
2. Draft the actual DPA wording for Google Cloud's standard terms and for each vendor.
3. Is CRSA an **operator** under any realistic partner model, and what does that require in
   practice (e.g. whose notice is shown to students)?
4. Information Officer registration — who registers, when, with which contact details?
5. Which clauses are mandatory vs negotiable for institutions of different sizes?

---

*Working outline — not legal advice, not a contract. Must be converted into reviewed, executed
agreements by a qualified South African legal adviser before any live personal information is
processed under a partner relationship.*
