# FLOWREACH AI — PHASE 21 PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Enterprise Workflow Automation & Orchestration Engine

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 1 — Architecture Discovery, System Analysis & Technical Blueprint  
**Target Market:** Global Enterprise SaaS  
**Document Status:** DRAFT FOR APPROVAL  

---

## 1. PRODUCT VISION & OBJECTIVES

### 1.1 Strategic Vision
FlowReach AI Phase 21 introduces an enterprise-grade, multi-tenant **Workflow Automation & Orchestration Engine**. Rather than operating as an isolated automation silo or repeating the marketing-specific scope of Phase 20, Phase 21 establishes a ubiquitous, cross-departmental orchestration backbone connecting all twelve (12) business domains of the enterprise:

```mermaid
flowchart TD
    subgraph Enterprise Orchestration Engine [Phase 21: Enterprise Workflow Engine]
        DAG[Visual DAG Canvas & Execution Graph]
        Rules[Dynamic Business Rules & Logic Engine]
        Gov[Human Governance & Multi-Tier Approvals]
        AI[AI Workflow Intelligence & Synthesis]
    end

    DAG --> C1[1. Sales & CRM]
    DAG --> C2[2. Marketing]
    DAG --> C3[3. Customer Support]
    DAG --> C4[4. Finance & Accounting]
    DAG --> C5[5. Human Resources]
    DAG --> C6[6. Procurement]
    DAG --> C7[7. Operations & Delivery]
    DAG --> C8[8. Customer Onboarding]
    DAG --> C9[9. Revenue & Renewals]
    DAG --> C10[10. Administration & Security]
    DAG --> C11[11. Project Management]
    DAG --> C12[12. External Integrations & ERP]
```

### 1.2 Core Objectives
1. **Unified Enterprise Orchestrator:** Deliver a single, fault-tolerant orchestration platform capable of running end-to-end business workflows crossing department boundaries (e.g. Sales Opportunity Won $\rightarrow$ Finance Invoice Generated $\rightarrow$ Operations Project Created $\rightarrow$ HR Staff Assigned $\rightarrow$ Customer Onboarding Journey Triggered).
2. **Visual Workflow Studio:** Provide a modern drag-and-drop node canvas supporting trigger, action, branch, condition, loop, parallel-fork, join-merge, human approval, and AI intelligence nodes.
3. **Enterprise Reliability & Saga Recovery:** Ensure execution guarantees through BullMQ checkpointing, idempotency tokens, compensation rollback actions, and dead-letter queues.
4. **Zero-Trust Multi-Tenant Governance:** Enforce strict organization-level isolation, granular RBAC, four-eyes authorization policies, and immutable audit trails.
5. **Generative AI Process Synthesis:** Enable natural language workflow drafting, automatic bottleneck detection, and predictive SLA violation mitigation.

---

## 2. CROSS-DEPARTMENTAL BUSINESS DOMAIN SCOPE

The workflow engine natively exposes event triggers and action adapters across twelve distinct enterprise business functions:

| # | Business Domain | Key Event Triggers | Supported Actions |
|---|---|---|---|
| **1** | **Sales & CRM** | Deal stage changed, high-value lead scored, quota milestone met | Create opportunity, assign lead, update pipeline stage, schedule call |
| **2** | **Marketing** | Campaign completed, audience threshold crossed, score spiked | Enroll in Phase 20 journey, trigger broadcast, tag contact, pause ad spend |
| **3** | **Customer Support** | P1 ticket submitted, SLA warning threshold, negative CSAT | Escalate ticket, page tier-3 engineer, trigger VIP loyalty gesture |
| **4** | **Finance & Accounting** | Invoice overdue, payment received, expense threshold breached | Generate invoice, apply late fee, freeze account, log journal entry |
| **5** | **Human Resources** | New employee hired, leave approved, performance review due | Provision system access, assign training module, trigger desk setup |
| **6** | **Procurement** | Purchase requisition logged, vendor SLA breached, inventory low | Submit PO for dual-signature, issue RFQ, suspend vendor catalog |
| **7** | **Operations** | Service provisioned, facility alert, delivery status updated | Dispatch field technician, update asset status, trigger quality check |
| **8** | **Customer Onboarding** | Contract signed, milestone completed, kickoff delayed | Provision tenant workspace, generate setup checklist, send welcome deck |
| **9** | **Revenue Management** | Churn risk detected, contract 90d to renewal, upsell trigger | Alert account director, generate renewal quotation, schedule business review |
| **10** | **Enterprise Administration**| New tenant provisioned, anomalous login detected, role changed | Lock account, rotate API keys, generate compliance audit export |
| **11** | **Project Management** | Milestone reached, sprint overdue, blocker flagged | Create backlog tasks, notify project manager, reallocate resources |
| **12** | **External Integrations** | Inbound webhook received, ERP sync failure, partner API ping | Call external REST endpoint, transform payload, push to Zapier/Make |

