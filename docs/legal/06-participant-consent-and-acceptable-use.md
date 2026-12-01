# Participant Notice, Consent and Acceptable Use (Draft)

> **DRAFT — NOT LEGALLY APPROVED.** Working draft for a qualified South African legal/privacy
> adviser. Covers what participants are told when they join a collection programme, what they
> agree to, and the rules of use. Must be consistent with
> [`01-privacy-notice.md`](01-privacy-notice.md) and the role determination in
> [`05-controller-processor-agreements.md`](05-controller-processor-agreements.md).
> Status: `pending-qualified-review`. Owner: founder + legal adviser. Last edit: November 2026.

---

## 1. How participants are onboarded (MVP)

1. The **host institution** runs the programme and (pending role determination) either issues
   the notice itself or adopts CRSA's notice.
2. Participant is informed **before** any data is collected — layered notice:
   - **Layer 1 — short notice at the collection point / in-app** (plain language, ≤ 1 screen):
     what is collected, why, who holds it, rights, link to the full notice.
   - **Layer 2 — full privacy notice** ([`01-privacy-notice.md`](01-privacy-notice.md)).
3. Consent/acknowledgement is **recorded** as a consent receipt: notice version, timestamp,
   channel, institutional affiliation, method (checkbox/scan-tap). Stored per retention rule
   R12.

**MVP design constraint:** participation capture is deliberately minimal (material, quantity,
site, time, submitter reference). No SA ID, no DOB, no continuous location. Any institution
that wants identity verification beyond an institutional email must justify it in writing
before it is built.

## 2. Consent standards

- **Freely given, specific, informed, unambiguous, revocable** — POPIA-aligned.
- **Bundling check:** consent for optional processing (notifications, marketing, publication
  of success stories/photos) must be **separate** from core participation; refusal of the
  optional part must not block participation. *Adviser to confirm where consent is the correct
  basis vs contract/legitimate interest (see privacy notice §4).*
- **Withdrawal is as easy as giving** — one in-app action; effect recorded per
  [`03-data-subject-request-procedure.md`](03-data-subject-request-procedure.md) §5.
- Children's data: higher-education participants are typically adults, but if a programme
  involves minors, POPIA's additional safeguards for children's information apply — **flag to
  adviser before any such programme**; MVP does not target minors.

## 3. What participants agree to (acceptable use — draft clauses)

1. **One account per person**; no sharing or impersonation.
2. **Accurate submissions** — material submitted must be as described; no fraudulent weights,
   no submitting the same material twice, no submitting waste that is not recyclable/eligible.
3. **Evidence** — understand that photos may be taken of submitted material for verification;
   do not deliberately include other people's faces or personal information in photos (guidance
   posted at collection points).
4. **No harassment or abuse** of collectors/verifiers; comply with site rules and staff
   directions.
5. **No circumvention** — no manipulation of QR/scanning, no automated scripts, no attempts to
   bypass verification or role controls.
6. **Institutional rules** — the host institution's own conduct and campus rules apply in
   addition.
7. **Consequences** — suspected misuse leads to review by programme staff; outcomes may include
   rejection of a submission, suspension of participation, and (where fraud is suspected)
   notification to the institution. Decisions are auditable and appealable via the institution.
8. **Rewards/points (future)** — MVP has no redemption; any future rewards terms will be a
   separate document. Nothing here creates an entitlement to payment.

## 4. What CRSA/institutions agree to

1. Use data only for the stated purposes.
2. Publish only **aggregates** subject to small-cell suppression (`< 10` persons) — and only
   as *suppression*, never as a claim of anonymity (see `docs/08-privacy-popia-review.md`).
3. No sale of personal information; no public personal recycling histories.
4. Maintain security safeguards and tested backups.
5. Honour rights under the privacy notice.

## 5. Notices that must be visible in the product

| Surface | Content |
|---|---|
| Sign-up / join flow | short notice + link to full notice + consent controls (optional processing separately toggled) |
| Collection submission screen | "what happens to your submission" one-liner + evidence-photo notice |
| Evidence upload | why photos are taken, who can see them, how long kept |
| Account settings | view/change consent, request access/deletion, withdraw |
| Reports screen | suppression explainer ("cells with fewer than 10 participants are suppressed") |
| Footer | privacy notice link, contact, Information Regulator details |

## 6. Versioning

- Every notice/consent document has a version id; the version presented is stored with the
  consent receipt.
- Material changes → re-consent where consent is the basis; otherwise notify + publish.

## 7. Open questions for the adviser

1. Is consent, contract or legitimate interest the correct basis for core participation data
   (drives §2 wording)?
2. Exact wording of the short notice at the collection point (plain-language review).
3. Photo/evidence rules — is a model release needed if identifiable people appear?
4. Consequences and appeal process wording for misconduct (fairness/administrative law).
5. Any institution-specific overlays needed for the **University of Pretoria (named Phase 1
   pilot)** or other future partners?

---

*Working draft — not legal advice. Must be reviewed and approved by a qualified South African
legal/privacy adviser before use with real participants.*
