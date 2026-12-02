# FlowReach AI — Phase 21 Trigger & Event Architecture
## Enterprise Workflow Automation & Orchestration Engine
### Inbound Trigger Modalities, Event Routing & Execution Staging

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Service:** `EnterpriseWorkflowTriggerService`  
**Locations:** `apps/api/src/modules/enterprise-workflows/services/`  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** Stage 4 of 14 — Trigger & Event Engine Subsystem  
**Version:** 1.0.0  
**Timestamp:** 2026-11-25T15:10:00+01:00  

---

## 1. Executive Summary

This architecture reference defines the **Trigger & Event Engine Subsystem** in FlowReach AI Phase 21.

Workflows in FlowReach AI are event-reactive orchestrations. The Stage 4 subsystem acts as the high-throughput, multi-modal ingestion gateway, converting inbound internal and external stimuli into structured, tenant-isolated workflow executions staged for processing by the execution engine.

---

## 2. Supported Trigger Modalities

The subsystem unifies five distinct trigger mechanisms under a consistent execution dispatch protocol:

```
┌────────────────────────────────────────────────────────────────────────┐
│                   FlowReach AI Ingestion Gateway                       │
├─────────────────┬──────────────────┬─────────────────┬────────────────┤
│ 1. Domain Event │ 2. Public Webhook│ 3. Cron Schedule│ 4. Manual REST │
│ (Internal Bus)  │ (HMAC-SHA256)    │ (Timezone-Aware)│ (Authorized)   │
└────────┬────────┴────────┬─────────┴────────┬────────┴────────┬───────┘
         │                 │                  │                 │
         ▼                 ▼                  ▼                 ▼
┌────────────────────────────────────────────────────────────────────────┐
│            Sliding-Window Debounce & Filter Gate                       │
│  - Coalesces rapid burst events (debounceWindowMs > 0)                 │
│  - Evaluates sandboxed AST filter expressions (e.g. amount >= 50000)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│            Execution Staging & Idempotency Safeguards                  │
│  - Asserts parent workflow status === 'active'                         │
│  - Binds to published activeVersion snapshot                           │
│  - Checks idempotencyKey to prevent duplicate runs                     │
│  - Creates EnterpriseWorkflowExecution (status: 'pending')             │
│  - Emits 'workflow.execution.queued' internal event                    │
│  - Writes immutable audit log: 'workflow.triggered'                    │
└────────────────────────────────────────────────────────────────────────┘
```

### 2.1. Domain Event Triggers (`domain_event`)
- **Mechanism:** Cross-module event streaming using `EnterpriseWorkflowEventBusService`.
- **Tenant Isolation:** Events carry mandatory `organisationId`. An event published in Tenant A can never invoke a workflow belonging to Tenant B.
- **Filter Evaluation:** Each trigger can specify a `filterExpression` (e.g., `deal.amount > 50000 && deal.stage === "won"`). The engine evaluates these expressions in a sandboxed, AST-style parser without dangerous `eval()` calls.

### 2.2. Inbound Webhooks (`webhook`)
- **Mechanism:** Third-party REST calls arriving at public endpoint:
  `POST /api/v1/enterprise-workflows/triggers/webhook/:token`
- **Authentication:** Unauthenticated at HTTP level (allowing public SaaS webhooks), but cryptographically verified via:
  1. Unique high-entropy token: `whk_<48 hex chars>`
  2. Timing-safe HMAC-SHA256 signature verification (`X-FlowReach-Signature` or `X-Hub-Signature-256`) using `whsec_<64 hex chars>`.

### 2.3. Scheduled Recurring Timers (`schedule`)
- **Mechanism:** Standard 5-part cron syntax (`minute hour day-of-month month day-of-week`).
- **Timezone Awareness:** Evaluates schedule against configured IANA timezones (e.g., `'America/New_York'`, `'Europe/London'`, `'UTC'`).
- **Due Schedule Processing:** Evaluates due schedules where `nextRunAt <= now` and updates `lastRunAt` and calculates next future `nextRunAt`.

### 2.4. Manual Dispatches (`manual`)
- **Mechanism:** Authorized administrative trigger via `POST /api/v1/enterprise-workflows/:id/trigger`.
- **Payload & Traceability:** Ingests dynamic context variables and optional external `correlationId` and `idempotencyKey`.

### 2.5. Metric / Threshold Triggers (`threshold`)
- **Mechanism:** Invoked when business metrics, customer health scores, or SLA violation counters cross pre-configured bounds.

---

## 3. Sliding-Window Debounce Engine

For high-frequency event sources (e.g., IoT telemetry, continuous CRM contact syncs, or rapid batch updates), firing individual workflow executions for every event would overwhelm downstream execution queues.

`EnterpriseWorkflowDebounceService` implements a sliding-window debounce buffer:
1. When an event arrives with `debounceWindowMs > 0`:
   - Checks if a buffer entry already exists for `${organisationId}:${triggerId}:${workflowId}`.
   - If present, cancels the pending timer, updates the latest payload, and increments `coalescedCount`.
   - Schedules a new timer for `debounceWindowMs`.
2. When the timer expires:
   - Dispatches a single `EnterpriseWorkflowExecution` with the latest merged payload.
   - Records the total number of coalesced events in telemetry and audit logs.

---

## 4. Execution Staging Protocol

Every trigger resolves through `EnterpriseWorkflowTriggerService.dispatchExecution`:

1. **Active Status Verification:** Verifies that the workflow is in `active` status. Inactive, draft, or archived workflows reject trigger invocations.
2. **Version Pinning:** Resolves the parent workflow's `activeVersion` pointer to guarantee that executions run exclusively on immutable, published version snapshots.
3. **Idempotency Guard:** If the trigger supplies an `idempotencyKey` (e.g. external Stripe transaction ID or event UUID), the dispatcher queries `EnterpriseWorkflowExecution` for existing matches. If found, it returns the existing execution without creating duplicates.
4. **Initial Context Creation:** Initial state is saved into `EnterpriseWorkflowExecution` (Model 283):
   - `status`: `'pending'`
   - `triggerType`: `'domain_event' | 'webhook' | 'schedule' | 'manual' | 'threshold'`
   - `triggerPayload`: Ingested payload data
   - `contextData`: `{ trigger: payload, variables: {} }`
   - `currentNodeKeys`: Array of starting `trigger` node keys
5. **Event Bus Queueing:** Emits internal event `workflow.execution.queued`, preparing the execution for pickup by the Stage 5 worker pool.
6. **Audit Trail:** Writes immutable audit log record to `EnterpriseWorkflowAuditLog` (Model 295).