---

## 3. USER PERSONAS & KEY USER JOURNEYS

### 3.1 Primary Personas
1. **Enterprise Process Architect:** Designs complex multi-departmental DAG workflows with parallel branches, compensation logic, and SLA policies.
2. **Department Operations Lead (Sales/Support/Finance Ops):** Builds and customizes departmental templates with business rules and approval gates.
3. **Executive Approver (Director / CFO / CISO):** Reviews and authorizes high-risk or high-spend steps via web and mobile approval centers.
4. **System Administrator & Security Officer:** Configures tenant quotas, monitors queue health, audits sensitive actions, and manages connector credentials.
5. **Business End-User / Knowledge Worker:** Interacts with automated task assignments, fills in approval forms, and views execution status.

### 3.2 Key User Journeys
- **Journey A: Natural Language Workflow Generation:** A Process Architect types: *"When an enterprise deal over $50k is closed in CRM, generate an invoice in Finance, request CFO approval if discount exceeds 15%, notify the Customer Success team, and kick off onboarding."* The AI Workflow Assistant synthesizes a validated 8-node DAG workflow draft.
- **Journey B: Four-Eyes Approval with Mobile Escalation:** A workflow executes until reaching a high-value payment release node ($25,000). The node pauses execution, issues cryptographic approval tickets, and pings the Finance Director on mobile. The Director approves via FaceID biometric verification; execution immediately resumes.
- **Journey C: Automated Compensation on Failure (Saga Pattern):** A multi-step procurement workflow creates an external vendor record and charges an internal credit line, but fails at the ERP posting step. The engine catches the error, triggers the registered compensation rollback steps, revokes the external credit line, and flags an alert in the admin dashboard.

---

## 4. FUNCTIONAL REQUIREMENTS

### 4.1 Visual Workflow Designer
- **FR-01 (Canvas):** Infinite, pan-and-zoom visual canvas supporting drag-and-drop node placement and interactive bezier edge connections.
- **FR-02 (Node Types):** Must support at least 14 specialized node archetypes:
  1. *Trigger Node:* Starting event gate (event, webhook, schedule, manual).
  2. *Action Node:* Synchronous or asynchronous backend adapter invocation.
  3. *Condition Node:* Binary branching (Pass/Fail) based on rule evaluation.
  4. *Multi-Switch Node:* N-way branching based on discrete value matching.
  5. *Parallel Fork Node:* Concurrent execution of independent downstream branches.
  6. *Join/Merge Node:* Synchronization barrier waiting for all or any parallel branches.
  7. *Delay/Timer Node:* Absolute date/time or relative duration pause.
  8. *Human Approval Node:* Halts execution pending single or multi-tier sign-off.
  9. *Loop/Iterator Node:* Batch processing over JSON arrays with concurrency caps.
  10. *Data Transform Node:* JSONPath / mapping expression transformer.
  11. *AI Intelligence Node:* LLM processing, sentiment analysis, entity extraction.
  12. *External Webhook/HTTP Node:* Outbound REST calls with retry policies.
  13. *Sub-Workflow Node:* Invocation of child workflow with input/output binding.
  14. *Terminal/End Node:* Marks branch completion with optional return payload.
- **FR-03 (Validation):** Real-time client-side and server-side cycle detection, orphan node identification, and schema validation.
- **FR-04 (Versioning):** Workflows operate on an immutable versioning model (`v1`, `v2`, etc.). Editing creates an uncommitted working draft without affecting running instances.

