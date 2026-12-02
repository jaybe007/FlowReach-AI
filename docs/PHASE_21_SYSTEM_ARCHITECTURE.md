# FLOWREACH AI — PHASE 21 SYSTEM ARCHITECTURE
## Enterprise Workflow Automation & Orchestration Engine — Component Topology & Subsystem Design

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 1 — Architecture Discovery, System Analysis & Technical Blueprint  
**Status:** DRAFT FOR APPROVAL  

---

## 1. HIGH-LEVEL ARCHITECTURAL TOPOLOGY

The Phase 21 Enterprise Workflow Engine is built as an integrated core subsystem within the existing FlowReach AI modular monolith. It leverages the verified NestJS backend, PostgreSQL database with Prisma ORM, Redis BullMQ queue infrastructure, React web application, and React Native mobile application.

```mermaid
flowchart TD
    subgraph Client Layer
        Web[React Vite Web Studio<br/>Visual DAG Designer]
        Mobile[React Native Mobile App<br/>Approvals & Monitoring]
    end

    subgraph API & Gateway Layer
        Gateway[NestJS API Gateway<br/>TenantGuard & RBAC]
        WebhookGw[Webhook Ingestion Endpoint<br/>HMAC Signature Verifier]
    end

    subgraph Workflow Engine Core Subsystem
        TriggerEngine[1. Trigger & Event Engine]
        GraphCompiler[2. DAG Parser & Validator]
        RulesEngine[3. AST Condition Evaluator]
        ExecutionCoordinator[4. Orchestration Coordinator]
        ApprovalEngine[5. Governance & Approval Broker]
        AiAssistant[6. AI Workflow Synthesizer]
    end

    subgraph Queue & Worker Infrastructure
        BullMQHigh[BullMQ High Priority Queue<br/>Trigger & Urgent Events]
        BullMQStandard[BullMQ Standard Queue<br/>Step Transitions & Batches]
        Workers[Dedicated Worker Daemons<br/>Stateless DAG Runners]
    end

    subgraph Data & Storage Layer
        Postgres[(PostgreSQL 15+<br/>Models 276–295)]
        RedisCache[(Redis 7+<br/>Job Queues & Mutex Locks)]
    end

    subgraph Domain Adapters (Phases 1–20)
        SalesAdapter[CRM & Sales Adapters]
        MktgAdapter[Phase 20 Journey Connector]
        SupportAdapter[Phase 19 Support Connector]
        FinanceAdapter[Billing & Invoice Adapters]
        HRAdapter[HR & Provisioning Adapters]
        ExternalAdapter[External REST & Webhook Adapters]
    end

    Web --> Gateway
    Mobile --> Gateway
    WebhookGw --> TriggerEngine
    Gateway --> TriggerEngine
    Gateway --> GraphCompiler
    Gateway --> ApprovalEngine
    Gateway --> AiAssistant

    TriggerEngine --> BullMQHigh
    ExecutionCoordinator --> BullMQStandard
    BullMQHigh --> Workers
    BullMQStandard --> Workers

    Workers --> RulesEngine
    Workers --> ExecutionCoordinator
    Workers --> ApprovalEngine
    Workers --> Postgres
    Workers --> RedisCache

    Workers --> SalesAdapter
    Workers --> MktgAdapter
    Workers --> SupportAdapter
    Workers --> FinanceAdapter
    Workers --> HRAdapter
    Workers --> ExternalAdapter
```

---

## 2. COEXISTENCE WITH PHASE 20 MARKETING JOURNEY ENGINE

A critical architectural requirement is clarifying the boundary and interoperability between Phase 20 (`MarketingJourney`) and Phase 21 (`EnterpriseWorkflow`):

| Architectural Dimension | Phase 20 Marketing Journey Engine | Phase 21 Enterprise Workflow Engine |
|---|---|---|
| **Primary Domain Scope** | Marketing, Lead Nurturing, Drip Campaigns, Customer Engagement | Cross-Departmental Enterprise Operations (Sales, HR, Finance, Ops, Support) |
| **Execution Entity** | Individual Recipient (Lead, Contact, Customer Account) | Enterprise Business Transaction / Process Instance (e.g. Order, Ticket, Requisition, Contract) |
| **Node Primitives** | Send Email, Send SMS, Send WhatsApp, Delay, Check Condition, Goal Reached | 14 Generalized DAG Nodes (Fork, Join, Loop, Sub-Workflow, Multi-Switch, Approval, Action, AI) |
| **State Machine Focus** | Recipient journey progression & engagement status | Distributed transactional Saga execution with state checkpoints and compensation |
| **Interoperability Mode** | Can be **triggered or orchestrated** by Phase 21 action nodes | Acts as the **master orchestrator** that triggers, monitors, or pauses Phase 20 journeys |

