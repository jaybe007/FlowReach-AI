# PHASE 10: USAGE METERING, AUDITED CONSUMPTION LEDGER AND OVERAGE BILLING

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  

---

## 1. Metered Resource Dimensions

FlowReach AI continuously meters resource consumption across 10 operational dimensions:

1. `discovery_searches`: External business search and multi-source enrichment queries.
2. `leads_generated`: Leads created and qualified into the pipeline.
3. `ai_tokens`: Input and output tokens consumed via OpenAI GPT-4o / fine-tuned models.
4. `ai_agent_executions`: Autonomous multi-step goal execution agent tasks.
5. `emails_sent`: Outbound sales emails dispatched across drip sequences and single campaigns.
6. `whatsapp_sent`: Outbound WhatsApp Business Cloud API template and session messages.
7. `telegram_messages`: Interactive notifications and bot assistant conversational exchanges.
8. `workflow_runs`: Automation rules triggered and executed.
9. `storage_mb`: Document, quotation, contract, and media attachments stored.
10. `api_calls`: External incoming REST API and webhook invocation traffic.

---

## 2. Idempotent Consumption Ledger (`saas_usage_ledger`)

To prevent duplicate metering during transient network retries or worker job re-executions, every billable transaction supports an optional `idempotencyKey`:

- If an event is recorded with an existing `idempotencyKey`, the existing ledger row is returned without re-incrementing totals.
- Every ledger row captures:
  - `organisationId`
  - `userId` (actor who triggered the consumption)
  - `category` & `metric`
  - `quantity` (Exact Decimal)
  - `unitCostUsd` & `totalCostUsd`
  - `billingPeriod` (`YYYY-MM`)
  - `timestamp`

---

## 3. Threshold Warning Cascade & Overage Calculation

As consumption approaches plan limits, the system triggers alerts at pre-set thresholds:
- **50% of Limit:** Informational notice in billing overview.
- **75% of Limit:** Advisory notification via email and dashboard banner.
- **90% of Limit:** Warning alert with one-click plan upgrade recommendation.
- **100% of Limit:** Over-limit notice. Services continue uninterrupted; additional consumption is metered at wholesale unit rates:
  - Searches: \$0.05 / query
  - Leads: \$0.10 / lead
  - AI Tokens: \$0.004 / 1,000 tokens
  - Agent Executions: \$0.15 / task
  - Emails: \$0.005 / email
  - WhatsApp: \$0.03 / message
  - API: \$0.05 / 1,000 calls
- At cycle end, `SaasSubscriptionProcessor` aggregates all overages into an itemized `usage_overage` invoice line.
