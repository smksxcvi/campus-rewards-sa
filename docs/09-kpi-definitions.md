# 09 — KPI and Metric Definitions

**Project:** CRSA · **Phase:** 0 → governing spec for Phase 1 MVP reporting
**Source:** Brief §6 (reporting, metrics and data products), §6.1–6.3 · **extended per**
November 2026 brief §11 (stage-labelled reporting) and §12 (EPR readiness)
**Status:** **M1–M7 approved by the founder for Phase 1** — implement exactly as written
(they become versioned metric definitions in the `reporting` module, ADR-5).
**M8–M10: deferred** (see notes at each metric). **M11: framework only — never published
without qualified approval of the methodology.**

> "Analytics are a core product, not a decorative dashboard. Every metric needs a written
> definition, units, source fields, inclusion/exclusion rules, refresh timing, owner and
> version. Reports should allow a knowledgeable reader to reproduce the number from the
> underlying authorised records." — §6

## 0. Universal rules

1. **Every metric row below is the contract.** Changing a definition = new metric version;
   historical report headers keep the version used, and methodology changes are explainable.
2. **Chain-of-custody quantities are never interchangeable.** Submitted ≠ accepted ≠
   transferred ≠ downstream-confirmed — always displayed separately, with the checkpoint
   labelled (collection-site acceptance vs downstream acceptance).
3. **Unknown ≠ zero.** Missing downstream data renders `unknown` / pending, never `0`
   (§6.2). A blank must never be silently read as "no impact".
4. **Measured vs estimated vs proxy vs modelled vs not available** is labelled on every
   figure (§6.2).
5. **Drafts and cancelled/reversed records are excluded** from official totals.
6. Every exported report carries: report ID, generation time, date range, filters, metric
   definitions, methodology version (§7.3).
7. Aggregations for external audiences apply small-cohort suppression after a
   re-identification review (default <10 people — a starting control, not a guarantee).
8. Owner: CRSA (business owner named per metric); implementation owner: developer.

---

## 1. Core operational metrics (§6.1)

### M1 — Submitted material (kg)
| | |
|---|---|
| **Definition** | Sum of submitted quantities, displayed **separately** from accepted material. |
| **Units** | kg (explicit unit normalisation; non-kg converted with documented factors) |
| **Source** | `event_quantity.submitted_quantity` joined to `collection_event` |
| **Inclusions** | Events with status ∈ {submitted, pending_verification, accepted, partially_accepted, rejected, transferred, downstream_confirmed} — i.e. all non-draft, non-cancelled |
| **Exclusions** | `draft`, `cancelled_reversed` |
| **Checkpoint label** | "as submitted at collection site" |
| **Refresh** | On request; cached view refreshed on write; `data_freshness` shown |
| **Version** | v1 |

### M2 — Accepted material (kg)
| | |
|---|---|
| **Definition** | Sum of quantities accepted **at the specified checkpoint**. |
| **Units** | kg |
| **Source** | `event_quantity.accepted_quantity` |
| **Inclusions** | Events with `accepted_quantity` set; **checkpoint must be stated** — collection-site acceptance (`event.status ∈ {accepted, partially_accepted, transferred, downstream_confirmed}`) OR downstream acceptance (from `receipt_confirmation.accepted_amount`) — two different metrics, never merged |
| **Exclusions** | Drafts, cancelled, rejected-only events |
| **Label** | "accepted at: collection site / downstream facility" — shown with the number |
| **Refresh** | On request |
| **Version** | v1 |

### M3 — Downstream-confirmed recovery (kg)
| | |
|---|---|
| **Definition** | Sum of quantities **confirmed received/accepted by a downstream facility**. Never inferred from collection or dispatch. |
| **Units** | kg |
| **Source** | `receipt_confirmation.accepted_amount` (+ `received_weight` reported separately) |
| **Inclusions** | Receipts with `confirmed_at` set |
| **Exclusions** | Dispatched-but-unconfirmed transfers → counted as **unknown/pending**, not zero |
| **Checkpoint label** | "downstream-confirmed" |
| **Version** | v1 |

### M4 — Rejected / contaminated quantity
| | |
|---|---|
| **Definition** | Rejected quantities with reason categories, reported separately. Rejected quantities are **never silently removed** from the record. |
| **Units** | kg + count by `reason_codes` / `quality_category` |
| **Source** | `event_quantity.rejected_quantity`, `collection_event.reason_codes`, `receipt_confirmation.rejected_amount` |
| **Inclusions** | All verified events with rejected amounts; downstream rejections reported separately from collection-site rejections |
| **Version** | v1 |

