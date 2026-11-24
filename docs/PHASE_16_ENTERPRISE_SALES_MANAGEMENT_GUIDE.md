# Phase 16: Enterprise Sales Management & Territory Allocation Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Sales Management Service (`SalesManagementService`)  
**Database Tables:** `sales_activities`, `sales_territories`, `sales_quota_allocations`  

---

## 1. Enterprise Sales Operations Overview

Enterprise revenue growth requires rigorous execution across activities, territories, and quota targets. The `SalesManagementService` coordinates:
1. **Activity Recording:** High-fidelity logging of all omnichannel interactions (calls, meetings, demos, proposals).
2. **Territory Allocation:** Dynamic assignment of accounts and leads based on geography, vertical, and account tier.
3. **Quota & Performance Tracking:** Multi-period quota attainment tracking with real-time realization progress.

---

## 2. Sales Activity Ledger (`SalesActivity`)

Every engagement with an opportunity, lead, or account is captured in `sales_activities`:

```prisma
model SalesActivity {
  id             String    @id @default(uuid())
  organisationId String    @map("organisation_id")
  userId         String    @map("user_id")
  activityType   String    @map("activity_type") // call, meeting, email, demo, proposal, contract_review
  subject        String
  description    String?   @db.Text
  outcome        String?   // connected, meeting_completed, objection_raised, contract_sent
  durationMinutes Int?     @map("duration_minutes")
  leadId         String?   @map("lead_id")
  opportunityId  String?   @map("opportunity_id")
  customerId     String?   @map("customer_id")
  scheduledAt    DateTime? @map("scheduled_at")
  completedAt    DateTime? @map("completed_at")
  createdAt      DateTime  @default(now()) @map("created_at")

  @@index([organisationId, userId])
  @@index([organisationId, opportunityId])
  @@map("sales_activities")
}
```

### Activity Types & Velocity Weights
- `demo`: High signal (+25 deal velocity weight).
- `contract_review`: Closing signal (+40 deal velocity weight).
- `meeting`: Mid-funnel progression (+15 deal velocity weight).
- `call`: Outbound outreach (+5 deal velocity weight).

---

## 3. Sales Territory Allocation (`SalesTerritory`)

Enterprises distribute pipeline across defined operational territories to avoid account friction and ensure market coverage:

```prisma
model SalesTerritory {
  id             String    @id @default(uuid())
  organisationId String    @map("organisation_id")
  name           String
  code           String
  region         String?   // North America, EMEA, APAC, LATAM
  targetVertical String?   @map("target_vertical") // Fintech, Healthcare, Logistics, Enterprise SaaS
  assignedUserIds Json     @default("[]") @map("assigned_user_ids")
  isActive       Boolean   @default(true) @map("is_active")
  createdAt      DateTime  @default(now()) @map("created_at")
  updatedAt      DateTime  @updatedAt @map("updated_at")

  @@unique([organisationId, code])
  @@map("sales_territories")
}
```

### Standard Territory Matrix
| Territory Code | Name | Region | Focus Vertical |
| :--- | :--- | :--- | :--- |
| `TERR-EMEA-FIN` | EMEA Financial Services | EMEA | Banking, Insurance, FinTech |
| `TERR-NA-TECH` | North America Enterprise Tech | North America | Cloud, SaaS, AI/ML Infrastructure |
| `TERR-APAC-LOG` | APAC Logistics & Supply Chain | APAC | Freight, E-Commerce, Logistics |
| `TERR-GLOBAL-HC`| Global Healthcare & Life Sciences| Global | Pharma, Hospital Systems, HealthTech |

---

## 4. Sales Quota Allocation & Attainment (`SalesQuotaAllocation`)

Sales representatives are assigned quantitative quotas per fiscal period (Monthly, Quarterly, Annual):

```prisma
model SalesQuotaAllocation {
  id             String   @id @default(uuid())
  organisationId String   @map("organisation_id")
  userId         String   @map("user_id")
  periodType     String   @map("period_type") // monthly, quarterly, annual
  periodIdentifier String @map("period_identifier") // 2026-Q4, 2026-11
  targetAmount   Decimal  @db.Decimal(12, 2) @map("target_amount")
  attainedAmount Decimal  @default(0.00) @db.Decimal(12, 2) @map("attained_amount")
  currency       String   @default("USD")
  createdAt      DateTime @default(now()) @map("created_at")
  updatedAt      DateTime @updatedAt @map("updated_at")

  @@unique([organisationId, userId, periodIdentifier])
  @@map("sales_quota_allocations")
}
```

### 4.1 Real-Time Quota Realisation Percentage
$$\text{Attainment} = \left(\frac{\text{attainedAmount}}{\text{targetAmount}}\right) \times 100\%$$

When closed-won deals are logged in `SalesOpportunity` (`status = 'won'`), the attained amount automatically updates and recalculates the rep's ranking on the enterprise sales leaderboard.
