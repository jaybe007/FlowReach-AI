# FLOWREACH AI — PHASE 21, STAGE 5 ARCHITECTURE
## Workflow Execution Engine & State Machine Runtime Architecture

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 5 — Workflow Execution Engine & State Machine Runtime  

---

## 1. SUBSYSTEM ARCHITECTURAL TOPOLOGY

The **Workflow Execution Engine** is the distributed heart of the Phase 21 platform. It consumes staged workflow executions created by the Stage 4 Trigger & Event Engine, coordinates worker execution across asynchronous queues, enforces formal state transitions, and manages DAG step traversal.

```
       +-------------------------------------------------------+
       |       Stage 4: Trigger & Event Engine Subsystem       |
       |  (Domain Events / Webhooks / Schedules / Manual Run)  |
       +-------------------------------------------------------+
                                   |
                     Creates Execution (Status: PENDING)
                                   v
       +-------------------------------------------------------+
       |     EnterpriseWorkflowQueueService (BullMQ / Redis)   |
       |  - workflow.execution.queue                           |
       |  - workflow.step.queue                                |
       |  - workflow.dlq.queue                                 |
       +-------------------------------------------------------+
                                   |
                     Worker Consumes Execution Job
                                   v
+---------------------------------------------------------------------+
|              EnterpriseWorkflowLockManagerService                   |
|  - Exclusive Lock: wf:lock:<executionId> (TTL: 60s)                 |
|  - Multi-Tenant Concurrency: Model 294 EnterpriseWorkflowQuota      |
+---------------------------------------------------------------------+
                                   |
                     Validates Permitted Transition
                                   v
+---------------------------------------------------------------------+
|             EnterpriseWorkflowStateMachineService                   |
|  Transitions: pending -> queued -> running                          |
|  Audit Log: Model 287 (EnterpriseWorkflowAuditLog)                  |
+---------------------------------------------------------------------+
                                   |
                     Drives DAG Execution
                                   v
+---------------------------------------------------------------------+
|              EnterpriseWorkflowStepRuntimeService                   |
|  - Reads Immutable Version DAG (Model 277 Version, Nodes, Edges)    |
|  - Identifies Ready Nodes (Triggers & Zero-Inbound Roots)           |
|  - Dispatches Step Execution (Sequential & Parallel Branches)       |
|  - Checkpoints: Model 284 (EnterpriseWorkflowStepExecution)         |
|  - Telemetry: Model 285 (EnterpriseWorkflowExecutionLog)           |
|  - Propagates Context: contextData.steps[nodeKey] = outputData      |
+---------------------------------------------------------------------+
                                   |
                     Interruption / Worker Crash Recovery
                                   v
+---------------------------------------------------------------------+
|              EnterpriseWorkflowRecoveryService                      |
|  - Watchdog Scans for Stale Runs (>300s without Lock)               |
|  - Re-queues Interrupted Runs (Status: QUEUED)                      |
|  - Routes Expired Runs (>1h) to Dead-Letter Queue (Status: TIMED_OUT)|
+---------------------------------------------------------------------+
```

---

## 2. COMPONENT RESPONSIBILITIES

### 2.1 Execution Engine Coordinator (`EnterpriseWorkflowExecutionEngineService`)
- Primary operational orchestrator.
- Encapsulates distributed locking to guarantee single-worker processing.
- Executes ready node batches in parallel using `Promise.all`.
- Traverses outgoing graph edges to discover newly unblocked downstream nodes.
- Exposes administrative controls: `cancelExecution`, `pauseExecution`, `resumeExecution`, `retryFailedExecution`.

### 2.2 Formal State Machine (`EnterpriseWorkflowStateMachineService`)
- Enforces strict transition legality across the 9 canonical execution states.
- Rejects invalid transitions with `BadRequestException`.
- Immutably logs state transitions to PostgreSQL Model 287 (`EnterpriseWorkflowAuditLog`).
- Records wall-clock duration in milliseconds upon terminal states.

### 2.3 Distributed Lock Manager (`EnterpriseWorkflowLockManagerService`)
- Protects execution instances from concurrent state modifications.
- Implements token-based lock release (only the holding worker can release its lock).
- Enforces organization-level concurrency ceilings (`EnterpriseWorkflowQuota.maxConcurrentRuns`) to maintain multi-tenant fairness.

### 2.4 Step Execution Runtime (`EnterpriseWorkflowStepRuntimeService`)
- Operates directly against immutable `EnterpriseWorkflowVersion` records.
- Tracks step status in Model 284 (`EnterpriseWorkflowStepExecution`).
- Evaluates condition expressions for dynamic branch routing.
- Supports parallel branch convergence via join policies.
- Ensures step idempotency so previously succeeded nodes are never redundantly re-run.

### 2.5 Recovery Watchdog (`EnterpriseWorkflowRecoveryService`)
- Continuously guards against worker crashes, node failovers, and network drops.
- Automatically claims un-locked stale running executions and safely re-queues them.
- Prevents runaway zombie processes by timing out runs older than 1 hour.
