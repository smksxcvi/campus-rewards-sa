# Campus Rewards SA

**Making recycling rewarding. Making impact measurable.**

Campus Rewards SA is a digital recycling and impact platform for higher education. It connects students, Reverse Vending Machines (RVMs), universities and circular economy partners to make campus recycling easier to verify, more rewarding and more measurable.

The platform is being designed around verified RVM transactions rather than self-reported recycling.

---

## Why Campus Rewards SA?

RVM manufacturers provide the physical infrastructure for automated collection. Campus Rewards SA is designed to sit above that infrastructure as the **student engagement, rewards and institutional intelligence layer**.

The platform is intended to be:

- **University-focused**, built around the needs of higher education sustainability and operations teams
- **RVM-enabled**, using the machine as the primary physical verification layer
- **Hardware-flexible**, with an integration architecture intended to support multiple RVM suppliers over time
- **Student-centred**, connecting verified recycling behaviour to incentives and personal impact
- **Data-driven**, turning recycling transactions into useful institutional intelligence
- **Circular-economy oriented**, with a pathway for recyclers and upcyclers to become part of the recovery ecosystem
- **South Africa-focused**, while being designed for expansion across campuses and institutions

---

## The Problem

Universities generate significant volumes of recyclable waste, but recycling systems often struggle with participation, visibility and measurement.

Common challenges include:

- Students have little incentive to recycle consistently
- Recycling participation is difficult to measure at an individual level
- Universities lack reliable, granular recycling data
- Recycling infrastructure can exist without meaningful engagement
- Sustainability teams need clearer evidence of environmental outcomes
- Circular economy partners need better visibility into material recovery

Campus Rewards SA aims to connect the physical act of recycling with digital participation, incentives and measurable impact.

---

## The Solution

Campus Rewards SA uses Reverse Vending Machines as the primary physical verification layer.

Instead of asking students to manually report what they recycled, the intended flow is:

1. A student identifies themselves through Campus Rewards SA
2. The student deposits an eligible recyclable container into an RVM
3. The RVM physically validates the container
4. A verified transaction is generated
5. Campus Rewards SA processes and records the transaction
6. The student's rewards and impact data are updated
7. Universities gain access to aggregated recycling and participation insights
8. Material can move into downstream recycling or upcycling pathways

This creates a more credible connection between recycling behaviour, rewards and measurable environmental outcomes.

---

## System Architecture

```text
ÔöîÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÉ
Ôöé   STUDENT    Ôöé
ÔööÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔö¼ÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÿ
       Ôöé identifies themselves
       Ôû╝
ÔöîÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÉ
Ôöé Campus Rewards SA    Ôöé
Ôöé Student Account      Ôöé
ÔööÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔö¼ÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÿ
           Ôöé
           Ôû╝
ÔöîÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÉ
Ôöé Reverse Vending      Ôöé
Ôöé Machine (RVM)        Ôöé
Ôöé physical validation  Ôöé
ÔööÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔö¼ÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÿ
           Ôöé verified transaction
           Ôû╝
ÔöîÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÉ
Ôöé RVM Supplier API /   Ôöé
Ôöé Webhook / Data Feed  Ôöé
ÔööÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔö¼ÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÿ
           Ôöé
           Ôû╝
ÔöîÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÉ
Ôöé Campus Rewards SA Backend   Ôöé
Ôöé transaction + rewards data Ôöé
ÔööÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔö¼ÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔö¼ÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÿ
       Ôöé         Ôöé
       Ôû╝         Ôû╝
ÔöîÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÉ  ÔöîÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÉ
Ôöé Student   Ôöé  Ôöé University       Ôöé
Ôöé ExperienceÔöé  Ôöé Intelligence     Ôöé
ÔööÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÿ  ÔööÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔö¼ÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÿ
                         Ôöé
                         Ôû╝
                ÔöîÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÉ
                Ôöé Recyclers &     Ôöé
                Ôöé Upcyclers       Ôöé
                ÔööÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÿ
```

The exact integration mechanism will depend on the RVM supplier selected for deployment.

---

## Who Campus Rewards SA Serves

### Students

Students can:

