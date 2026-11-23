# FLOWREACH AI – SALES & DEAL MANAGEMENT USER GUIDE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Module:** Phase 7 – Intelligent Sales Pipeline, Opportunity Management, Proposals, Quotations and Deal Closing  
**Target Audience:** Sales Representatives, Account Executives, Sales Managers, Revenue Operations, and Commercial Directors

---

## 1. Introduction & Overview

Welcome to the **Sales & Deal Management System** of FlowReach AI. This enterprise platform transforms prospects discovered and engaged in Phases 2–6 into paying customers through an intelligent 13-stage visual pipeline, exact decimal pricing, AI deal strategy intelligence, standardized 14-section proposals, and automated customer onboarding.

---

## 2. Navigating the Sales Workspace

In the FlowReach AI dashboard navigation sidebar, navigate to the **Sales & Deal Operations** section:

| Menu Item | Path | Primary Purpose |
| :--- | :--- | :--- |
| **Sales Command Centre** | `/sales/command` | Executive KPI dashboard, top probability-weighted deals, and conversational AI Sales Advisor. |
| **Visual Deal Pipeline** | `/sales/pipelines` | 13-stage Kanban pipeline board with drag-and-drop movement, quick opportunity creation, and deal closing. |
| **Proposals Studio** | `/sales/proposals` | Library of 14-section enterprise proposals with printable HTML/PDF previews. |
| **Quotations & Pricing** | `/sales/quotations` | Commercial quotation calculator with exact decimal arithmetic and discount governance approvals. |
| **Contracts & E-Sign** | `/sales/contracts` | Commercial service agreements, subscription agreements, and e-signature tracking. |
| **Customer Onboarding** | `/sales/onboarding` | Post-sale customer handover tracking, deliverables, and payment milestones. |
| **Revenue Forecasting** | `/sales/analytics` | Multi-currency partitioned pipeline forecasting, monthly projections, and sales rep rankings. |

---

## 3. The 13-Stage Visual Pipeline

FlowReach AI employs a standard 13-stage deal pipeline designed to track deals from initial discovery to customer onboarding:

1. **New Prospect (5%)**: Newly identified commercial target.
2. **Contacted (10%)**: Initial outreach message dispatched via email, Telegram, or WhatsApp.
3. **Interested (20%)**: Prospect responded positively and expressed preliminary interest.
4. **Qualified Opportunity (30%)**: Budget, authority, need, and timeline (BANT) initial criteria confirmed.
5. **Discovery Meeting (40%)**: Structured discovery call held with customer stakeholders.
6. **Requirements Gathering (50%)**: Technical specifications, operational needs, and integrations logged.
7. **Proposal Preparation (60%)**: 14-section solution proposal and quotation drafted.
8. **Proposal Sent (70%)**: Formal proposal delivered to customer stakeholders.
9. **Negotiation (80%)**: Commercial discussions, objection handling, and pricing alignment in progress.
10. **Awaiting Customer Decision (90%)**: Final agreement and quotation pending customer executive signature.
11. **Won (100%)**: Deal closed successfully. Automatically triggers customer onboarding handover.
12. **Lost (0%)**: Opportunity lost. Requires standardized loss reason and retrospective feedback.
13. **On Hold (0%)**: Deal postponed by customer; scheduled for future re-engagement.

---

## 4. Opportunity Management & Deal Strategy

### 4.1 Creating a Sales Opportunity
1. Open `/sales/pipelines` and click **New Deal**.
2. Select the target **Lead / Company**.
3. Enter the **Opportunity Name** (e.g. *Enterprise Automation Platform Deployment*).
4. Enter the **Estimated Value** and select the **Currency** (USD, EUR, GBP, AUD).
5. Choose the initial stage and click **Create Opportunity**.

### 4.2 AI Deal Strategy Agent (`deal_strategy_agent`)
On any Opportunity Detail page (`/sales/opportunities/:id`):
1. Click **Assess Deal Strategy**.
2. The agent analyzes:
   - Decision-maker presence in contacts.
   - Budget coverage against estimated value.
   - Requirements completeness.
   - Timeline and close date urgency.
   - Direct competitor dynamics.
   - Negotiation objection history.
3. The agent outputs:
   - **Viability Score (0–100)** and **Confidence Score (0–100)**.
   - **Key Strengths**: Validated data points supporting deal probability.
   - **Objection Risks**: Unresolved friction or missing critical data.
   - **Recommended Win Strategies**: Actionable tactical recommendations.

---

## 5. Quotation & Pricing Engine

### 5.1 Exact Decimal Precision
FlowReach AI strictly uses **precise decimal arithmetic** for all pricing calculations. Floating-point binary approximations (e.g. `0.1 + 0.2 = 0.30000000000000004`) are prohibited in the financial engine.

$$\text{Line Total} = (\text{Quantity} \times \text{Unit Price}) \times \left(1 - \frac{\text{Item Discount \%}}{100}\right)$$

$$\text{Grand Total} = (\text{Subtotal} - \text{Total Discounts}) + \text{Taxes}$$

### 5.2 Discount Governance & Approval Thresholds
- **Representative Authority Limit ($\le 15.0\%$)**: Automatically saved as `draft` or `approved`.
- **Manager Approval Threshold ($15.1\% - 30.0\%$)**: Marked as `pending_approval`, generating a `SalesDiscountRequest` for sales manager review.
- **Managing Director Threshold ($> 30.0\%$)**: High-impact Category C approval routed to executive inbox.

### 5.3 Immutability & Revisions
Approved or sent quotations cannot be edited silently. Click **Revise Quotation** to create version 2 (`QT-2026-0001-v2`) while preserving version 1 marked as `revised` in the audit log.

---

## 6. Enterprise 14-Section Proposals

Every generated enterprise proposal includes the full 14 standard sections:
1. Cover Page
2. Executive Summary
3. Customer Requirements
4. Proposed Solution
5. Scope of Work
6. Technical Approach
7. Deliverables & Milestones
8. Implementation Methodology
9. Project Timeline
10. Commercial Investment & Pricing Summary
11. Payment Milestones & Invoicing Terms
12. Support & Service Level Agreement (SLA)
13. Standard Terms & Conditions
14. Authorization & Acceptance Sign-off

Click **Print / PDF Payload** to generate a clean, branded, print-ready document for customer signature.

---

## 7. Deal Closing & Customer Handover

### 7.1 Closing as WON
1. On the deal card or detail page, click **Close Deal** and select **Close as WON**.
2. Enter closing notes confirming customer acceptance.
3. System automatically:
   - Sets opportunity status to `WON` and win probability to `100%`.
   - Elevates Lead status to `customer`.
   - Creates a **Customer Onboarding Record** (`SalesOnboardingRecord`) with deliverables, payment milestones, and target completion date.

### 7.2 Closing as LOST
1. Select **Close as LOST**.
2. Select a required **Loss Reason** (e.g. *Pricing Pushback*, *Competitor Chosen*, *Budget Frozen*, *Feature Gap*).
3. Record competitor name and customer feedback.
4. System sets status to `LOST` and logs transition in the opportunity audit trail.

---

## 8. Multi-Currency Sales Forecasting

FlowReach AI partitions pipeline totals strictly by ISO currency code. Unweighted and probability-weighted pipeline values in different currencies are never summed together without explicit exchange rates. Monthly revenue projections illustrate expected cash flow based on committed target close dates.
