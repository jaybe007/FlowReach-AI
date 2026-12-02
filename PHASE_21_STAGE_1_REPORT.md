# FLOWREACH AI — PHASE 21, STAGE 1 REPORT
## Enterprise Workflow Automation & Orchestration Engine — Architecture Discovery, System Analysis & Technical Blueprint

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 1 — Architecture Discovery, System Analysis & Technical Blueprint  
**Backend:** Existing NestJS + TypeScript  
**Database:** Existing PostgreSQL + Prisma (Models 1–275 verified; Models 276–295 designed)  
**Web Application:** Existing React + TypeScript + Vite  
**Mobile Application:** Existing React Native + Expo + TypeScript  
**Architecture:** Existing Modular Monolith  
**Date:** November 2026  
**Document Status:** COMPLETE — AWAITING EXPLICIT WRITTEN STAGE 2 APPROVAL  

---

## 1. EXISTING ARCHITECTURE INSPECTION RESULTS

A thorough architectural audit of the active FlowReach AI codebase was performed across Phases 1–20:
- **Database Schema (`apps/api/prisma/schema.prisma`):**
  - Exactly 275 models currently exist.
  - Phase 5 introduced basic CRM automation models (Models 56–61: `AutomationWorkflow`, `AutomationWorkflowVersion`, `AutomationExecution`, `AutomationExecutionStep`, `AutomationApproval`, `AutomationTemplate`).
  - Phase 20 introduced marketing campaign and journey models (Models 256–275, concluding at Model 275 `MarketingAiRecommendation`).
  - Highest model index is Model 275. **Phase 21 starts at Model 276.**
- **Existing Automation Services:**
  - `apps/api/src/modules/workflows`: Contains early `WorkflowService`, `WorkflowEngineService`, and `WorkflowTriggerService` tied to simple CRM lead qualification actions and basic sequential execution.
  - `apps/api/src/modules/marketing/services/marketing-journey.service.ts`: Specialised customer-centric lifecycle journey engine managing recipient communication sequences (Email, SMS, WhatsApp drips, delay, attribution).
- **Queue & Event Infrastructure:**
  - `apps/api/src/modules/queues/queue-producer.service.ts`: Reusable BullMQ/Redis producer supporting email, audit, and discovery background jobs.
  - NestJS `EventEmitter2`: Event-driven domain messaging bus used across modules for decouple event publishing.
- **Security & Multi-Tenancy:**
  - `TenantGuard` and `@CurrentTenant()` decorator enforce strict organization scoping from verified JWT claims.
  - AES-256-GCM encryption is established in communication accounts and integrations (`credentialsEncrypted`, `credentialsIv`).
- **Web & Mobile Frontends:**
  - Web: React + Vite + Tailwind CSS with legacy sequential builder (`VisualWorkflowBuilderPage.tsx`).
  - Mobile: React Native + Expo with `ApprovalCenterScreen.tsx` and secure encrypted token storage.

---

## 2. REUSABLE EXISTING COMPONENTS

To avoid duplication and preserve system stability, Phase 21 reuses:
1. **BullMQ / Redis Infrastructure:** Reuses existing Redis connection pool and job scheduling engine without spinning up redundant queue clusters.
2. **Domain Event Bus (`EventEmitter2`):** Captures existing domain events (`crm.deal.won`, `support.ticket.p1`, `billing.invoice.paid`) as native workflow triggers.
3. **Tenant Context & Guard Hierarchy:** Reuses `TenantGuard`, `JwtAuthGuard`, and RBAC interceptors for zero-trust organization isolation.
4. **Credential Encryption Utilities:** Reuses proven AES-256-GCM cipher helpers for third-party connector credential storage.
5. **Existing Domain Services as Action Adapters:** Bridges directly to `LeadsService`, `SalesService`, `BillingService`, `CustomerSuccessService`, `SupportService`, and `MarketingJourneyService`.
6. **Mobile Hardware Keystore:** Reuses mobile `storage.service.ts` for biometric token signing and cryptographic approval hashes.

---

## 3. IDENTIFIED ARCHITECTURAL GAPS

The inspection revealed the following gaps in the existing automation capabilities:
1. **Lack of Generalized DAG Traversal:** Phase 5 workflows only support linear sequences or basic condition gates. There is no support for parallel forks, join synchronization barriers, multi-way switches, or sub-workflows.
2. **Missing Distributed Saga Rollback:** No compensation mechanism exists to reverse side-effects when multi-step cross-department transactions fail midway.
3. **Absence of True Drag-and-Drop Canvas:** The current web builder is a flat form-based step list rather than an interactive node-and-edge visual studio.
4. **Siloed Marketing Journeys:** Phase 20 marketing journeys operate independently without cross-department orchestration hooks.
5. **Lack of AST Sandboxed Rules:** Condition evaluations rely on rudimentary equality checks rather than complex AST boolean/arithmetic expressions.
6. **No AI Workflow Synthesis:** Users must assemble workflows by hand without generative AI synthesis or automated bottleneck detection.