### M5 — Transfer reconciliation variance
| | |
|---|---|
| **Definition** | Declared dispatched quantity − receiver-confirmed quantity, unit-normalised, with an exception workflow. |
| **Units** | kg (and % of declared) |
| **Source** | `transfer_line.declared_quantity` vs `receipt_confirmation.received_weight`/`accepted_amount`; `reconciliation_exception` |
| **Inclusions** | Transfers with both dispatch and receipt records; **transfers awaiting receipt shown as pending** (not variance 0) |
| **Outputs** | Total variance kg, variance %, open exception count, aged exceptions |
| **Version** | v1 |

### M6 — Chain-of-custody completeness
| | |
|---|---|
| **Definition** | Share of relevant material quantity **or** batches with required sender, receiver, time and evidence fields present. Denominator and missing-data treatment must be stated. |
| **Units** | % (with numerator/denominator shown) |
| **Source** | `transfer`, `receipt_confirmation`, `evidence_attachment` presence checks |
| **Default** | Denominator = quantity dispatched in period; missing fields counted as incomplete, reported in an exceptions list |
| **Version** | v1 |

### M7 — Material mix
| | |
|---|---|
| **Definition** | Quantity by material family, type, site, date and checkpoint, using the controlled material taxonomy. |
| **Units** | kg (share %) |
| **Source** | `collection_event` × `material_version` (family, reporting_category) |
| **Note** | Uses the material version in force at `occurred_at`; taxonomy changes do not retroactively rewrite history without a versioned restatement |
| **Version** | v1 |

### M8 — Cost per kg / programme economics
| | |
|---|---|
| **Definition** | Only where reliable cost data exists; document which direct and shared costs are included. **Do not label partial cost data as full unit economics.** |
| **Units** | ZAR/kg, ZAR total |
| **Source** | CRSA cost inputs (not in Phase 1 system unless supplied) |
| **Status** | **Deferred** — Phase 1 shows "cost data not available" rather than a number; add when CRSA supplies a documented cost register |
| **Version** | v0 (definition reserved) |

### M9 — Participation / engagement (later)
| | |
|---|---|
| **Definition** | Clearly defined active-user windows; identities deduplicated carefully. Publish **aggregate cohort metrics, not individual comparisons by default**. |
| **Status** | Formal metric **deferred**; requires pseudonymous participant model + re-identification review. *New brief §15 puts a student portal in Phase 1 — dashboards may show basic operational counts (registered participants, submitters in period) as **ledger summaries**, explicitly not as the approved M9 metric.* |
| **Version** | v0 (definition reserved) |

### M10 — Reward liability and redemption (later)
| | |
|---|---|
| **Definition** | Rewards issued, pending, redeemed, expired and reversed **shown separately**; each category reconciled to the ledger and funding source. |
| **Status** | Formal metric **deferred**; append-only ledger (`reward_ledger_entry`) exists from Phase 1 — *new brief §11 requires "points issued and redeemed" reporting in Phase 1, delivered as **ledger balance summaries** (raw categories, no derived liability valuation) until M10 is defined and approved.* |
| **Version** | v0 (definition reserved) |

### Stage-metric map (new brief §11 → approved definitions)

The new brief's reporting list maps onto M1–M7 as follows. **No metric is reported without
a row here** — anything unmapped stays out of dashboards until defined and approved.

| New brief §11 metric | Maps to | Status |
|---|---|---|
| Total student deposits | **M1** (checkpoint: as submitted) | ✅ approved |
| Total verified deposits | **M2** (collection-site checkpoint) | ✅ approved |
| Total material collected (operator round) | *new —* stage view of M1/M2 grouped by `collection_round` | Phase 1 stage view; formal metric deferral noted |
| Total sorted and accepted | *new —* `sorting_grading` accepted amounts per batch | Phase 1 stage view |
| Total dispatched | *new —* sum of `transfer_line.declared_quantity` | Phase 1 stage view |
| Total received by recovery partners | *new —* `receipt_confirmation.received_weight` (separate from accepted) | Phase 1 stage view |
| Total **accepted** by recovery partners | **M2** downstream checkpoint / feeds **M3** | ✅ approved |
| Confirmed recycling/recovery quantities | **M3** (only from `recovery_confirmation` evidence) | ✅ approved |
| Contamination and rejection rates | **M4** (denominator stated: submitted or received basis — pick per report, label it) | ✅ approved |
| Collection point performance | M1/M2/M4 grouped by `site` | ✅ (derived view) |
| Student participation / active users | **M9** | deferred → ledger summaries only |
| Points issued and redeemed | **M10** | deferred → ledger summaries only |
| Reward sponsorship and expenditure | financial ledger (`expenditure`, `budget_allocation`) | Phase 1 records; metric definition pending |
| Programme funding committed and utilised | financial ledger (`funding_commitment` states) | Phase 1 records; metric definition pending |
| Cost per kg collected/accepted | **M8** | deferred |
| Contract and campaign performance | commercial ledger records | Phase 1 records; metric definition pending |
| EPR-reportable fields (§12: material types, quantities per stage, geography, partners, funding, evidence) | composed from M1–M7 + stage views + ledger records, filtered/exported per PRO template | configurable report builder (Phase 2 UI); data available Phase 1 |

