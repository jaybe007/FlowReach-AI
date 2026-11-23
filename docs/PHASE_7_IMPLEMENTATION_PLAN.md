# FLOWREACH AI – PHASE 7: INTELLIGENT SALES PIPELINE, OPPORTUNITY MANAGEMENT, PROPOSALS, QUOTATIONS AND DEAL CLOSING
## ARCHITECTURAL IMPLEMENTATION PLAN

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 7 – Intelligent Sales Pipeline & Deal Closing  
**Architecture:** Modular Monolith with Asynchronous Workers  
**Backend:** NestJS + TypeScript + Prisma ORM  
**Frontend:** React + TypeScript + Vite  
**Database:** PostgreSQL (with decimal financial precision)  
**Queue & Workers:** Redis + BullMQ  
**AI Engine:** OpenAI API with configurable models & fallback synthesis  
**Date:** November 2026  

---

## 1. EXECUTIVE SUMMARY & OBJECTIVE

Phase 7 builds a comprehensive, commercially viable sales management, opportunity execution, proposal automation, and deal-closing platform for FlowReach AI. It bridges discovered and engaged leads (Phases 2, 3, 6) into closed-won customers and initiates post-sale customer onboarding handovers.

### Core Architecture Principles:
1. **Precise Decimal Arithmetic:** Never use IEEE 754 floating-point arithmetic for authoritative financial calculations. All monetary calculations (unit prices, subtotals, discounts, tax amounts, grand totals) will use Decimal (`Prisma.Decimal` and strict precision).
2. **Multi-Opportunity Support:** Multiple sales opportunities can exist for a single customer/lead without data duplication or collisions.
3. **Financial Governance & Human Approval:** If any salesperson exceeds maximum discount thresholds or alters approved pricing, an `AutomationApproval` request (Category C: High Impact) is automatically created and must be approved before quotation dispatch.
4. **14-Section Proposal Engine:** Structured, professional proposals that remain fully editable by sales reps and support PDF export and revisions.
5. **Multi-Currency Real Telemetry:** Multi-currency support (USD, NGN, GBP, EUR, KES, etc.) without combining currencies into arbitrary sums without explicit rates.
6. **Deal Closing & Customer Handover:** Transitioning to `Won` executes an automated verification workflow, locks historical quotations, records closing metrics, and creates an Onboarding Record for delivery teams.

---

## 2. DATABASE ARCHITECTURE (PHASE 7 EXTENSIONS)

We will extend `apps/api/prisma/schema.prisma` with 12 new Phase 7 models (85 total models):

```
+----------------------------------------------------------------------------------------------------+
|                                    PHASE 7 ENTITY RELATIONSHIPS                                    |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|    +-------------------+           +-----------------------+           +-----------------------+   |
|    |   Organisation    |           |       Lead            |           |     SalesPipeline     |   |
|    +---------+---------+           +-----------+-----------+           +-----------+-----------+   |
|              |                                 |                                   |               |
|              +---------------------------------+-----------------------------------+               |
|                                                |                                                   |
|                                     +----------v------------+                                      |
|                                     |    SalesOpportunity   |                                      |
|                                     +----------+------------+                                      |
|                                                |                                                   |
|         +-------------------+------------------+-------------------+--------------------+          |
|         |                   |                  |                   |                    |          |
|  +------v-------+    +------v-------+   +------v-------+    +------v-------+     +------v-------+  |
|  | Opp History  |    | Opp Products |   |  Proposals   |    |  Quotations  |     | Negotiations |  |
|  +--------------+    +--------------+   +------+-------+    +------+-------+     +--------------+  |
|                                                |                   |                               |
|                                         +------v-------+    +------v-------+                       |
|                                         |  Prop Temp   |    | Quote Items  |                       |
|                                         +--------------+    +--------------+                       |
|                                                |                   |                               |
|                                                +---------+---------+                               |
|                                                          |                                         |
|                                                +---------v---------+                               |
|                                                |   SalesContract   |                               |
|                                                +---------+---------+                               |
|                                                          |                                         |
|                                                +---------v---------+                               |
|                                                |  OnboardingRecord |                               |
|                                                +-------------------+                               |
+----------------------------------------------------------------------------------------------------+
```

### Models Defined:
1. `SalesOpportunity`: The central deal record linking organisation, lead, pipeline, stage, salesperson, estimated deal value, win probability, status (`open`, `won`, `lost`, `on_hold`), priority, requirements, budget, competitors.
2. `SalesOpportunityHistory`: Audit trail of all stage transitions, value adjustments, reassignments, reasons, and timestamps.
3. `SalesProductService`: Product & service catalogue (name, SKU/code, unit price, tax rate, billing frequency).
4. `SalesOpportunityProduct`: Products/services mapped to an opportunity with quantities and discounts.
5. `SalesProposal`: 14-section enterprise proposal with versioning and status (`draft`, `pending_approval`, `approved`, `sent`, `accepted`, `rejected`, `expired`).
6. `SalesProposalTemplate`: Reusable proposal structures and section definitions.
7. `SalesQuotation`: Exact decimal-based commercial quotation with subtotals, discounts, taxes, and grand totals.
8. `SalesQuotationItem`: Itemized quotation line items with decimal quantities, unit prices, and line totals.
9. `SalesDiscountRequest`: Pricing governance record when a requested discount exceeds the rep's authorized threshold.
10. `SalesNegotiation`: Timeline of objections, pricing counters, concessions, and AI negotiation talking points.
11. `SalesContract`: Formal agreement lifecycle (`draft`, `pending_approval`, `approved`, `sent`, `signed`, `active`, `expired`, `terminated`).
12. `SalesOnboardingRecord`: Customer handover record triggered upon deal Won with deliverables, milestones, and assigned account manager.
13. `SalesTarget`: Quotas and targets for reps and teams (monthly, quarterly, annual).
14. `SalesForecastSnapshot`: Probability-weighted pipeline snapshots.

