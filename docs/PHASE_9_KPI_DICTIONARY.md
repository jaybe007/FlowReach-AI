# FLOWREACH AI – CENTRAL KPI & METRIC DICTIONARY
## Enterprise Standard Metric Governance & Calculation Specifications

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 9 – Central Metric Registry (`AnalyticsMetricDefinition`)  

---

## 1. Overview & Governance Standard

The FlowReach AI KPI Registry acts as the definitive operational and mathematical standard for all business metrics. All dashboards, AI analysts, automated reports, and alerting engines compute values strictly in accordance with these formulas.

---

## 2. Executive & Financial KPIs

### TOTAL_REVENUE
- **Metric Key:** `TOTAL_REVENUE`
- **Category:** `executive` / `finance`
- **Unit:** `usd`
- **Formula:** $\sum(\text{SalesContract.contractValue} \times \text{ExchangeRate})$ where status $\in$ [`active`, `signed`, `completed`].
- **Direction:** Higher is better.
- **Business Meaning:** Confirmed, legally verified contracted or collected revenue in normalized USD. Strictly excludes unweighted pipeline deals or draft proposals.

### ARR (Annual Recurring Revenue)
- **Metric Key:** `ARR`
- **Category:** `executive` / `finance`
- **Unit:** `usd`
- **Formula:** $\sum(\text{CustomerAccount.arr} \times \text{ExchangeRate})$ where customerStatus $\in$ [`active`, `onboarding`, `needs_attention`].
- **Direction:** Higher is better.
- **Business Meaning:** Normalized annualized recurring subscription value across all currently active customer accounts.

### MRR (Monthly Recurring Revenue)
- **Metric Key:** `MRR`
- **Category:** `executive` / `finance`
- **Unit:** `usd`
- **Formula:** $\sum(\text{CustomerAccount.mrr} \times \text{ExchangeRate})$ where customerStatus $\in$ [`active`, `onboarding`, `needs_attention`].
- **Direction:** Higher is better.
- **Business Meaning:** Predictable monthly recurring subscription stream.

### WEIGHTED_PIPELINE
- **Metric Key:** `WEIGHTED_PIPELINE`
- **Category:** `sales` / `finance`
- **Unit:** `usd`
- **Formula:** $\sum(\text{SalesOpportunity.estimatedValue} \times \frac{\text{winProbability}}{100} \times \text{ExchangeRate})$ where status = `open`.
- **Direction:** Higher is better.
- **Business Meaning:** Probability-adjusted expected monetary yield from all currently active sales opportunities.

---

## 3. Sales & Pipeline Performance KPIs

### WIN_RATE
- **Metric Key:** `WIN_RATE`
- **Category:** `sales`
- **Unit:** `percentage`
- **Formula:** $\frac{\text{ClosedWonDealsCount}}{\text{ClosedWonDealsCount} + \text{ClosedLostDealsCount}} \times 100$
- **Target Value:** 30.0%
- **Warning Threshold:** 20.0%
- **Critical Threshold:** 10.0%
- **Direction:** Higher is better.
- **Business Meaning:** Proportion of completed sales opportunities successfully converted into signed deals.

### AVG_DEAL_SIZE
- **Metric Key:** `AVG_DEAL_SIZE`
- **Category:** `sales`
- **Unit:** `usd`
- **Formula:** $\frac{\sum\text{WonDealsValue}}{\text{WonDealsCount}}$
- **Direction:** Higher is better.
- **Business Meaning:** Mean contract monetary value of won deals over the audited period.

### AVG_SALES_CYCLE
- **Metric Key:** `AVG_SALES_CYCLE`
- **Category:** `sales`
- **Unit:** `days`
- **Formula:** $\text{MEAN}(\text{Opportunity.closedAt} - \text{Opportunity.createdAt})$ for won deals.
- **Target Value:** 21 days
- **Warning Threshold:** 45 days
- **Critical Threshold:** 90 days
- **Direction:** Lower is better.
- **Business Meaning:** Average turnaround days elapsed between opportunity creation and formal contract execution.

---

## 4. Marketing & Outreach KPIs

