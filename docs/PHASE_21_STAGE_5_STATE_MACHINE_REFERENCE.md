# FLOWREACH AI — PHASE 21, STAGE 5
## ENTERPRISE WORKFLOW STATE MACHINE SPECIFICATION & REFERENCE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 5 of 14 — Workflow Execution Engine & State Machine Runtime  
**Service:** `EnterpriseWorkflowStateMachineService`  
**Publication Date:** November 2026  

---

## 1. CANONICAL EXECUTION STATES

The FlowReach AI workflow execution lifecycle is governed by a finite state machine (FSM) comprising nine (9) mutually exclusive states:

```mermaid
stateDiagram-v2
    [*] --> pending: Staged by Trigger Engine
    pending --> queued: Job Dispatched to BullMQ
    pending --> running: Synchronous / In-Process Run
    queued --> running: Worker Acquires Lock
    
    running --> waiting: Awaiting External Event / Delay
    waiting --> running: Event Received / Timer Elapsed
    
    running --> paused: Operator Pause Action
    paused --> running: Operator Resume Action
    
    running --> running: Re-queue / Watchdog Recovery
    running --> queued: Crash Watchdog Re-queue
    
    running --> completed: All DAG Steps Succeeded
    running --> failed: Unhandled Step Failure
    running --> timed_out: Wall-Clock Deadline Exceeded
    running --> cancelled: Operator Cancel Action
    
    waiting --> cancelled: Operator Cancel Action
    paused --> cancelled: Operator Cancel Action
    queued --> cancelled: Operator Cancel Action
    
    failed --> queued: Operator Retry Action
    failed --> running: Synchronous Retry
    timed_out --> queued: Operator Retry Action
    timed_out --> running: Synchronous Retry
    
    completed --> [*]
    cancelled --> [*]
```

### State Definitions

| State | Scope | Description |
| :--- | :--- | :--- |
| `pending` | Initial | The execution record has been initialized by an incoming event or webhook in Stage 4, awaiting queue dispatch. |
| `queued` | Queued | The execution payload has been enqueued in BullMQ (`workflow.execution.queue`) awaiting worker pickup. |
| `running` | Active | An execution worker has acquired the distributed lock on `wf:lock:<id>` and is actively processing DAG nodes. |
| `waiting` | Suspended | Execution is temporarily dormant awaiting an external asynchronous signal (e.g. human approval callback, webhook event). |
| `paused` | Administrative | Manually suspended by an organisation operator; all active steps pause gracefully and locks are released. |
| `completed` | Terminal | All reachable DAG paths have executed successfully to terminal nodes. Output context is sealed. |
| `failed` | Terminal | A required step failed after exhausting all retry attempts, or an unrecoverable validation error occurred. |
| `cancelled` | Terminal | Manually aborted by an authorised user or superseded by a newer version deployment. |
| `timed_out` | Terminal | Total wall-clock execution duration exceeded the workflow version `timeoutSeconds` SLA. |

---

## 2. TRANSITION VALIDATION MATRIX

The state machine strictly enforces permitted transitions through `EnterpriseWorkflowStateMachineService.VALID_TRANSITIONS`. Any attempt to trigger an unregistered transition throws a NestJS `BadRequestException` and is logged as a security/integrity anomaly.

| From State | Permitted Destination States |
| :--- | :--- |
| `pending` | `queued`, `running`, `cancelled` |
| `queued` | `running`, `cancelled` |
| `running` | `waiting`, `paused`, `completed`, `failed`, `cancelled`, `timed_out`, `queued` |
| `waiting` | `running`, `cancelled`, `timed_out` |
| `paused` | `running`, `cancelled` |
| `completed` | *(Terminal — no transitions permitted)* |
| `failed` | `queued`, `running` *(via explicit retry API only)* |
| `cancelled` | *(Terminal — no transitions permitted)* |
| `timed_out` | `queued`, `running` *(via explicit retry API only)* |

---

## 3. AUDIT LOGGING & TRACEABILITY

Every state transition produces an immutable record in Model 287 (`EnterpriseWorkflowAuditLog`):

```typescript
await this.prisma.enterpriseWorkflowAuditLog.create({
  data: {
    organisationId: execution.organisationId,
    workflowId: execution.workflowId,
    entityType: 'workflow_execution',
    entityId: executionId,
    action: `execution.state_transition`,
    actorType: actor?.type || 'system',
    actorId: actor?.id || 'state-machine',
    oldValues: { status: currentStatus },
    newValues: { status: newStatus, error: errorDetails || null },
    metadata: {
      transitionTimestamp: new Date().toISOString(),
      durationMs: calculatedDuration,
      reason: transitionReason || null,
    },
  },
});
```

### Automatic Timestamp & Metric Synchronization
1. **Transition to `running`:** Sets `startedAt = new Date()` (if not previously started) and increments run attempt counters.
2. **Transition to `completed` / `failed` / `cancelled` / `timed_out`:** Sets `completedAt = new Date()` and calculates total execution latency:
   $$\text{durationMs} = \text{completedAt} - \text{startedAt}$$
3. **Transition to `failed`:** Persists error message, code, and serialized stack trace into `error` JSON field of `EnterpriseWorkflowExecution`.

---

## 4. CONCURRENCY & CRASH-SAFE INVARIANTS

1. **Deterministic Idempotency:** If an execution is already in state $S$, requesting transition to $S$ succeeds idempotently without creating duplicate audit logs or corrupting counters.
2. **Lock-Protected Transitions:** Any state change involving `running` requires verified ownership of the Redis lock token `wf:lock:<executionId>`.
3. **Watchdog Interruption Handling:** If a worker node crashes mid-execution, the `EnterpriseWorkflowRecoveryService` watchdog detects stale locks and safely transitions `running` $\to$ `queued` so another worker can resume without state corruption.
