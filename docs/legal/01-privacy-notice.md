# Privacy Notice (Draft)

> **DRAFT — NOT LEGALLY APPROVED.** Working draft prepared for CRSA (SMKSXCVI (Pty) Ltd) as
> a starting point for a qualified South African legal/privacy adviser. **No live personal
> information may be collected until this notice is reviewed, approved and published.**
> Status: `pending-qualified-review`. Owner: founder + legal adviser. Last edit: November 2026.

---

## 1. Purpose of this notice

This notice explains what personal information Campus Rewards SA (CRSA) collects, why, how it
is used, shared, stored and protected, and what rights data subjects have under South Africa's
**Protection of Personal Information Act 4 of 2013 (POPIA)**.

*Placeholder: the responsible party is [SMKSXCVI (Pty) Ltd, trading as Campus Rewards SA],
contactable at [privacy@ — to be created], with an information officer registered with the
Information Regulator as required.*

## 2. Who this notice covers

- Students and other participants who submit collections.
- Collector and verifier staff operating collection points.
- Organisation administrators and reporting users at partner universities/institutions.
- Visitors to the CRSA website/application.

## 3. What we collect (data minimisation)

| Category | Examples | Why | In MVP? |
|---|---|---|---|
| Account identity | name, institutional email, role | unique accounts, RBAC, audit "who did this" | Yes (staff/admin) |
| Authentication data | password hash (Argon2id), MFA secret, session records | secure access | Yes |
| Collection records | material type, quantity/weight, site, timestamp | the core measurement | Yes |
| Evidence files | photographs of weighed material at a collection point | verification and audit | Yes (private) |
| Operational metadata | IP address, user agent, request id (logs) | security, incident response | Yes |
| Contact data | email for invitations, resets, notifications | account lifecycle | Yes |

**Not collected:** SA identity numbers, dates of birth, payment/bank details, precise or
continuous location tracking, health information, criminal-record data. Any future need for
these requires a documented necessity assessment and adviser review before introduction.

Participant-facing collection in the MVP is **not** linked to a public personal history.

## 4. Lawful basis and purpose (POPIA conditions)

Processing is limited to what is necessary for:

1. **Performance of a contract** (participation/management agreements with institutions) —
   account and collection processing.
2. **Legitimate interests of CRSA and the institution** (operating and improving the
   programme; preventing fraud/abuse) — subject to a balancing test recorded in the POPIA
   assessment.
3. **Consent** where required (e.g. optional notifications, marketing) — withdrawable at any
   time without affecting core participation.

*Drafting note for adviser: confirm the correct basis per processing activity; POPIA's
conditions of lawful processing (accountability, processing limitation, purpose specification,
further processing limitation, information quality, openness, security safeguards, data subject
participation) apply throughout.*

## 5. Sharing

- With the **hosting institution** a data subject participates through (aggregate/operational
  reporting to that institution).
- With **processors** under written operator agreements: cloud hosting (Google Cloud, region
  per ADR-9), email delivery, error monitoring — see the subprocessor register
  ([`07-subprocessor-and-transfer-register.md`](07-subprocessor-and-transfer-register.md)).
- **Never** sold. No public disclosure of personal histories. Aggregates below the suppression
  threshold are not personal information (see caveat below).

## 6. Cross-border transfers

Production data resides in **South Africa (`africa-south1`)** where possible. Development and
staging use **synthetic data only** on US-region free-tier infrastructure. Any actual transfer
of personal information outside South Africa requires a documented **POPIA §72** assessment
(adequate protection / recipient binding) recorded in
[`07-subprocessor-and-transfer-register.md`](07-subprocessor-and-transfer-register.md).

## 7. Retention and deletion

Per the retention schedule ([`02-data-retention-schedule.md`](02-data-retention-schedule.md)):
operational records are retained for the programme period plus [N] years for audit/reporting,
then minimised or deleted. Evidence files follow the same schedule. Deletion requests are
handled under [`03-data-subject-request-procedure.md`](03-data-subject-request-procedure.md).

## 8. Security safeguards summary

Server-side access control with MFA for privileged roles, encryption in transit and at rest,
private evidence storage with expiring access links, append-only audit logging, role-scoped
reporting with small-group suppression, tested backups, and a security acceptance checklist
before launch (`docs/security/security-baseline.md`). Full detail in the security documentation.

## 9. Data subject rights (POPIA)

Data subjects may (subject to identity verification and legal exceptions) request:

1. Confirmation that we hold personal information about them and access to it.
2. Correction or deletion of inaccurate, irrelevant, excessive, out-of-date, incomplete,
   misleading or unlawfully obtained information.
3. Deletion where consent is withdrawn and no other lawful basis applies.
4. Objection to processing (including direct marketing).
5. Withdrawal of consent.
6. Information about the third parties to whom information was disclosed.
7. A copy of the information in a prescribed format.

Requests are handled by the procedure in
[`03-data-subject-request-procedure.md`](03-data-subject-request-procedure.md). Complaints may
be escalated to the **Information Regulator (South Africa)**.

## 10. Cookies and tracking

MVP uses strictly necessary session cookies for authentication (`httpOnly`, `Secure`,
`SameSite=Strict`). No advertising or cross-site tracking cookies. *Adviser note: confirm
whether a cookie notice is required beyond this statement.*

## 11. Updates to this notice

Material changes are published here with an updated date and, where the change affects
existing participants, notified through the institution or by email.

**Last updated:** November 2026 (draft) · **Next review:** before first live participant data.

---

*This document is a working draft. It does not constitute legal advice and must be reviewed
and approved by a qualified South African legal/privacy adviser before publication or reliance.*