- Earn rewards for verified recycling
- Track recycling activity
- See personal impact over time
- Participate in recycling campaigns and challenges
- Access partner-funded rewards and incentives

### Universities

Universities can:

- Monitor verified recycling activity
- Understand student participation
- Analyse material streams
- Track RVM utilisation
- Measure waste diversion
- Support sustainability and ESG reporting
- Evaluate recycling campaigns and infrastructure performance

### Recyclers & Upcyclers

The wider recovery ecosystem can potentially benefit from:

- Better visibility into recovered material volumes
- Traceability of material recovery pathways where supported
- More consistent material collection from participating campuses
- Access to a structured university recycling ecosystem
- Opportunities to participate in circular economy campaigns

Campus Rewards SA does not assume that every collected material will be upcycled. The intended platform model is to make downstream recovery pathways more visible and measurable where appropriate.

### Brands, Sponsors & Sustainability Partners

Future partners may use the platform to support:

- Student recycling campaigns
- Partner-funded rewards
- Verified engagement metrics
- Circular economy initiatives
- Sustainability and impact reporting

---

## Core Platform Capabilities

### RVM Transaction Integration

The platform is designed to receive and process verified transactions from Reverse Vending Machines through supplier APIs, webhooks or approved data exports.

Each transaction may include:

- Transaction ID
- RVM ID
- Student identifier
- Timestamp
- Material stream
- Quantity, units or weight
- RVM validation result
- Transaction status

### Student Identity

Students will have a secure account linked to their campus affiliation and recycling activity.

The architecture will support:

- Student registration and login
- Unique recycling identifiers
- Campus affiliation
- Future university SSO integration

### Rewards and Engagement

Verified recycling activity can trigger:

- Points
- Partner-funded rewards
- Challenges
- Campaign participation
- Achievement milestones
- Non-monetary recognition

Rewards are intended to be based on verified RVM transactions, not self-reported submissions.

### Impact Intelligence

Campus Rewards SA aims to measure and communicate:

- Materials collected
- Recycling transactions
- Student participation
- Waste diverted from general waste pathways
- RVM utilisation
- Estimated environmental impact
- Material recovery pathways

Environmental estimates, including CO2e calculations, should use documented methodologies and clearly distinguish calculated estimates from directly verified transaction data.

### University Dashboard

University stakeholders will be able to explore:

- Total materials collected
- Material stream breakdown
- Active participants
- Recycling frequency
- RVM utilisation
- Location-level participation
- Trends over time
- Estimated environmental outcomes

---

## Verified Data vs Estimated Impact

Campus Rewards SA should distinguish between what the system directly verifies and what it calculates.

| Data category | Example |
|---|---|
| **Verified** | RVM transaction ID |
| **Verified** | RVM that processed the transaction |
| **Verified** | Transaction timestamp |
| **Verified** | Material type recorded by the RVM |
| **Verified** | Quantity, units or weight where supplied by the RVM |
| **Calculated** | Estimated CO2e impact |
| **Calculated** | Estimated waste diversion |
| **Calculated** | Other environmental impact indicators derived from methodology |

Calculated impact metrics should use documented assumptions and methodologies. They should not be presented as direct measurements when they are estimates.

---

## RVM Transaction Integrity

The Reverse Vending Machine provides the first layer of physical verification by determining whether an eligible container has been accepted.

Campus Rewards SA focuses on protecting the digital transaction and rewards process.

Key integrity controls include:

- Validating RVM-generated transaction IDs
- Confirming transactions originate from registered machines or approved integrations
- Preventing duplicate transaction processing
- Preventing rewards from being credited twice
- Maintaining transaction and reward audit trails
- Flagging malformed or unusual activity
- Supporting reconciliation against RVM or supplier reports

The MVP does not rely on mandatory GPS verification or manual recycling submissions as the primary proof of recycling.

---

## Material Recovery & Upcycling

Collection is only one part of the circular economy.

Where operational partnerships allow, Campus Rewards SA can connect verified collection data with downstream recovery information to help answer:

> **What happened to the material after it was collected?**

Potential downstream pathways include:

**RVM ÔåÆ Collection / Sorting ÔåÆ Recycler ÔåÆ Recycled Material**

or, where suitable:

