# Campus Rewards SA

**South Africa's digital sustainability infrastructure for higher education**

A multi-tenant Sustainability Management Platform that enables universities to measure, incentivise and report on campus recycling and environmental initiatives.

---

## The Problem

Universities already have recycling bins. Students rarely use them consistently because there is no incentive. Universities cannot accurately measure participation. Corporate organisations struggle to demonstrate local ESG impact. Campus Rewards SA connects all four stakeholders into one measurable circular economy ecosystem.

---

## How It Works

1. Student arrives at a Collection Point
2. Scans a QR Code or taps NFC
3. System verifies location (GPS check)
4. Student selects recyclable materials
5. Submission is recorded
6. Collection staff verify and weigh materials
7. Points are allocated based on verified quantities
8. ESG statistics update in real time

---

## Key Features

**For Students**
- Earn rewards for verified recycling
- Track personal recycling progress
- Participate in challenges and leaderboards
- Redeem points for rewards

**For Universities**
- Real-time recycling analytics dashboard
- Student participation tracking
- Collection point management
- ESG reporting and sustainability metrics

**For Corporate Sponsors**
- Verified material recovery statistics
- Student engagement metrics
- Campaign performance tracking
- Downloadable ESG reports and certificates

---

## Supported Material Streams

| Material | Points |
|----------|--------|
| PET bottles | 10 |
| Aluminium cans | 20 |
| Paper | 3 |
| Cardboard | 5 |
| Glass | 5 |
| Batteries | 50 |
| Electronic waste | 100 |

*Points are configurable by each university.*

---

## Tech Stack

- **Frontend:** Next.js, React, Tailwind CSS, shadcn/ui
- **Backend:** Firebase (Authentication, Firestore, Cloud Functions, Hosting)
- **Notifications:** Firebase Cloud Messaging
- **Email:** Resend
- **Maps:** Google Maps Platform
- **Analytics:** PostHog
- **Monitoring:** Sentry
- **Payments:** PayFast

---

## Project Structure

```
campus-rewards-sa/
├── .github/
│   └── ISSUE_TEMPLATE/
│       ├── bug_report.md
│       └── feature_request.md
├── src/
├── public/
├── README.md
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Firebase account

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/campus-rewards-sa.git

# Navigate to the project
cd campus-rewards-sa

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Roadmap

### Phase 1 — MVP
- [ ] Firebase project setup
- [ ] Student authentication
- [ ] Collection Point model
- [ ] QR code scanner
- [ ] Student home screen
- [ ] University dashboard
- [ ] Fraud prevention (GPS verification)
- [ ] Points and rewards system

### Phase 2 — Smart Hardware
- [ ] Reverse Vending Machine integration
- [ ] Smart bin support
- [ ] Automated weight capture
- [ ] Recycler marketplace
- [ ] Advanced analytics

### Phase 3 — AI & Scale
- [ ] AI-assisted contamination detection
- [ ] Predictive collection scheduling
- [ ] Carbon credit integration
- [ ] National benchmarking

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## Licence

All rights reserved. This is a proprietary project.

---

## Contact

**Campus Rewards SA**
- GitHub: [github.com/your-username/campus-rewards-sa](https://github.com/your-username/campus-rewards-sa)
