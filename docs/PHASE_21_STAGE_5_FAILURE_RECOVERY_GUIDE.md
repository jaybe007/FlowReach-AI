# FLOWREACH AI — PHASE 21, STAGE 5
## ENTERPRISE WORKFLOW FAILURE RECOVERY & RESILIENCE GUIDE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 5 of 14 — Workflow Execution Engine & State Machine Runtime  
**Service:** `EnterpriseWorkflowRecoveryService`  
**Publication Date:** November 2026  

---

## 1. RESILIENCE PRINCIPLES & GOALS

In distributed enterprise environments, workers can crash abruptly due to out-of-memory (OOM) events, node restarts, deployment churn, or unhandled network timeouts. The FlowReach AI Workflow Execution Engine guarantees:

1. **At-Least-Once DAG Progression:** No workflow execution is lost or permanently stuck in `running` if a worker crashes.
2. **Exactly-Once Step Side Effects (Idempotency):** Completed steps are never re-executed when a workflow run is resumed or retried.
3. **Deadlock & Poison Pill Immunity:** Workflows exceeding wall-clock SLAs are moved to a dead-letter state rather than consuming execution resources indefinitely.

---

## 2. RECOVERY WATCHDOG ARCHITECTURE

The recovery subsystem runs continuously as a background watchdog (`EnterpriseWorkflowRecoveryService`):

```mermaid
flowchart TD
    Watchdog["Crash Recovery Watchdog (runs every 60s)"] --> ScanStale["Scan Database: status == 'running'"]
    ScanStale --> CheckLock{"Is wf:lock:id Active in Redis?"}
    
    CheckLock -- Yes: Worker Alive --> Skip["Skip Execution (Active Lock Held)"]
    
    CheckLock -- No: Orphaned --> CheckAge{"Duration > 1 Hour?"}
    
    CheckAge -- Yes: Exceeded SLA --> MarkTimedOut["Set status = 'timed_out'"]
    MarkTimedOut --> RouteDLQ["Route to BullMQ workflow.dlq.queue"]
    RouteDLQ --> LogAudit1["Audit Log: 'watchdog.dlq_routed'"]
    
    CheckAge -- No: Within SLA --> ResetQueue["Set status = 'queued'"]
    ResetQueue --> ReEnqueue["Re-enqueue in workflow.execution.queue"]
    ReEnqueue --> LogAudit2["Audit Log: 'watchdog.requeued'"]
```

---

## 3. DISTRIBUTED LOCKING & HEARTBEAT RENEWAL

### 3.1 Lock Lease & Renewal (`EnterpriseWorkflowLockManagerService`)
- When an execution worker claims a workflow run, it acquires a non-blocking Redis key:
  $$\text{Key: } \texttt{wf:lock:\{executionId\}}, \quad \text{Value: } \texttt{\{workerToken\}}, \quad \text{TTL: } 60\text{ seconds}$$
- While steps are actively processing, a background heartbeat timer automatically renews the lease every 20 seconds.
- If the worker process dies, Redis automatically expires the lock after 60 seconds, freeing it for the watchdog.

### 3.2 Concurrency Safeguards
Lock acquisition is atomic. If another worker attempts to claim an execution while its lock is valid, the request is immediately rejected.

---

## 4. STEP-LEVEL IDEMPOTENCY & SAFE RESUMPTION

When an interrupted workflow execution resumes (or is re-queued by the watchdog), `EnterpriseWorkflowStepRuntimeService` guarantees idempotency:

```typescript
// Check if step was already completed in a prior attempt
const existingStep = await this.prisma.enterpriseWorkflowStepExecution.findFirst({
  where: {
    executionId,
    stepKey: node.id,
    status: 'completed',
  },
});

if (existingStep) {
  this.logger.debug(`Step ${node.id} previously completed. Restoring output from checkpoint.`);
  // Re-inject cached output payload into cumulative context
  context.steps[node.id] = {
    status: 'completed',
    data: existingStep.outputPayload,
  };
  return existingStep.outputPayload;
}
```

### Idempotency Key Invariants
- Each step execution is uniquely identified by `(executionId, stepKey, attemptNumber)`.
- Reversible side-effect actions (e.g. quote discounts, invoice creation, contact tagging) register compensation metadata into Model 293 (`EnterpriseWorkflowCompensationAction`). If a step fails, compensation actions unwind completed effects in reverse chronological order (LIFO).

---

## 5. DLQ ROUTING & MANUAL RECOVERY WORKFLOW

When an execution fails permanently or exceeds the maximum attempt threshold:

```mermaid
sequenceDiagram
    participant Worker as Execution Worker
    participant DB as Prisma (PostgreSQL)
    participant DLQ as BullMQ DLQ
    participant Admin as System Administrator / UI
    
    Worker->>DB: Max Retries (5) Exceeded / Step Error
    Worker->>DB: Update status = 'failed' / 'timed_out'
    Worker->>DLQ: Enqueue payload into workflow.dlq.queue
    
    Note over DLQ,Admin: Admin alerted via metrics endpoint
    
    Admin->>DB: Inspect failure payload (GET /api/enterprise-workflows/executions/:id)
    Admin->>Worker: Trigger Remediation (POST /api/enterprise-workflows/executions/:id/retry)
    Worker->>DB: Reset error state, set status = 'queued'
    Worker->>Worker: Resume DAG from last uncompleted step
```

---

## 6. DISASTER RECOVERY DRILL & VALIDATION

To verify that the recovery engine is operational in staging or production environments:
1. **Trigger Orphan Simulation:**
   Run an execution and simulate worker termination by manually evicting the Redis lock:
   ```bash
   redis-cli del "wf:lock:<executionId>"
   ```
2. **Invoke Recovery Scan:**
   Call the administrative scan endpoint:
   ```http
   POST /api/enterprise-workflows/executions/recovery/scan
   Authorization: Bearer <ADMIN_JWT>
   ```
3. **Verify Outcome:**
   Query `GET /api/enterprise-workflows/executions/:id` to confirm that status has transitioned from `running` to `queued` and execution has resumed.