**RVM ÔåÆ Collection / Sorting ÔåÆ Upcycler ÔåÆ New Product / Application**

This creates an opportunity to move beyond measuring how much material was collected toward understanding how recovered materials contribute to circular value chains.

The platform will only claim downstream recovery or upcycling where that information can be substantiated by the relevant operational partner or data source.

---

## Material Streams

The exact materials supported will depend on the RVM hardware deployed during the pilot.

Potential streams include:

- PET beverage bottles
- Aluminium cans
- Other eligible beverage packaging supported by the selected RVM

Additional material streams may be introduced as the platform and hardware ecosystem expands.

Points and incentives will be configurable according to material value, campaign rules and partner agreements.

---

## Data & Privacy Principles

Campus Rewards SA is expected to process personal information when linking students to their verified recycling activity. The platform will therefore be designed with privacy and responsible data handling in mind.

Key principles include:

- Collect only information needed for the service
- Keep personal identity data separate from aggregated institutional reporting where practical
- Give students appropriate visibility into their personal activity
- Provide universities with appropriate access to institutional information rather than unrestricted personal data
- Protect personal information through appropriate technical and organisational safeguards
- Establish retention, access and deletion rules as the product moves toward deployment
- Distinguish personal data from environmental and operational data

For South African deployment, POPIA compliance requirements will need to be assessed as part of the production implementation. The Information Regulator is responsible for monitoring and enforcing POPIA compliance in South Africa. See the [Information Regulator](https://inforegulator.org.za/) for official guidance.

This README is not legal advice and does not replace a formal privacy or compliance assessment.

---

## Technology

The MVP architecture is being developed around:

- **Frontend:** Next.js, React, Tailwind CSS
- **Backend:** Firebase
- **Authentication:** Firebase Authentication
- **Database:** Cloud Firestore
- **Server-side logic:** Cloud Functions
- **Hosting:** Firebase Hosting or compatible deployment infrastructure
- **RVM integration:** Supplier APIs, webhooks or approved transaction data exports

Technology choices may evolve as RVM integration requirements become clearer.

---

## MVP Roadmap

### Milestone 1: MVP Foundation

- [ ] Set up Campus Rewards SA RVM and data foundation
- [ ] Implement student accounts and campus identity
- [ ] Create RVM, location and material stream data model

### Milestone 2: RVM Transaction MVP

- [ ] Integrate verified RVM recycling transactions
- [ ] Implement RVM transaction integrity and rewards protection

### Milestone 3: Student Experience

- [ ] Build the student recycling and impact dashboard
- [ ] Build the rewards and circular engagement engine

### Milestone 4: University Intelligence

- [ ] Build the university recycling, operations and ESG dashboard

See the repository's GitHub Issues and Milestones for the active development roadmap.

---

## Pilot Context

Campus Rewards SA is being designed for deployment within a South African higher education environment.

The initial MVP is intended to validate whether RVM-enabled recycling, digital incentives and verified impact data can improve recycling participation and provide universities with better sustainability intelligence.

The architecture is designed to support expansion across multiple campuses and, over time, multiple universities and RVM suppliers.

---

## Project Status

Campus Rewards SA is currently in the MVP development and pilot preparation stage.

The current priority is to build the software and integration foundation required to connect students, RVM transactions, rewards and institutional impact reporting.

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm
- Firebase account

### Installation

```bash
# Clone the repository
git clone https://github.com/kefiloesello/campus-rewards-sa.git

# Navigate to the project
cd campus-rewards-sa

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local

# Run the development server
npm run dev
```

Open `http://localhost:3000` in your browser.

> Configuration requirements may change as RVM integrations are introduced.

---

## Contributing

This repository is currently part of the active development of Campus Rewards SA.

Contributions, ideas and collaboration opportunities may be considered where they support the project's mission of making recycling more rewarding and environmental impact more measurable.

---

## Licence

All rights reserved.

Campus Rewards SA is a proprietary project developed by SMKSXCVI Pty Ltd.

---

## Contact

**Campus Rewards SA**

Developed by **SMKSXCVI Pty Ltd**

- GitHub: https://github.com/kefiloesello/campus-rewards-sa

---

*Making recycling rewarding. Making impact measurable.*
