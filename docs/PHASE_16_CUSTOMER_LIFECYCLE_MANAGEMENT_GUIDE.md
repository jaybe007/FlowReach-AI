# Phase 16: Customer Lifecycle Management & State Machine Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Customer Lifecycle Service (`CustomerLifecycleService`)  
**Database Table:** `customer_lifecycle_events`  

---

## 1. The Unified 13-Stage Customer Lifecycle

FlowReach AI models customer progression as a deterministic, auditable state machine consisting of 13 distinct stages:

```
[1. Anonymous Prospect] ──> [2. Identified Lead] ──> [3. Qualified Lead] 
         │                                                    │
         v                                                    v
[13. Reactivated Customer]                            [4. Sales Opportunity]
         ^                                                    │
         │                                                    v
[12. Churned Customer] <── [11. At Risk] <──────────── [5. Proposal / Quotation]
         ^                         ^                          │
         │                         │                          v
[10. Renewal Window] ──> [9. Expansion Ready] <────── [6. Negotiation]
         ^                         ^                          │
         │                         │                          v
         +──────── [8. Active / Adopted] <──────────── [7. Onboarding]
```

### 1.1 Stage Definitions & Criteria

| Stage # | Stage Identifier | Stage Label | Entry Criteria | Exit Criteria |
| :---: | :--- | :--- | :--- | :--- |
| **1** | `anonymous_prospect` | Anonymous Prospect | Unauthenticated web visitor or public domain lookup | Contact form, newsletter sign-up, or lead capture |
| **2** | `identified_lead` | Identified Lead | Captured email, social profile, or enriched phone number | Engagement threshold met (intent score >= 40) |
| **3** | `qualified_lead` | Qualified Lead | BANT/CHAMP criteria validated; ICP match confirmed | Sales rep accepts lead and converts to Opportunity |
| **4** | `sales_opportunity` | Sales Opportunity | Qualified deal created with budget and stakeholder map | Requirements validated; formal pricing requested |
| **5** | `proposal_sent` | Proposal / Quotation | Official proposal or quotation generated and delivered | Formal contract terms and pricing review requested |
| **6** | `negotiation` | Negotiation | Legal/procurement review, commercial terms redlining | Mutual agreement reached; verbal commitment granted |
| **7** | `onboarding` | Onboarding | Contract signed; initial invoice issued or paid | All onboarding milestones completed; system live |
| **8** | `active_customer` | Active / Adopted | System fully deployed; monthly active usage established | Health drop (< 50) OR high quota consumption (> 85%) |
| **9** | `growing_customer` | Expansion Ready | High health score (>= 80), quota limit near capacity | Add-on purchased OR upgraded tier activated |
| **10** | `renewal` | Renewal Window | Contract within 90 days of expiration | Multi-year extension signed OR contract auto-renewed |
| **11** | `at_risk_customer` | At Risk | Health score drops (< 50), payment fails, or usage decays | CSM intervention success OR contract cancelled |
| **12** | `churned_customer` | Churned Customer | Subscription cancelled, suspended, or contract lapsed | Win-back campaign succeeds; reactivation signed |
| **13** | `reactivated_customer`| Reactivated Customer | Former customer re-subscribes after previous churn | Normalized adoption milestones verified |

---

## 2. Transition Auditing (`CustomerLifecycleEvent`)

Every state change creates an immutable event in `customer_lifecycle_events`:

```prisma
model CustomerLifecycleEvent {
  id             String    @id @default(uuid())
  organisationId String    @map("organisation_id")
  customerId     String?   @map("customer_id")
  leadId         String?   @map("lead_id")
  fromStage      String?   @map("from_stage")
  toStage        String    @map("to_stage")
  triggerReason  String    @map("trigger_reason")
  metadata       Json      @default("{}")
  actorUserId    String?   @map("actor_user_id")
  createdAt      DateTime  @default(now()) @map("created_at")

  @@index([organisationId, customerId])
  @@index([organisationId, leadId])
  @@map("customer_lifecycle_events")
}
```

### 2.1 Transition Record Example
```json
{
  "id": "evt-77382-99",
  "organisationId": "org-cloudcurrent-01",
  "customerId": "cust-88210",
  "fromStage": "active_customer",
  "toStage": "growing_customer",
  "triggerReason": "API quota consumption reached 92% for 2 consecutive billing cycles; health score is 89/100",
  "metadata": {
    "currentPlan": "Enterprise Standard",
    "recommendedPlan": "Enterprise Ultra",
    "detectedBy": "ExpansionRevenueService"
  },
  "actorUserId": "system-autonomous-growth-engine",
  "createdAt": "2026-11-24T12:00:00.000Z"
}
```

---

## 3. Stage Velocity & Churn Prevention

The `CustomerLifecycleService` continuously evaluates stage velocity. Accounts languishing beyond predefined SLAs trigger autonomous alerts:
- **Opportunity in Negotiation > 21 Days:** Dispatches `schedule_closing_call` Next Best Action.
- **Onboarding in Progress > 30 Days:** Flags onboarding project as `delayed` with high priority.
- **Renewal Window < 45 Days with No Active Action:** Schedules executive renewal outreach.