---

## 4. PRODUCT REQUIREMENTS SUMMARY

Phase 21 establishes an **Enterprise Workflow Automation & Orchestration Engine** supporting 12 core enterprise domains:
1. Sales & CRM
2. Marketing (orchestrating Phase 20 journeys)
3. Customer Support (escalating Phase 19 tickets)
4. Finance & Accounting (invoicing, payments, debt collection)
5. Human Resources (onboarding, provisioning, offboarding)
6. Procurement (requisitions, PO approvals, vendor audits)
7. Operations & Delivery (order fulfillment, field dispatch)
8. Customer Onboarding (milestones, tenant provisioning)
9. Revenue Management (contract renewals, churn intervention)
10. Enterprise Administration (user roles, audit alerts, security lockouts)
11. Project Management (task assignment, blocker alerts)
12. External Integrations (webhooks, ERP/SAP sync, Zapier/Make)

---

## 5. PROPOSED SYSTEM ARCHITECTURE

The system is organized into six (6) internal micro-subsystems inside `apps/api/src/modules/workflows/`:
1. **Trigger Engine (`WorkflowTriggerService`):** Event listeners, cron schedulers, and HMAC-verified webhook listeners.
2. **Graph Compiler & Validator (`WorkflowGraphService`):** Kahn's topological sort, cycle detection, orphan node detection, and port type validation.
3. **AST Rules Evaluator (`WorkflowRulesService`):** Sandboxed, non-`eval` expression engine evaluating arithmetic, comparison, and nested boolean expressions.
4. **Execution Coordinator (`WorkflowExecutionCoordinator`):** BullMQ step runner, parallel fork/join barriers, and state checkpointing.
5. **Governance Broker (`WorkflowApprovalBroker`):** Four-eyes self-approval blocking, dual-signatures, and mobile biometric signoffs.
6. **AI Synthesizer (`WorkflowAiService`):** GPT-4o NL-to-DAG compiler, bottleneck detection, and predictive SLA forecasting.

---

## 6. WORKFLOW EXECUTION DESIGN

- **DAG Engine:** Asynchronous graph traversal with 14 specialized node archetypes (Trigger, Action, Condition, Switch, Fork, Join, Delay, Approval, Loop, Transform, AI, Webhook, Sub-Workflow, End).
- **Parallel Join Barrier:** Redis atomic counter (`wf:join:<execId>:<nodeKey>`) supporting `ALL`, `ANY`, or `N_OF_M` completion semantics.
- **Saga Compensation Coordinator:** Registers forward compensation handlers in `EnterpriseWorkflowCompensationAction` and executes LIFO rollbacks if a terminal step faults.
- **State Checkpointing:** Checkpoints execution context, node payloads, and variable memory in PostgreSQL at every step transition.
- **Idempotency Safeguard:** Cryptographic job ID deduplication prevents double-execution on network retries.

---

## 7. AI ARCHITECTURE

- **Generative NL-to-DAG Synthesis:** Converts natural language prompts into fully structured, validated JSON DAG workflows via OpenAI GPT-4o.
- **AI Safety & Governance:** AI-generated workflows are saved strictly in `draft` state (`isPublished = false`); high-risk destructive actions mandate human approval node insertion.
- **Predictive Bottleneck Analysis:** Continuously evaluates node duration variance across historical runs to highlight latency bottlenecks.
- **Predictive SLA Risk Scoring:** Regression models estimate active run completion times and trigger proactive warnings before SLA breaches occur.
- **Tenant Quotas:** Governed by `EnterpriseWorkflowQuota` to restrict monthly token consumption.

---

## 8. DATABASE DESIGN (MODELS 276–295)

