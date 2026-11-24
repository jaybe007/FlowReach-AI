# Phase 16: Revenue Intelligence Architecture & Financial Integrity Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Revenue Intelligence Engine (`RevenueIntelligenceService`)  
**Database Tables:** `saas_subscriptions`, `saas_invoices`, `saas_subscription_history`, `revenue_metric_snapshots`  

---

## 1. Architectural Boundary & Integrity Principle

In enterprise SaaS systems, conflating pipeline deal value with recognized accounting revenue leads to inaccurate reporting, audit failures, and compliance violations. FlowReach AI enforces a strict architectural boundary between:

1. **Recognized Revenue (Collected Financial Facts):** Derived solely from active `SaasSubscription` contracts and paid `SaasInvoice` records (`status = 'paid'`).
2. **Pipeline Estimates (Prospective Sales Opportunities):** Stored in `SalesOpportunity` as `estimatedValue` weighted by `winProbability`. These records are treated strictly as forecasting indicators and are **NEVER** added to MRR, ARR, or recognized ledger accounts.

```
+-------------------------------------------------------------+
|                     FLOWREACH AI DATA CORE                  |
+-------------------------------------------------------------+
               |                               |
               v                               v
+-------------------------------+   +-------------------------------+
|     RECOGNIZED REVENUE        |   |      PIPELINE ESTIMATES       |
|  - saas_invoices (status=paid)|   |  - sales_opportunities       |
|  - saas_subscriptions (active)|   |  - opportunity_stages         |
|  - saas_subscription_history  |   |  - deal_probability_weights   |
+-------------------------------+   +-------------------------------+
               |                               |
               v                               v
+-------------------------------+   +-------------------------------+
|  ACTUAL FINANCIAL METRICS     |   |   FORECASTING & SIMULATION    |
|  MRR, ARR, NRR, GRR, ARPU     |   |   Expected Pipeline Value     |
|  Collected Cash Flow          |   |   Weighted Deal Velocity      |
+-------------------------------+   +-------------------------------+
               |                               |
               +---------------+---------------+
                               |
                               v
               +-------------------------------+
               |  REVENUE INTEGRITY GUARDRAIL  |
               |  Strict Segregation Enforced  |
               +-------------------------------+
```

---

## 2. Core Financial Metric Formulations

### 2.1 Monthly Recurring Revenue (MRR)
MRR represents the normalized monthly recurring subscription revenue under active contracts:

$$\text{MRR} = \sum_{s \in \text{ActiveSubscriptions}} \text{NormalizeMonthly}(s.\text{currentPrice}, s.\text{billingCycle})$$

Where normalization maps:
- `monthly`: $\text{Price}$
- `quarterly`: $\frac{\text{Price}}{3}$
- `annual`: $\frac{\text{Price}}{12}$

### 2.2 Annual Recurring Revenue (ARR)
$$\text{ARR} = \text{MRR} \times 12$$

### 2.3 Average Revenue Per User/Account (ARPU)
$$\text{ARPU} = \frac{\text{MRR}}{|\text{ActiveSubscriptions}|}$$

### 2.4 Net Revenue Retention (NRR)
NRR measures the percentage of recurring revenue retained from existing customers over a 30-day period, accounting for upgrades, downgrades, and churn:

$$\text{NRR} = \frac{\text{BaseRevenue} + \text{ExpansionRevenue} - \text{ContractionRevenue} - \text{ChurnedRevenue}}{\text{BaseRevenue}} \times 100\%$$

- **BaseRevenue:** Total collections from the cohort 60 to 30 days prior.
- **ExpansionRevenue:** Additional prorated revenue from upgrades (`action = 'upgraded'`).
- **ContractionRevenue:** Revenue lost from downgrades (`action = 'downgraded'`).
- **ChurnedRevenue:** Revenue lost from cancellations or suspensions (`action = 'cancelled'`).

### 2.5 Gross Revenue Retention (GRR)
GRR measures retained revenue without taking credit for expansion:

$$\text{GRR} = \frac{\text{BaseRevenue} - \text{ContractionRevenue} - \text{ChurnedRevenue}}{\text{BaseRevenue}} \times 100\%$$

GRR cannot exceed 100% and provides a pure signal of customer retention stability.

### 2.6 Customer Lifetime Value (LTV) and CAC Ratio
$$\text{LTV} = \text{ARPU} \times \text{AverageCustomerLifespanMonths}$$
$$\text{LTV : CAC} = \frac{\text{LTV}}{\text{CAC}}$$

Healthy enterprise SaaS profiles maintain an LTV:CAC ratio exceeding $3.0\times$.

---

## 3. Daily Snapshot Persistence & Idempotency

To power historical trend analytics without recomputing massive ledger history on every request, `RevenueIntelligenceService` captures a daily snapshot stored in `RevenueMetricSnapshot`:

```prisma
model RevenueMetricSnapshot {
  id                     String   @id @default(uuid())
  organisationId         String   @map("organisation_id")
  snapshotDate           DateTime @map("snapshot_date")
  mrr                    Decimal  @db.Decimal(12, 2)
  arr                    Decimal  @db.Decimal(14, 2)
  newCustomerRevenue     Decimal  @db.Decimal(12, 2)
  expansionRevenue       Decimal  @db.Decimal(12, 2)
  contractionRevenue     Decimal  @db.Decimal(12, 2)
  churnedRevenue         Decimal  @db.Decimal(12, 2)
  nrrPercent             Decimal  @db.Decimal(5, 2)
  grrPercent             Decimal  @db.Decimal(5, 2)
  cac                    Decimal  @db.Decimal(10, 2)
  ltv                    Decimal  @db.Decimal(12, 2)
  arpu                   Decimal  @db.Decimal(10, 2)
  activeSubscribersCount Int      @map("active_subscribers_count")
  currency               String   @default("USD")

  @@unique([organisationId, snapshotDate])
  @@map("revenue_metric_snapshots")
}
```

The composite unique index `[organisationId, snapshotDate]` ensures that multiple background runs within the same calendar day update the existing record rather than creating duplicate entries.

---

## 4. Multi-Tenant Isolation

All queries filter strictly by `organisationId` extracted from verified JWT claims (`TenantGuard`). Cross-tenant financial aggregation is architecturally prohibited at both the database and service layer.
