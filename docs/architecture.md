# Campus Rewards SA MVP Architecture

## Core flow

```text
Student
  ↓
Student identity
  ↓
Reverse Vending Machine (RVM)
  ↓
Physical container validation
  ↓
RVM transaction
  ↓
Supplier API / webhook / approved data feed
  ↓
Campus Rewards SA transaction validation
  ↓
Firestore
  ├── Rewards / points
  ├── Student activity
  ├── Impact calculations
  └── University analytics
```

## Verification model

The RVM is the primary physical verification layer. Campus Rewards SA should not require students to manually report recycling as the normal path.

The platform validates the digital event by checking:

- Registered RVM identity
- Unique transaction ID
- Student identity
- Supported material
- Quantity or weight where supplied
- Timestamp
- RVM validation result
- Processing status

## Core entities

- `users`
- `universities`
- `campuses`
- `rvms`
- `materialStreams`
- `transactions`
- `rewardTransactions`
- `rewards`
- `redemptions`
- `impactMetrics`

## Integration principle

RVM supplier integration must be isolated behind a small adapter layer. The application should not depend directly on one manufacturer's API shape. Supplier-specific payloads should be mapped into the internal `RVMTransaction` model.

## Impact principle

Transaction facts are verified when supplied by the RVM or integration. Environmental outcomes such as CO2e and diversion are calculated using documented methodologies and must be labelled as estimates where appropriate.

## Security principle

No RVM credentials, API secrets or Firebase private credentials belong in source control. Secrets must be stored in environment variables or an appropriate secret-management system.
