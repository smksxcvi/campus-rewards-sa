# Campus Rewards SA

**Making recycling rewarding. Making impact measurable.**

Campus Rewards SA is a digital recycling and impact platform for higher education. It connects students, Reverse Vending Machines (RVMs), universities and circular economy partners to make campus recycling easier to verify, more rewarding and more measurable.

The platform is being designed around verified RVM transactions rather than self-reported recycling.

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

This creates a more credible connection between recycling behaviour, rewards and measurable environmental outcomes.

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

### Circular Economy Partners

Future partners may include recyclers, upcyclers, brands and sustainability organisations that can benefit from:

- Improved material recovery visibility
- Verified recycling activity data
- Student engagement opportunities
- Circular economy campaigns
- Measurable environmental impact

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

Environmental estimates, including CO2e calculations, should use documented methodologies and clearly distinguish verified data from calculated estimates.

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

## Material Streams

The exact materials supported will depend on the RVM hardware deployed during the pilot.

Potential streams include:

- PET bottles
- Aluminium cans
- Glass containers
- Other eligible beverage packaging

Additional material streams may be introduced as the platform and hardware ecosystem expands.

Points and incentives will be configurable according to material value, campaign rules and partner agreements.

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

## Project Status

Campus Rewards SA is currently in the MVP development and pilot preparation stage.

The project is being developed to explore how verified recycling infrastructure, digital incentives and impact data can improve recycling participation within higher education.

The initial focus is on building an RVM-enabled model that can support a future campus pilot.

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

Campus Rewards SA is a proprietary project.

---

## Contact

**Campus Rewards SA**

Developed by **SMKSXCVI Pty Ltd**

- GitHub: https://github.com/kefiloesello/campus-rewards-sa

---

*Making recycling rewarding. Making impact measurable.*
