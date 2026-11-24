# Phase 16: Subscription Renewal Management & Retention Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Renewal Management Service (`RenewalManagementService`)  
**Database Table:** `subscription_renewal_records`  

---

## 1. Renewal Management Architecture

Subscription renewals represent the bedrock of recurring revenue. Unanticipated churn or delayed renewal discussions degrade Gross Revenue Retention (GRR). The `RenewalManagementService` enforces a proactive 90-day renewal cycle:

```
[90 Days Out] ──> [60 Days Out] ──> [30 Days Out] ──> [0 Days: Renewal]
  Initial Audit     Business Review   Final Terms Lock   Contract Executed
  Health Check       Multi-Year Offer   Executive Escalation
```

---

## 2. Renewal Window Milestones

| Window Tier | Trigger | Required Action |
| :--- | :--- | :--- |
| **90-Day Window** | Expiration in 90 days | Automated account health audit; identify key stakeholders and usage trends. |
| **60-Day Window** | Expiration in 60 days | Schedule Executive QBR; present multi-year commitment with 10% rate lock. |
| **30-Day Window** | Expiration in 30 days | Deliver final contract renewal addendum; track procurement and legal review. |
| **< 14 Days Overdue**| Contract unrenewed | Flag critical risk; escalate to VP of Sales and CEO for executive intervention. |

---

## 3. Data Model (`SubscriptionRenewalRecord`)

```prisma
model SubscriptionRenewalRecord {
  id                    String    @id @default(uuid())
  organisationId        String    @map("organisation_id")
  subscriptionId        String    @map("subscription_id")
  customerId            String    @map("customer_id")
  renewalDate           DateTime  @map("renewal_date")
  currentArr            Decimal   @db.Decimal(12, 2) @map("current_arr")
  proposedArr           Decimal   @db.Decimal(12, 2) @map("proposed_arr")
  renewalStatus         String    @default("pending") // pending, in_negotiation, renewed, churned
  earlyInterventionFlag Boolean   @default(false) @map("early_intervention_flag")
  churnRiskScore        Float     @default(0.15) @map("churn_risk_score")
  offeredTerms          Json      @default("{}") @map("offered_terms")
  renewedAt             DateTime? @map("renewed_at")
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")

  @@index([organisationId, renewalDate])
  @@index([organisationId, renewalStatus])
  @@map("subscription_renewal_records")
}
```

---

## 4. Early Intervention Triggering

An account is automatically flagged with `earlyInterventionFlag = true` when:
1. Customer health score drops below $60/100$ within the 90-day window.
2. Inbound support tickets indicate unresolved SLA breaches or dissatisfaction.
3. Daily active user logins decline by $> 30\%$ over a 30-day moving window.
4. Primary executive sponsor has departed or changed roles.

When flagged, an emergency retention task is routed to the customer success leadership team.