### 4.2 Trigger Engine
- **FR-05 (Event Triggering):** Listen to internal NestJS domain events emitted by Phases 1–20 (e.g. `lead.created`, `deal.won`, `ticket.escalated`).
- **FR-06 (Scheduled Triggering):** High-precision Cron and calendar scheduler backed by BullMQ repeat jobs.
- **FR-07 (Webhook Ingestion):** Dedicated tenant-isolated webhook endpoints (`/api/v1/workflows/triggers/webhook/:token`) with HMAC-SHA256 signature verification.
- **FR-08 (Debounce & De-duplication):** Windowed event de-duplication preventing storm triggers (e.g. burst of 100 updates within 5 seconds).

### 4.3 Action Execution Framework
- **FR-09 (Domain Adapters):** Clean decoupled action adapters across all 12 domains respecting existing service boundaries.
- **FR-10 (Permission Gating):** Actions execute within the security context of the tenant and cannot bypass underlying RBAC rules.
- **FR-11 (Parameter Binding):** Node inputs dynamically interpolate workflow execution context variables (`{{trigger.dealValue}}`, `{{steps.fetchCustomer.email}}`).

### 4.4 Condition & Business Rules Engine
- **FR-12 (Expression Evaluator):** Safe AST-based expression evaluator supporting arithmetic, comparison, logical, string, array, and date functions without `eval()` vulnerability.
- **FR-13 (Nested Conditions):** Complex grouping with multi-level AND/OR logic.

### 4.5 Human Governance & Approvals
- **FR-14 (Four-Eyes Enforcement):** Restricts workflow initiator from approving self-created requests.
- **FR-15 (Hierarchical Tiers):** Multi-level approval chains requiring sequential or parallel sign-offs (e.g. Manager $\rightarrow$ Director $\rightarrow$ VP).
- **FR-16 (SLA Timers & Escalation):** Automated reminder pings, delegation, and escalation when approval requests linger beyond configured deadlines.

### 4.6 Execution Engine & Reliability
- **FR-17 (Asynchronous Queueing):** Backed by existing enterprise Redis/BullMQ infrastructure.
- **FR-18 (State Checkpointing):** Execution state, variable memory, and node outputs serialized to PostgreSQL at each transition point.
- **FR-19 (Saga Rollback):** Explicit compensation actions registered per node to unwind side-effects if downstream errors occur.
- **FR-20 (Dead-Letter Handling):** Failed runs automatically transition to `FAILED` with retry actions and manual replay capability.

### 4.7 AI Workflow Intelligence
- **FR-21 (Natural Language Synthesis):** Translates plain English business descriptions into structured, valid DAG JSON.
- **FR-22 (Optimization & Self-Healing):** Analyzes historical execution telemetry to suggest bottleneck removals, parallelization, and timeout adjustments.
- **FR-23 (Predictive SLA Alerts):** Machine learning estimation of execution duration alerting admins before an SLA deadline is breached.

---

## 5. NON-FUNCTIONAL REQUIREMENTS

- **NFR-01 (Throughput):** Sustained execution capacity of at least 5,000 step transitions per minute per worker node.
- **NFR-02 (Latency):** Step transition dispatch overhead under 25ms (excluding external API network wait).
- **NFR-03 (Tenant Isolation):** Zero-trust multi-tenancy; 100% of queries and queue payloads scoped by `organisationId`.
- **NFR-04 (High Availability):** Zero-downtime deployments with seamless worker draining and execution resumption.
- **NFR-05 (Auditability):** Append-only audit logs capturing 100% of workflow edits, approvals, cancellations, and state changes.

---

## 6. ACCEPTANCE CRITERIA FOR STAGE 1

1. Comprehensive repository inspection conducted and documented.
2. Clear coexistence boundary established between Phase 21 Enterprise Workflows and Phase 20 Marketing Journeys.
3. Complete technical blueprints produced covering system architecture, database schema, execution design, AI intelligence, security, APIs, UI/UX, roadmap, and test strategy.
4. Zero code implementation in Stage 1.
5. Strict stop condition observed awaiting written approval from Cloud Current International Limited.
