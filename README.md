# Campus Rewards SA (CRSA) — Data-First Software Production

**Venture owner:** SMKSXCVI (PTY) Ltd · **Product:** Campus Rewards SA (CRSA)
**Source brief:** *CRSA Data First Software Production Brief*, Version 1.0, 29 October 2026

This repository holds the Phase 0 (discovery and design) deliverables for the CRSA
recycling operations and impact-data platform. Phase 0 produces documentation and a
wireframe prototype only — no production code.

## Document index

| # | Document | Brief reference |
|---|----------|-----------------|
| 01 | [Discovery brief](docs/01-discovery-brief.md) | §14.1 discovery brief; §3 roles; §4 workflows |
| 02 | [Architecture decisions](docs/02-architecture.md) | §8 technical architecture and ownership |
| 03 | [Entity relationship diagram](docs/03-erd.md) | §5.1 core entities |
| 04 | [Data dictionary](docs/04-data-dictionary.md) | Appendix B; §5.2 transaction fields |
| 05 | [Data classification inventory](docs/05-data-classification.md) | §5.3 data classification |
| 06 | [Data flow diagrams](docs/06-data-flow-diagrams.md) | §5, §10.3 privacy boundaries |
| 07 | [Threat model](docs/07-threat-model.md) | §9.2 threat model; §9.1 controls |
| 08 | [Privacy / POPIA review](docs/08-privacy-popia-review.md) | §10 privacy and SA compliance |
| 09 | [KPI and metric definitions](docs/09-kpi-definitions.md) | §6 reporting, metrics and data products |
| 10 | [MVP backlog](docs/10-mvp-backlog.md) | §13 acceptance criteria; §15 Phase 1 |
| 11 | [Risk register](docs/11-risk-register.md) | §14.1 risk register |
| 12 | [MVP estimate and milestones](docs/12-mvp-estimate.md) | §14.2 pre-quote response; §15 phases |
| — | [Wireframe prototype](prototype/index.html) | Appendix A screen inventory; §7 UX direction |

## Phase 0 exit criteria (brief §15)

- [ ] Specification confirmed (scope, roles, workflows, exclusions) — [01](docs/01-discovery-brief.md)
- [ ] Architecture decided, with trade-offs and hosting options — [02](docs/02-architecture.md)
- [ ] Data model approved (ERD, data dictionary, classification, data flows) — [03](docs/03-erd.md) [04](docs/04-data-dictionary.md) [05](docs/05-data-classification.md) [06](docs/06-data-flow-diagrams.md)
- [ ] Threat model and privacy review complete — [07](docs/07-threat-model.md) [08](docs/08-privacy-popia-review.md)
- [ ] KPI definitions agreed — [09](docs/09-kpi-definitions.md)
- [ ] UX prototype validated with CRSA — [prototype/](prototype/index.html)
- [ ] Backlog with fixed acceptance criteria — [10](docs/10-mvp-backlog.md)
- [ ] Risk register — [11](docs/11-risk-register.md)
- [ ] MVP estimate — [12](docs/12-mvp-estimate.md)

## Repo layout

```
CRSA/
├── README.md          # This index and exit-criteria checklist
├── docs/              # Phase 0 documentation (01–12)
├── prototype/         # Static HTML wireframe prototype (no build step)
└── assets/            # Diagrams and images referenced by the docs
```

## Status

Phase 0 complete pending CRSA review and approval.
