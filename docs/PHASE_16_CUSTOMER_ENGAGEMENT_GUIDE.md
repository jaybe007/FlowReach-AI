# Phase 16: Omnichannel Customer Engagement & Composite Scoring Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Customer Engagement Service (`CustomerEngagementService`)  
**Database Table:** `customer_engagement_events`  

---

## 1. Omnichannel Engagement Overview

FlowReach AI engages leads and customers across four primary communication channels:
1. **Web Dashboard & Portal:** Interactive analytics, workflow creation, and billing management.
2. **Telegram:** Conversational sales bot, lead notifications, and executive reporting.
3. **WhatsApp:** Automated customer support, appointment scheduling, and renewal alerts.
4. **Email:** Marketing campaigns, transactional invoices, and executive outreach.

The `CustomerEngagementService` aggregates interactions from all channels into a unified engagement timeline and computes composite engagement scores.

---

## 2. Data Model (`CustomerEngagementEvent`)

```prisma
model CustomerEngagementEvent {
  id             String    @id @default(uuid())
  organisationId String    @map("organisation_id")
  customerId     String?   @map("customer_id")
  leadId         String?   @map("lead_id")
  channel        String    // web, telegram, whatsapp, email
  interactionType String   @map("interaction_type") // message_sent, message_received, link_clicked, doc_opened, portal_login
  sentimentScore Float?    @map("sentiment_score") // -1.0 to +1.0
  engagementWeight Float   @default(1.0) @map("engagement_weight")
  metadata       Json      @default("{}")
  occurredAt     DateTime  @default(now()) @map("occurred_at")

  @@index([organisationId, customerId])
  @@index([organisationId, leadId])
  @@index([organisationId, occurredAt])
  @@map("customer_engagement_events")
}
```

---

## 3. Composite Engagement Scoring Formulation

The composite engagement score ($0–100$) quantifies customer interest and responsiveness using a recency-weighted exponential decay model:

$$\text{EngagementScore} = \min\left(100, \sum_{e \in \text{Events}} w_e \cdot e^{-\lambda \cdot \Delta t_e}\right)$$

Where:
- $w_e$: Interaction weight based on channel and type:
  - `portal_login`: 10 points
  - `message_sent` (inbound inquiry): 15 points
  - `link_clicked` / `doc_opened`: 8 points
  - `message_received` (outbound delivered): 2 points
- $\lambda$: Half-life decay constant ($\lambda = \frac{\ln(2)}{14 \text{ days}}$).
- $\Delta t_e$: Elapsed time in days since event $e$.

### Engagement Health Tiers
- **Score $\ge 70$:** Highly Engaged (Prime candidate for expansion).
- **Score $40 - 69$:** Moderately Engaged (Stable adoption).
- **Score $< 40$:** Disengaged / Dormant (Triggers re-engagement workflow).

---

## 4. Channel Affinity Profiling

The service evaluates historical response rates to identify each customer's preferred channel:
- When a customer demonstrates a 3x higher response velocity on Telegram compared to Email, outgoing alerts and proposals are dynamically routed via Telegram.