### DELIVERY_RATE
- **Metric Key:** `DELIVERY_RATE`
- **Category:** `marketing`
- **Unit:** `percentage`
- **Formula:** $\frac{\text{DeliveredMessagesCount}}{\text{SentMessagesCount}} \times 100$
- **Target Value:** 98.0%
- **Warning Threshold:** 90.0%
- **Critical Threshold:** 80.0%
- **Direction:** Higher is better.
- **Business Meaning:** Percentage of dispatched outbound touches confirmed received by prospect mailservers and messaging endpoints.

### REPLY_RATE
- **Metric Key:** `REPLY_RATE`
- **Category:** `marketing`
- **Unit:** `percentage`
- **Formula:** $\frac{\text{RepliedMessagesCount}}{\text{DeliveredMessagesCount}} \times 100$
- **Target Value:** 10.0%
- **Warning Threshold:** 5.0%
- **Critical Threshold:** 2.0%
- **Direction:** Higher is better.
- **Business Meaning:** Proportion of delivered outreach touches resulting in active prospect engagement.

---

## 5. Customer Success & Retention KPIs

### AVG_HEALTH_SCORE
- **Metric Key:** `AVG_HEALTH_SCORE`
- **Category:** `cs`
- **Unit:** `score` (0–100)
- **Formula:** $\text{MEAN}(\text{CustomerAccount.healthScore})$ across active accounts.
- **Target Value:** 80
- **Warning Threshold:** 70
- **Critical Threshold:** 50
- **Direction:** Higher is better.
- **Business Meaning:** Aggregate composite health index reflecting adoption, product usage, SLA compliance, and survey feedback.

### AT_RISK_ACCOUNTS_COUNT
- **Metric Key:** `AT_RISK_ACCOUNTS_COUNT`
- **Category:** `cs`
- **Unit:** `count`
- **Formula:** $\text{COUNT}(\text{CustomerAccount})$ where healthClassification $\in$ [`at_risk`, `critical`].
- **Warning Threshold:** 5
- **Critical Threshold:** 15
- **Direction:** Lower is better.
- **Business Meaning:** Number of accounts requiring urgent proactive intervention to prevent churn.

### SLA_COMPLIANCE_RATE
- **Metric Key:** `SLA_COMPLIANCE_RATE`
- **Category:** `cs`
- **Unit:** `percentage`
- **Formula:** $\frac{\text{TicketsResolvedWithinSla}}{\text{TotalResolvedTickets}} \times 100$
- **Target Value:** 95.0%
- **Warning Threshold:** 90.0%
- **Critical Threshold:** 80.0%
- **Direction:** Higher is better.
- **Business Meaning:** Percentage of support tickets resolved within agreed resolution response windows.

---

## 6. AI Agent & Operational Infrastructure KPIs

### AI_EXECUTION_SUCCESS_RATE
- **Metric Key:** `AI_EXECUTION_SUCCESS_RATE`
- **Category:** `ai`
- **Unit:** `percentage`
- **Formula:** $\frac{\text{SuccessfulAgentRuns}}{\text{TotalAgentRuns}} \times 100$
- **Target Value:** 98.0%
- **Warning Threshold:** 95.0%
- **Critical Threshold:** 90.0%
- **Direction:** Higher is better.
- **Business Meaning:** Reliability of autonomous AI agent runs without unhandled exceptions or DAG failures.

### AI_TOTAL_TOKENS
- **Metric Key:** `AI_TOTAL_TOKENS`
- **Category:** `ai`
- **Unit:** `tokens`
- **Formula:** $\sum(\text{promptTokens} + \text{completionTokens})$ across all models.
- **Direction:** Operational telemetry.
- **Business Meaning:** Cumulative LLM inference tokens consumed by the organisation.

### AI_ESTIMATED_COST
- **Metric Key:** `AI_ESTIMATED_COST`
- **Category:** `ai`
- **Unit:** `usd`
- **Formula:** $\sum(\text{ModelPricingRate} \times \text{Tokens})$
- **Direction:** Operational cost control.
- **Business Meaning:** Audited model expenditure in USD based on model pricing schedules.