### Architectural Coexistence Pattern:
When an enterprise event occurs (e.g. `contract.signed`), the Phase 21 Enterprise Workflow Engine handles the master cross-department orchestration:
1. Emits invoice in Finance.
2. Creates project and tasks in Operations.
3. Provisions user credentials in Administration.
4. Calls the **Phase 20 Marketing Connector Action Node** to enroll the client's executive sponsor into a Phase 20 VIP Customer Onboarding Journey (`MarketingJourney`).
5. Tracks overall SLA and reports cross-functional completion.

---

## 3. CORE SUBSYSTEM BREAKDOWN

### 3.1 Trigger & Event Ingestion Subsystem (`WorkflowTriggerService`)
- **Event Bus Listener:** Subscribes to internal NestJS `EventEmitter2` events emitted by platform modules.
- **Webhook Gateway:** Public endpoints (`/api/v1/workflows/triggers/webhook/:token`) authenticating incoming payloads with secret tokens and HMAC signatures.
- **Cron Scheduler:** Reuses BullMQ repeatable job schedules with timezone calculations.
- **Deduplication Engine:** Redis atomic keys (`wf:dedup:<orgId>:<eventId>`) enforce idempotency and windowed debouncing.

### 3.2 DAG Parser & Graph Validator (`WorkflowGraphService`)
- **Topological Sorting:** Verifies directed acyclic properties using Kahn's algorithm; immediately flags loops.
- **Dead-End & Island Detection:** Identifies unlinked nodes and missing terminal edges prior to workflow publication.
- **Type Compatibility Checking:** Validates that data emitted by parent node ports matches the expected schema of child input ports.

### 3.3 Dynamic Rules & Condition Engine (`WorkflowRulesService`)
- **AST Expression Parser:** Evaluates conditions in a secured, non-`eval` sandboxed JavaScript AST environment.
- **Variable Resolution:** Dynamically binds contextual variables from:
  - `{{trigger.*}}` — Original event or webhook payload.
  - `{{workflow.*}}` — Workflow metadata (id, version, orgId).
  - `{{steps.<nodeKey>.*}}` — Output payloads of previous execution steps.
  - `{{env.*}}` — Organization-level secured automation constants.

### 3.4 Orchestration & Execution Coordinator (`WorkflowExecutionCoordinator`)
- **Step Dispatcher:** Enqueues individual node execution tasks to BullMQ workers.
- **Parallel Fork & Join Synchronization:**
  - *Parallel Fork:* Emits parallel BullMQ jobs for each branch.
  - *Join Barrier:* Redis counter (`wf:join:<execId>:<joinNodeId>`) tracks arriving branches and only triggers downstream execution when the join condition (`all` or `any`) is satisfied.
- **Saga Compensation Coordinator:** If a node with strict failure policy fails, the coordinator traverses the execution history in reverse, executing defined compensation rollback actions.

### 3.5 Human Governance & Approval Broker (`WorkflowApprovalBroker`)
- **Multi-Level Approval Chains:** Supports sequential or concurrent approval requirements.
- **Four-Eyes Policy:** Enforces cryptographic validation preventing the actor who initiated or edited the workflow from approving execution pauses.
- **Mobile Push & Webhook Alerts:** Dispatches urgent push notifications to approvers' mobile devices.

### 3.6 AI Workflow Synthesizer (`WorkflowAiService`)
- **NL-to-DAG Translation:** Utilizes structured OpenAI JSON outputs to translate plain-text user intent into validated workflow node and edge structures.
- **Predictive Bottleneck Analysis:** Calculates historical mean duration per node and highlights nodes with high variance or frequent timeouts.

---

## 4. QUEUE ARCHITECTURE & CONCURRENCY SCALING

The workflow engine avoids creating duplicate queue infrastructure by extending the verified BullMQ architecture:
- **`workflow-high-priority` Queue:** Handles trigger events, manual executions, and human approval resumes.
- **`workflow-execution-steps` Queue:** Handles standard automated step transitions, data transformations, and condition evaluations.
- **`workflow-external-io` Queue:** Dedicated queue for third-party HTTP webhooks, ERP calls, and heavy AI tasks with isolated rate limiters.

```
[ Inbound Trigger / Event ]
           │
           ▼
   [ BullMQ High-Priority ]
           │
           ▼
 [ Worker: Evaluate Graph ] ──(Fork)──► [ BullMQ Steps Queue ] ──► [ Worker: Execute Node ]
                                                 │
                                                 ▼
                                        [ Step Checkpoint ] ──► [ PostgreSQL ]
```

---

## 5. TECHNICAL SUMMARY & BOUNDARY INTEGRITY

The architecture strictly respects the existing modular monolith boundaries. It defines Models 276–295 in PostgreSQL, utilizes existing Redis/BullMQ queue infrastructure, integrates with existing NestJS authentication and guards, and leverages the React and React Native client layers.