---

## 3. CORE BACKEND MODULES (`apps/api/src/modules/sales`)

Directory: `apps/api/src/modules/sales/`
- `dto/sales.dto.ts`: Comprehensive DTOs with validation for pipelines, opportunities, quotations, proposals, discounts, negotiations, and contracts.
- `services/sales-opportunity.service.ts`: Opportunity CRUD, stage transition engine, audit history logging, duplicate opportunity prevention.
- `services/deal-strategy-agent.service.ts`: AI Sales Intelligence Agent (`deal_strategy_agent`) assessing opportunity viability, identifying risks, detecting missing info, and recommending sales strategies.
- `services/sales-assistant.service.ts`: Interactive conversational AI assistant answering deal inquiries, prioritizations, and inactive account warnings.
- `services/sales-proposal.service.ts`: 14-section proposal generation, template rendering, PDF export preparation, versioning, and approval checks.
- `services/sales-quotation.service.ts`: Strict decimal financial engine calculating subtotal, discount, tax, and grand totals; versioning and pricing history.
- `services/sales-governance.service.ts`: Discount thresholds, manager approvals, integration with Phase 5 `ApprovalService`.
- `services/sales-negotiation.service.ts`: Objection logging, concession tracking, and AI negotiation talking point synthesis.
- `services/sales-contract.service.ts`: Agreement drafting, revision tracking, electronic signature status.
- `services/sales-closing.service.ts`: Structured deal closing engine (Won/Lost validation, CRM updates, customer onboarding trigger).
- `services/sales-onboarding.service.ts`: Post-sale handover management, project scope, milestones, and account manager assignment.
- `services/sales-forecasting.service.ts`: Weighted pipeline, expected revenue, monthly/quarterly breakdown.
- `controllers/sales.controller.ts`: Authenticated REST endpoints with RBAC and tenant isolation.
- `sales.module.ts`: NestJS module definition.

---

## 4. ASYNCHRONOUS BULLMQ WORKERS (`apps/worker`)

- `processors/sales-opportunity.processor.ts`: Handles automated stage transition triggers, stalled opportunity detection, and SLA alerts on `sales-opportunity-queue`.
- `processors/sales-proposal.processor.ts`: Handles asynchronous PDF compilation and document rendering on `sales-proposal-queue`.

---

## 5. FRONTEND WEB WORKSPACE (`apps/web`)

1. **Sales Command Centre (`/sales/command`)**: Executive overview of open opportunities, weighted pipeline, closing priorities, and AI recommendations.
2. **Sales Pipeline (`/sales/pipelines`)**: Visual drag-and-drop Kanban board supporting multi-pipeline switching and 13 configurable stages.
3. **Opportunity Management (`/sales/opportunities/:id`)**: Comprehensive 360-degree opportunity view with customer context, products, proposals, quotations, and negotiation notes.
4. **Proposal Studio (`/sales/proposals`)**: 14-section proposal editor, template gallery, AI draft generation, and PDF preview.
5. **Quotation Centre (`/sales/quotations`)**: Pricing calculator with exact decimal subtotal, discount, tax calculation, and discount approval status.
6. **Negotiation Centre (`/sales/negotiations`)**: Customer objection logger, AI counter-arguments, and talking points.
7. **Contract Management (`/sales/contracts`)**: Service agreements, electronic signature statuses, and renewal reminders.
8. **Customer Onboarding (`/sales/onboarding`)**: Closed-won handovers with assigned account managers, milestones, and deliverables.
9. **Sales Analytics & Forecasting (`/sales/analytics`)**: Real revenue scorecards, weighted pipeline, and team performance metrics.

---

## 6. TESTING & VERIFICATION PLAN

1. **Unit Tests**:
   - `sales-quotation.service.spec.ts`: Decimal arithmetic precision, discount threshold calculations, tax computation.
   - `sales-opportunity.service.spec.ts`: Stage transitions, duplicate prevention, audit history logging.
   - `deal-strategy-agent.service.spec.ts`: Opportunity scoring, risk detection, sales strategy synthesis.
   - `sales-closing.service.spec.ts`: Won/Lost validation rules, onboarding handover creation.
2. **Integration & Build Verification**:
   - Full test run across `@flowreach/api` (all existing 28 suites + new sales suites).
   - Full monorepo build across `@flowreach/shared`, `@flowreach/api`, `@flowreach/web`, `@flowreach/worker`.
