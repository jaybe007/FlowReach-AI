# FLOWREACH AI – PHASE 5: IMPLEMENTATION PLAN
## WORKFLOW AUTOMATION ENGINE, CUSTOM TRIGGERS & DAG ACTION PIPELINES

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 5 – Workflow Automation & Multi-Channel Orchestration  
**Status:** Architecture Formulated – Awaiting Authorization  
**Document Reference:** `CC-PLAN-P5-001`  
**Date:** November 23, 2026  
**Environment:** Google Antigravity Monorepo  

---

## 1. EXECUTIVE VISION & ARCHITECTURAL MANDATES

Following the completion and verification of the Enterprise Application Foundation (Phase 1), Business Discovery Engine (Phase 2), Enterprise CRM (Phase 3), and Telegram Bot Integration (Phase 4), **Phase 5** will deliver the autonomous nervous system of FlowReach AI: the **Workflow Automation Engine**.

Phase 5 enables corporate users, sales managers, and marketing agencies to design, deploy, and monitor automated, multi-step business logic pipelines (Directed Acyclic Graphs) that execute without manual intervention.

### Core Objectives:
1. **Event-Driven Reactive Architecture:** Trigger workflows from CRM lifecycle events (e.g., `lead.created`, `stage.changed`, `score.exceeded`), Telegram interactions (`message.received`, `button.clicked`), scheduled cron intervals, and inbound webhooks.
2. **Deterministic DAG Execution:** Execute linear and branched action trees with step-level state machines, conditional evaluation gates (AND/OR logic), and time-delay queues.
3. **Multi-Channel Action Catalog:**
   - Telegram message & alert delivery.
   - Lead stage transitions, score recalculations, and owner assignments.
   - Automated sales task creation with calendar deadlines.
   - External Webhook dispatch with HMAC-SHA256 signatures.
   - Future WhatsApp notifications & Airtable two-way syncing.
4. **Resilient Background Processing:** Distributed execution powered by BullMQ in `apps/worker` with isolated step concurrency, automatic retries with exponential backoff, and dead-letter queue (DLQ) containment.
5. **Interactive Visual Workflow Builder:** Drag-and-drop or node-based visual workflow editor in `apps/web` allowing non-technical sales operators to inspect and configure workflows.

---

## 2. HIGH-LEVEL ARCHITECTURE & EXECUTION TOPOLOGY

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                            DOMAIN EVENT EMITTERS                             │
│  - CRM Events: LeadCreated, StageMoved, ScoreCalculated                      │
│  - Telegram Events: MessageReceived, CallbackReceived                        │
│  - Temporal Triggers: ScheduledCron, InactivityTimer (BullMQ Delay)          │
│  - Ingress Triggers: InboundWebhookReceived                                  │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ Emit NestJS Domain Event
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                    WORKFLOW EVENT LISTENER & MATCHER                         │
│  - Evaluates active workflows for tenant organisation                        │
│  - Checks trigger filter conditions (e.g. Lead Score > 80 AND Industry == Tech)│
│  - Idempotency guard: prevents duplicate workflow execution runs             │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ Enqueue Execution Run
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                   BULLMQ QUEUE: 'workflow-execution-queue'                    │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ Job Processing
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                   WORKFLOW DAG RUNNER (APPS/WORKER)                          │
│  1. Run Context Initialization: Allocate WorkflowRun & Context Memory        │
│  2. Step State Machine: PENDING -> RUNNING -> COMPLETED / FAILED / SKIPPED   │
│  3. Condition Evaluator: Resolves dynamic JSON expressions & comparison gates│
│  4. Action Dispatcher: Routes action payloads to specific handlers           │
└──────────────┬───────────────────────┬───────────────────────┬───────────────┘
               │                       │                       │
       Internal Actions        Outbound Messages       External Integrations
               ▼                       ▼                       ▼
┌──────────────────────┐ ┌──────────────────────┐ ┌──────────────────────┐
│ Lead Stage Move      │ │ Telegram Alert       │ │ Webhook HTTP POST    │
│ Task Creation        │ │ Rep Direct Message   │ │ Airtable Row Sync    │
│ Assign Sales Rep     │ │ Email Notification   │ │ Zapier / Make Relay  │
└──────────────┬───────┘ └──────────┬───────────┘ └──────────┬───────────┘
               │                    │                        │
               └────────────────────┼────────────────────────┘
                                    ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                      WORKFLOW RUN AUDIT & STEP LOGS                          │