Phase 21 introduces twenty (20) new relational models:
- **Model 276: `EnterpriseWorkflow`** — Central process definition with status, department, and SLA binding.
- **Model 277: `EnterpriseWorkflowVersion`** — Immutable published versions with SHA256 definition hash.
- **Model 278: `EnterpriseWorkflowNode`** — Canvas DAG nodes with positions, schemas, and retry policies.
- **Model 279: `EnterpriseWorkflowEdge`** — Directed connections with condition expressions and port bindings.
- **Model 280: `EnterpriseWorkflowTrigger`** — Inbound domain event and HMAC webhook listeners.
- **Model 281: `EnterpriseWorkflowSchedule`** — Recurring cron and calendar execution timers.
- **Model 282: `EnterpriseWorkflowVariable`** — Scoped, typed execution state variables with optional encryption.
- **Model 283: `EnterpriseWorkflowExecution`** — Stateful process run instances with context checkpoints.
- **Model 284: `EnterpriseWorkflowStepExecution`** — Granular node execution runs with timing and payload snapshots.
- **Model 285: `EnterpriseWorkflowExecutionLog`** — Node-level debug telemetry and error traces.
- **Model 286: `EnterpriseWorkflowApprovalRequest`** — Four-eyes and multi-level human approval gateways.
- **Model 287: `EnterpriseWorkflowApprovalDecision`** — Cryptographically signed approver decisions.
- **Model 288: `EnterpriseWorkflowTemplate`** — Pre-built multi-department process blueprints.
- **Model 289: `EnterpriseWorkflowConnector`** — Third-party integration configurations and AES-256 encrypted credentials.
- **Model 290: `EnterpriseWorkflowSlaPolicy`** — Execution timing policies, warning thresholds, and escalation rules.
- **Model 291: `EnterpriseWorkflowSlaViolation`** — Audit ledger of SLA breaches and corrective actions.
- **Model 292: `EnterpriseWorkflowAiInsight`** — Actionable AI recommendations for process optimization.
- **Model 293: `EnterpriseWorkflowCompensationAction`** — Distributed Saga rollback handlers.
- **Model 294: `EnterpriseWorkflowQuota`** — Tenant-level execution limits, concurrency caps, and AI meters.
- **Model 295: `EnterpriseWorkflowAuditLog`** — Append-only immutable governance ledger.

---

## 9. API DESIGN

Exposes clean RESTful controllers under `/api/v1/workflows/`:
1. `EnterpriseWorkflowController` (`/api/v1/workflows`): Process CRUD, metadata, archiving.
2. `EnterpriseWorkflowVersionController` (`/api/v1/workflows/:id/versions`): Publishing, diffs, snapshots.
3. `EnterpriseWorkflowExecutionController` (`/api/v1/workflows/executions`): Execution runs, step replays, cancellations.
4. `EnterpriseWorkflowApprovalController` (`/api/v1/workflows/approvals`): Pending inboxes, cryptographic decisions.
5. `EnterpriseWorkflowTriggerController` (`/api/v1/workflows/triggers`): Public webhooks with HMAC headers.
6. `EnterpriseWorkflowAiController` (`/api/v1/workflows/ai`): NL synthesis, optimization insights.
7. `EnterpriseWorkflowConnectorController` (`/api/v1/workflows/connectors`): Third-party integration credentials.

---

## 10. SECURITY ARCHITECTURE

- **Zero-Trust Multi-Tenancy:** 100% of queries, jobs, and endpoints enforce `{ id, organisationId }`.
- **Four-Eyes Policy:** Automated check blocks self-approval by workflow creators or trigger initiators.
- **AST Sandboxing:** Strict rejection of `eval()`, `__proto__`, and globals; 5ms execution timeout ceiling.
- **Webhook Protection:** HMAC-SHA256 signature verification with 300-second timestamp replay windows.
- **Credential Encryption:** AES-256-GCM cipher with unique initialization vectors stored in database.
- **Append-Only Auditing:** Immutable audit logs record all workflow lifecycle changes.

---

## 11. WEB AND MOBILE DESIGN

- **Web Studio (React + Vite):**
  - Infinite zoomable canvas with bezier curve connections and interactive mini-map.
  - Node component cards with status glow indicators and configurable ports.
  - Contextual configuration drawer with variable autocomplete (`{{...}}`).
  - Real-time execution replay monitor with live step logs and one-click replay.
- **Mobile Experience (React Native + Expo):**
  - `WorkflowApprovalDetailScreen.tsx`: Biometric FaceID/Fingerprint approval with four-eyes badges.
  - `WorkflowMonitoringScreen.tsx`: Executive scorecard tracking success rates, active runs, and SLA compliance.
  - `WorkflowAlertsScreen.tsx`: Push-notification landing screen for dead-letter errors and SLA escalations.

---

## 12. COMMERCIAL & USAGE ARCHITECTURE

The engine incorporates usage governance ready for future commercial billing tiers:
- **`EnterpriseWorkflowQuota`:** Enforces monthly execution limits (e.g. 10,000 runs/mo on Pro, 100,000 on Enterprise).
- **Concurrency Throttling:** Caps simultaneous runs per organization (default: 25 concurrent runs).
- **AI Token Metering:** Dedicated monthly budget tracking for generative synthesis and AI agent nodes.
- **Zero Billing Code in Stage 1:** Data structures are fully modeled without premature billing enforcement.

---

## 13. IMPLEMENTATION STAGES (ROADMAP)

