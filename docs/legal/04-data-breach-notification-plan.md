# Data Breach Notification Plan (Draft)

> **DRAFT — NOT LEGALLY APPROVED.** Working draft for a qualified South African legal/privacy
> adviser to confirm against POPIA §22 (notification of security compromises) and the
> Information Regulator's guidance. Status: `pending-qualified-review`. Owner: founder +
> legal adviser. Last edit: November 2026.

---

## 1. What counts as a security compromise / breach

Any unauthorised access to, or acquisition of, personal information; unauthorised disclosure,
alteration or destruction of data; loss of integrity (including ransomware, misdirected emails
or exports, exposed buckets, leaked credentials, insider misuse, or a successful attack on the
hosting environment). **Suspected** incidents enter this plan too — assessment decides
notification, not the initial assumption.

## 2. Principles

- **Notify as soon as reasonably possible** where there are reasonable grounds to believe
  personal information has been accessed or acquired by an unauthorised person (POPIA §22) —
  this is the working assumption pending adviser confirmation of exact thresholds.
- The obligation runs to **the Information Regulator** and, where required, to **affected data
  subjects**; the plan must also consider contractual notification duties to partner
  institutions.
- Contain first, but never let containment destroy evidence needed for the assessment.
- **No public statements** about an incident without founder approval.

## 3. Roles

| Role | Responsibility |
|---|---|
| Founder (Information Officer) | decision-maker on notification; regulator and partner liaison |
| Implementer | detection, containment, technical evidence, remediation |
| Legal adviser | assesses notification duty, content and timing; reviews communications |

## 4. Response workflow

```
1 DETECT        alert, report, or discovery → open incident record (time, source)
2 CONTAIN       revoke sessions/keys · block endpoint · pause deploys · isolate resource
3 ASSESS        what data? whose? how many? encryption state? access evidence?
                → was personal information "accessed or acquired"?
4 DECIDE        founder + adviser: notify Regulator? data subjects? partners? (record rationale)
5 NOTIFY        as soon as reasonably possible — prescribed content (see §6)
6 REMEDIATE     root cause fix, control gap → security-baseline checklist item
7 REVIEW        post-incident note; update threat model + risk register
```

**Assessment questions (record answers in the incident file):**

1. What categories of personal information were involved (e.g. names/emails, collection
   records, evidence photos)? Any special personal information? (MVP does not intend to hold
   special information — a finding otherwise is itself significant.)
2. How many data subjects are affected? Which organisations?
3. Was the information **encrypted** or otherwise protected (e.g. access controls held)?
4. Is there evidence of access, copying, exfiltration or just theoretical exposure?
5. What is the likely impact (identity theft, embarrassment, safety, commercial)?
6. Which cross-border angle applies (storage region at the time)?

## 5. Notification decision record (template)

```
Incident ID: ____   Detected: ____ (UTC)   Contained: ____
Data categories: ____   Estimated data subjects: ____
Encrypted? ____   Evidence of access: ____
Regulator notifiable?  YES / NO  — grounds: ____
Data subjects notifiable? YES / NO — grounds: ____   threshold used: ____
Partners notifiable? YES / NO — contractual basis: ____
Decision by: ____   Adviser consulted: ____   Date: ____
Notifications sent: Regulator ____ / subjects ____ / partners ____
```

*Retain this record for 5 years (retention rule R11 in
[`02-data-retention-schedule.md`](02-data-retention-schedule.md)).*

## 6. Content of notifications (draft structure — adviser to finalise)

**To the Information Regulator** (and data subjects where required), as soon as reasonably
possible, with:

1. Description of the compromise (nature, source, time).
2. Categories and approximate number of data subjects and records concerned.
3. Contact details for the Information Officer (and any further information the Regulator
   requires).
4. Likely consequences.
5. Measures taken or proposed to address the compromise and mitigate harm.

**To affected data subjects** (plain language):

- What happened, when, what data of theirs was involved.
- What we have done and what they should do (e.g. watch for phishing, reset password if
  relevant).
- How to contact us and how to complain to the Information Regulator.

## 7. Drills and readiness

| When | Action |
|---|---|
| Before first live data | tabletop exercise walking this plan with the founder; fix gaps |
| Quarterly | verify monitoring/alerting would actually detect: exposed bucket, abnormal export volume, auth-failure spike, DB dump download |
| Annually | re-read this draft with the adviser; update contacts and thresholds |

## 8. Open questions for the adviser

1. Confirm the exact POPIA §22 threshold and whether "as soon as reasonably possible" has
   any prescribed outer limit in current guidance.
2. Confirm prescribed notification content/format from the Information Regulator.
3. Contractual notification windows with partner institutions (to be written into the partner
   agreement — [`05-controller-processor-agreements.md`](05-controller-processor-agreements.md)).
4. Whether/when forensic support must be retained.
5. Interaction with any sector or insurance notification requirements.

---

*Working draft — not legal advice. Must be reviewed and approved by a qualified South African
legal/privacy adviser; a real incident must be assessed by the adviser at the time.*