│  - Persists exact execution timings, inputs, outputs, and diff logs          │
│  - Generates live debugging logs for user inspection in Web UI               │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. DATABASE DESIGN EXTENSIONS (PHASE 5 SCHEMAS)

In Phase 5, the schema in `apps/api/prisma/schema.prisma` will be extended with 4 dedicated models:

1. **`WorkflowDefinition`:**
   - `id`: UUIDv7 primary key.
   - `organisationId`: Tenant relation.
   - `name`: Workflow title.
   - `description`: Plain-text documentation.
   - `triggerType`: Enum (`crm_event`, `telegram_event`, `schedule`, `webhook`).
   - `triggerConfig`: JSONB configuration defining filters and thresholds.
   - `stepsDefinition`: JSONB Directed Acyclic Graph structure containing steps, conditions, and edges.
   - `isActive`: Boolean status toggle.
   - `version`: Monotonically increasing schema version number.
   - `createdAt`, `updatedAt`.

2. **`WorkflowRun`:**
   - `id`: UUIDv7 primary key.
   - `workflowId`: Foreign key to `WorkflowDefinition`.
   - `organisationId`: Tenant relation.
   - `triggerPayload`: JSONB capture of the event payload that triggered the run.
   - `status`: Enum (`pending`, `running`, `completed`, `failed`, `cancelled`).
   - `startedAt`, `completedAt`.
   - `errorMessage`: Diagnostic string if failed.

3. **`WorkflowStepLog`:**
   - `id`: UUIDv7 primary key.
   - `workflowRunId`: Foreign key to `WorkflowRun`.
   - `stepKey`: Unique identifier of the step within the DAG definition.
   - `actionType`: Enum (`lead_update`, `task_create`, `telegram_send`, `webhook_post`, `delay`).
   - `status`: Enum (`running`, `completed`, `failed`, `skipped`).
   - `inputPayload`: JSONB input data passed to the step.
   - `outputPayload`: JSONB execution result.
   - `executedAt`, `durationMs`.

4. **`InboundWebhookEndpoint`:**
   - `id`: UUIDv7 primary key.
   - `organisationId`: Tenant relation.
   - `name`: Endpoint label.
   - `secretToken`: Cryptographic verification secret for incoming signatures.
   - `isActive`: Boolean toggle.
   - `targetWorkflowId`: Foreign key to `WorkflowDefinition`.

---

## 4. ACTION CATALOG FOR PHASE 5

| Action Key | Name | Description | Required Parameters |
|---|---|---|---|
| `crm.lead.update_stage` | Update Lead Stage | Moves the target lead to a designated pipeline stage. | `stageId` |
| `crm.lead.assign_rep` | Reassign Lead | Reassigns the lead to a specific user or round-robin pool. | `userId` / `strategy` |
| `crm.task.create` | Schedule Task | Creates a sales follow-up task with relative due date. | `title`, `dueInHours`, `priority` |
| `telegram.message.send` | Send Telegram Message | Sends a formatted message to a linked user or chat. | `chatId` / `userId`, `messageTemplate` |
| `utility.delay` | Wait Delay | Pauses workflow execution for a designated duration. | `durationMinutes`, `durationHours` |
| `integration.webhook.post` | External Webhook | Dispatches an HTTP POST payload with HMAC signature. | `url`, `headers`, `payloadTemplate` |

---

## 5. UI/UX WORKSPACE IN APPS/WEB

- **Workflow Builder (`/workflows/builder/:id`):** Visual canvas allowing users to drag triggers, conditions, and actions into a responsive flow.
- **Workflow Directory (`/workflows`):** List of all active and paused workflows with execution counts, win rates, and toggle controls.
- **Workflow Run History (`/workflows/runs/:runId`):** Step-by-step audit inspection panel showing exact JSON payloads, execution times, and condition branches taken.

---

## 6. PRE-DEVELOPMENT PREREQUISITES & SAFETY

1. **Strict Dependency:** Must not begin until Phase 4 has received formal approval from Cloud Current International Limited.
2. **Zero Breaking Changes:** Must strictly build upon existing CRM, Discovery, and Telegram services without altering core table definitions or RBAC policies.
3. **Sandboxed Worker:** Workflow steps execute in safe, sandboxed worker threads to eliminate runaway recursion or infinite execution loops.
