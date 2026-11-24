# Phase 16: Next Best Action (NBA) Engine Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Next Best Action Service (`NextBestActionService`)  
**Database Table:** `sales_action_recommendations`  

---

## 1. Engine Objective & Overview

The Next Best Action (NBA) Engine evaluates telemetry across leads, sales opportunities, and active customer accounts to determine the single most impactful commercial action a representative or automated workflow should execute next.

Each recommendation provides:
1. **Target Entity:** Lead, Opportunity, or Customer Account.
2. **Action Type:** Concrete commercial task (e.g., `schedule_demo`, `send_proposal`, `initiate_expansion`, `send_renewal_offer`).
3. **Priority Level:** `urgent`, `high`, `medium`, or `low`.
4. **Verifiable Telemetry Evidence:** Objective data points explaining why the action was generated.
5. **Expected Benefit:** Quantified commercial impact (e.g., "+$45,000 ARR Win", "Preserve $32,400 ARR").
6. **Confidence Score:** Model confidence metric ($0.00–1.00$).
7. **Draft Content:** Actionable draft messaging ready for review.

---

## 2. Priority Ranking & Scoring Formulation

Recommendations are ordered by Priority Category followed by Creation Timestamp:

$$\text{PriorityRank} = f(\text{DealValue}, \text{DaysInactive}, \text{ChurnRisk}, \text{QuotaCapPercent})$$

| Priority | Criteria Trigger | Target SLA |
| :--- | :--- | :--- |
| `urgent` | Deal value > $50k in negotiation; or Churn risk > 80% on contract expiring < 30 days | < 4 hours |
| `high` | Customer API usage > 90% for 2 months; or Lead intent score > 85 | < 24 hours |
| `medium` | Routine 60-day renewal prep; or Quarterly business review check-in | < 3 days |
| `low` | Re-engagement outreach for stalled low-velocity prospects | < 7 days |

---

## 3. Data Model (`SalesActionRecommendation`)

```prisma
model SalesActionRecommendation {
  id              String    @id @default(uuid())
  organisationId  String    @map("organisation_id")
  entityType      String    @map("entity_type") // lead, opportunity, customer
  entityId        String    @map("entity_id")
  actionType      String    @map("action_type")
  priority        String    @default("medium") // low, medium, high, urgent
  title           String
  reason          String    @db.Text
  evidence        Json      @default("[]")
  expectedBenefit String    @map("expected_benefit")
  confidenceScore Float     @default(0.80) @map("confidence_score")
  draftContent    String?   @db.Text @map("draft_content")
  status          String    @default("active") // active, completed, dismissed, expired
  expiresAt       DateTime? @map("expires_at")
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")

  @@index([organisationId, status])
  @@index([organisationId, entityType, entityId])
  @@map("sales_action_recommendations")
}
```

---

## 4. Execution, Completion & Feedback Loop

### 4.1 One-Click Action Completion
When a sales representative executes a recommended action:
1. The action status is updated to `completed`.
2. Representative notes and outcome feedback are appended to `draftContent`.
3. An audit event is logged to `SalesActivity` or `CustomerLifecycleEvent`.
4. The recommendation model incorporates the outcome to tune future confidence scoring.

### 4.2 Dismissal & Feedback
If a recommendation is declined:
1. Status is updated to `dismissed`.
2. The representative provides an optional reason code (e.g. "Competitor win", "Budget postponed").
3. Similar action triggers are suppressed for 14 days to prevent alert fatigue.