Phase 21 is broken into 14 logical, non-destructive stages:
- **Stage 1:** Architecture Discovery, System Analysis & Technical Blueprint (COMPLETED).
- **Stage 2:** Database Schema & Shared Types (Models 276–295).
- **Stage 3:** Workflow Definition, Versioning & Visual Builder Backend.
- **Stage 4:** Trigger & Event Engine Subsystem.
- **Stage 5:** Action Execution Framework & Domain Adapters.
- **Stage 6:** Conditional Decision Engine & AST Evaluator.
- **Stage 7:** Distributed Execution Orchestration & Saga Rollback.
- **Stage 8:** Human Approvals, Four-Eyes Governance & SLA Policies.
- **Stage 9:** AI Workflow Intelligence & NL-to-DAG Synthesizer.
- **Stage 10:** Cross-Module Integrations (Phases 1–20 Connectors).
- **Stage 11:** Enterprise Web Studio Frontend (React + Vite).
- **Stage 12:** Enterprise Mobile Application (React Native + Expo).
- **Stage 13:** Security Hardening, Multi-Tenant Penetration & Audits.
- **Stage 14:** Performance Benchmarking, Scalability & Release Certification.

---

## 14. DEPENDENCIES

- **Internal Dependencies:**
  - Phases 1–20 entities: `Organisation`, `User`, `Lead`, `CustomerAccount`, `SalesOpportunity`, `SupportTicket`, `MarketingJourney`.
  - BullMQ & Redis cluster.
  - Prisma Client & PostgreSQL 15+.
- **External Dependencies:**
  - OpenAI GPT-4o API for generative workflow synthesis.
  - Apple APNs & Google FCM for mobile approval push notifications.

---

## 15. RISKS AND MITIGATION STRATEGIES

| Risk Category | Technical Risk | Applied Architectural Mitigation |
|---|---|---|
| **Graph Correctness** | Infinite loops / Dead-ends | Kahn's algorithm at publish time + 500 max iteration ceiling at runtime. |
| **Security** | Cross-tenant data leakage | Strict `TenantGuard`, composite `{ id, organisationId }` query filters on all models. |
| **Integrity** | Partial transaction failure | Distributed Saga pattern with automated LIFO compensation rollbacks. |
| **Performance** | Queue congestion from bulk runs | Priority queue partitioning (`high-priority`, `steps`, `external-io`). |
| **Execution Safety**| Code injection via condition rules| AST-based sandboxed expression parser prohibiting `eval()`. |

---

## 16. INDEX OF CREATED TECHNICAL BLUEPRINTS

All required technical blueprint documents have been authored and placed both in `docs/` and the repository root:
1. `PHASE_21_PRODUCT_REQUIREMENTS.md` — Product requirements, cross-department scope, functional and non-functional requirements.
2. `PHASE_21_SYSTEM_ARCHITECTURE.md` — Component topology, subsystem interaction, queue architecture, and Phase 20 coexistence.
3. `PHASE_21_DATABASE_ARCHITECTURE.md` — Models 276–295 schema declarations, relational mapping, and indexing.
4. `PHASE_21_WORKFLOW_EXECUTION_DESIGN.md` — DAG state machine, parallel fork/join barriers, loops, and Saga rollbacks.
5. `PHASE_21_AI_ARCHITECTURE.md` — NL-to-DAG prompt pipelines, structured JSON schemas, bottleneck analysis, and SLA risk forecasting.
6. `PHASE_21_SECURITY_ARCHITECTURE.md` — Zero-trust multi-tenancy, four-eyes policy, AST sandboxing, and AES-256 secret storage.
7. `PHASE_21_API_DESIGN.md` — 7 NestJS REST controllers, request/response DTOs, and HTTP response schemas.
8. `PHASE_21_UI_UX_SPECIFICATION.md` — Visual DAG studio, 14 node archetypes, execution inspector, and React Native mobile screens.
9. `PHASE_21_IMPLEMENTATION_ROADMAP.md` — 14-stage implementation plan, milestone deliverables, and dependency order.
10. `PHASE_21_TESTING_STRATEGY.md` — Unit, multi-tenant security penetration, chaos failure, and performance benchmarks.
11. `PHASE_21_STAGE_1_REPORT.md` — This master architecture inspection and blueprint signoff document.

---

## 17. STRICT STOP CONDITION NOTICE

> [!IMPORTANT]
> **Stage 1 of Phase 21 is completely finished.**  
> In accordance with the strict development directives of Cloud Current International Limited:
> - Zero application code has been implemented in Stage 1.
> - All architectural discovery, repository inspection, and technical blueprinting requirements have been fully fulfilled.
> - Antigravity is now halted and awaiting explicit written approval from Cloud Current International Limited before proceeding to Stage 2 (Database Architecture and Shared Types).