**Attribution rule (new brief §8):** where multiple organisations fund the same programme,
physical kg is reported **once**; sponsor/PRO shares appear only as clearly labelled
allocations. **Carbon/environmental figures are not calculated** without an approved
methodology (§2 rules apply; new brief §11 agrees).

---

## 2. Environmental impact reporting (§6.2)

### Rules (binding on any impact metric)
1. **Actual material weights stay separate from derived estimates** (CO2e, water, energy,
   landfill diversion). A quantity collected never becomes an emissions claim without a
   defensible methodology.
2. Every impact factor carries: source, citation, geography + process applicability,
   unit, version, valid date range, assumptions, approver — and the **factor version is
   stored with every calculation output and report**.
3. Figures labelled: `measured | calculated estimate | proxy | modelled | not available`,
   with uncertainty/limitations where meaningful.
4. **Never hard-code a universal CO2e-per-kg value** for every material; never imply one
   factor applies to every recycling route.
5. Every external report includes a methodology note/export; methodology changes version
   results and explain why historical numbers changed.
6. **Missing downstream data = unknown, not zero.**

### M11 — Derived environmental impact (template)
| Field | Content |
|---|---|
| Metric name | e.g. "CO2e avoided — PET, collection-site accepted basis" |
| Basis quantity | Which chain-of-custody metric feeds it (M1/M2/M3 — **explicit**) |
| Factor | `impact_factor_id` + `version`, value, unit, citation, geography/process scope |
| Calculation | `output = basis_quantity × factor_value` (stored as `impact_calculation` row) |
| Label | `calculated estimate` (never "measured") |
| Uncertainty | From factor's `uncertainty_note` |
| Denominator/unknowns | Downstream-unconfirmed quantity excluded from the basis and shown as unknown |
| Owner / approver | CRSA-named methodology owner |
| Version | Per factor version; report header records it |

---

## 3. Report/data-product boundaries (§6.3)

| Customer | Data product | Data boundary |
|---|---|---|
| University / institution | Site & programme dashboard, verified material flows, trends, operational exceptions, participation totals, export for sustainability reporting | Own institution + contracted programme; **no identifiable personal information in routine reporting** |
| Brand / sponsor | Aggregated programme results, materials collected, redemption/campaign results (when enabled), site-level comparisons if contractually allowed | Aggregate + suppress small cohorts; no individual histories, contact lists, raw student records by default |
| Buy-back / recycler / upcycler | Incoming material forecasts, batch records, receiving reconciliation, agreed operational + commercial details | Only relevant transfers, batches and contract fields; no unrelated site or partner commercial data |
| CRSA internal | Cross-programme performance, data quality, costs, partner SLAs, verified impact outputs | Need-to-know; personal data kept out of general analytics |
| Public | Approved high-level results, methodology summaries, case studies | Disclosure review; remove personal + confidential partner data; no low-count re-identifiable groups |

**Commercial rule:** do not sell or share identifiable personal information as a data
product. Contractual data rights distinguish partner-supplied raw data, CRSA-generated
operational records, derived analytics, and personal information protected by law.
Aggregated data is used only after a re-identification risk assessment — not merely
because names were removed.

---

## 4. Metric header (what every chart/export shows)

```text
Metric:            Accepted material (kg) — collection-site checkpoint
Definition:        M2 v1 — sum of accepted_quantity for non-draft/non-cancelled events
Units:             kg
Period:            2026-11-01 → 2026-11-30 (Africa/Johannesburg)
Filters:           org=UCT, site=JAM-01, material family=plastics
Basis:             measured
Data as of:        2026-11-30 18:02 SAST
Report:            RPT-COLLECT-ACCEPTED v1 · generated 2026-11-30 18:05 by ops@…
Methodology:       none (operational metric) / impact metrics cite factor version
Unknown handling:  downstream-unconfirmed quantity = 240 kg (shown as unknown, excluded from basis)
```

## 5. Reproducibility test (acceptance criterion, §13)

> "Analytics reproducibility: every KPI has a written definition, unit, filter logic and
> data source. Export totals reconcile to the on-screen report for the same filters."

- Golden tests: for each metric, a fixed synthetic dataset with hand-computed expected
  values; the view and the CSV must both equal the expected value.
- CSV header block matches the on-screen header; row-level sums = displayed totals.
- Metric definition version is stamped on both.
