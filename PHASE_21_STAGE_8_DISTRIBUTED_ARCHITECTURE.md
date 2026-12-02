# FLOWREACH AI — PHASE 21, STAGE 8 ARCHITECTURE GUIDE
## DISTRIBUTED WORKFLOW EXECUTION, CLUSTER TOPOLOGY & LOCKING SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 8 of 14 — Distributed Execution Orchestration & Saga Enhancements  
**Document:** Distributed Architecture Specification  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. DISTRIBUTED CLUSTER TOPOLOGY & ROLES

The FlowReach AI Stage 8 distributed execution framework coordinates multiple stateless and stateful worker nodes organized into role-specialized pools:

```
+--------------------------------------------------------------------------------------------------+
|                                    FLOWREACH CLUSTER TOPOLOGY                                    |
+--------------------------------------------------------------------------------------------------+
                                                  │
                 ┌────────────────────────────────┼────────────────────────────────┐
                 ▼                                ▼                                ▼
   +----------------------------+   +----------------------------+   +----------------------------+
   |   ORCHESTRATOR WORKERS     |   |    TASK RUNNER WORKERS     |   |      RECOVERY WORKERS      |
   | (Role: ORCHESTRATOR)       |   | (Role: TASK_RUNNER)        |   | (Role: RECOVERY)           |
   |                            |   |                            |   |                            |
   | - DAG Navigation           |   | - Action Adapter Dispatch  |   | - Watchdog Reconciliation  |
   | - Step Scheduling          |   | - External HTTP Invocations|   | - Dead Worker Reaping      |
   | - Condition Evaluation     |   | - CRM/Finance/AI Adapters  |   | - Stale Lease Recovery     |
   | - Saga State Transitions   |   | - Retry & Rate-Limiting    |   | - Outbox Polling & Flush   |
   +----------------------------+   +----------------------------+   +----------------------------+
```

### Worker Roles (`WORKER_ROLE`)
- `ALL`: General-purpose worker node executing orchestration, step execution, and recovery duties. Standard for single-node development and smaller deployments.
- `ORCHESTRATOR`: Specialized workers dedicated solely to DAG step progression, condition evaluation, and distributed saga state management. Does not execute heavy I/O actions.
- `TASK_RUNNER`: High-concurrency worker pool dedicated to running domain action adapters, external HTTP calls, webhook dispatches, and third-party integrations.
- `RECOVERY`: Background sentinel node running the periodic cluster reconciliation watchdog, abandoned execution re-enqueueing, and dead-letter quarantine analysis.

---

## 2. WORKER LIFECYCLE & HEARTBEAT TELEMETRY

Each worker instance registers with the central cluster via Model 301 (`EnterpriseWorkflowWorker`):

```mermaid
stateDiagram-v2
    [*] --> ACTIVE: registerWorker()
    ACTIVE --> ACTIVE: sendHeartbeat() [Every 15-30s]
    ACTIVE --> DRAINING: initiateShutdown()
    DRAINING --> STOPPED: jobsCompleted()
    ACTIVE --> DEAD: missedHeartbeats > 90s [Reaped by Recovery]
    DRAINING --> DEAD: stalledDraining > 90s [Reaped by Recovery]
    STOPPED --> [*]
    DEAD --> [*]
```

### Registration & Telemetry
Upon boot, the worker generates or receives a persistent identifier (`workerId`) and announces its presence:
```typescript
interface IRegisterWorkerDto {
  workerId: string;
  hostname: string;
  ipAddress?: string;
  processId?: number;
  role?: 'ALL' | 'ORCHESTRATOR' | 'TASK_RUNNER' | 'RECOVERY';
  maxCapacity?: number;
  heartbeatIntervalSec?: number;
  metadata?: {
    cpuCores: number;
    totalMemoryMb: number;
    tags: string[];
  };
}
```

### Heartbeat Contract
Workers emit heartbeats at the configured `heartbeatIntervalSec` (default 30 seconds). The payload carries dynamic resource metrics:
- `currentLoad`: Active job slots occupied.
- `cpuUsagePct`: Process CPU usage percentage (0–100%).
- `memoryUsageMb`: Process RSS memory consumption.
- If a worker misses heartbeats exceeding the dead threshold (default 90 seconds), the `EnterpriseWorkflowRecoveryService` marks the node `DEAD` and reclaims any leases held by that node.

### Graceful Draining
When a SIGTERM or administrative drain request is received:
1. Worker status transitions to `DRAINING`.
2. The queue dispatcher immediately stops assigning new workflow steps to this worker.
3. Existing active steps run to completion.
4. Once `currentLoad === 0`, status transitions to `STOPPED` and the process exits cleanly.

---

## 3. DISTRIBUTED LOCKING & FENCING TOKEN MECHANICS

Distributed execution requires strict mutual exclusion to prevent dual-processing of the same workflow execution instance across workers.

### Database-Backed Lease Protocol (`EnterpriseWorkflowExecutionLease`)
FlowReach AI utilizes database-backed leases with monotonic fencing tokens:

```
Worker 1 (Slow)                      Database Lease Table                 Worker 2 (Takeover)
   │                                         │                                    │
   ├────── acquireLease(exec_1) ────────────>│                                    │
   │<───── acquired: true, token: 1 ─────────┤                                    │
   │                                         │                                    │
   │   [Network Freeze / Long GC Pause]      │                                    │
   │   Lease TTL expires (e.g. 30s)          │                                    │
   │                                         │<──── acquireLease(exec_1) ─────────┤
   │                                         │      (Detects expired lease)       │
   │                                         ├───── acquired: true, token: 2 ────>│
   │                                         │                                    │
   │   [Worker 1 wakes up and attempts       │                                    │
   │    to commit with token: 1]             │                                    │
   ├────── validateFencingToken(exec_1, 1) ─>│                                    │
   │<───── REJECTED (Current Token is 2) ────┤                                    │
   │                                         │                                    │
```

### Monotonic Fencing Token Guarantees
1. **Acquisition:** When `acquireLease(lockKey, workerId, ttlMs)` is invoked:
   - If no record exists, a new lease is inserted with `fencingToken = 1`.
   - If an active lease exists (`expiresAt > now`), acquisition is rejected (`acquired: false`).
   - If an expired lease exists (`expiresAt <= now`), the lease is transferred to `workerId`, `expiresAt` is reset to `now + ttlMs`, and `fencingToken` is incremented by 1 (`BigInt` sequence).
2. **Renewal:** An active lease holder periodically invokes `renewLease(lockKey, workerId, ttlMs)`, which increments `renewCount` and pushes `expiresAt` forward without changing the fencing token.
3. **Commit Guard (`validateFencingToken`):** Before committing any critical workflow execution state mutation (such as advancing a step, completing an execution, or triggering compensation), the worker executes:
   ```typescript
   const isValid = await this.lockManager.validateFencingToken(lockKey, workerFencingToken);
   if (!isValid) {
     throw new StaleWorkerExecutionException(`Worker ${workerId} holds stale token ${workerFencingToken}`);
   }
   ```
   This completely eliminates the split-brain hazard in distributed environments.

---

## 4. TRANSACTIONAL OUTBOX PATTERN & EVENT DISPATCH

To solve the dual-write problem (writing to PostgreSQL and publishing to message brokers or asynchronous queues), Stage 8 implements the Transactional Outbox pattern:

```
+------------------------------------------------------------------------------------+
|                         DATABASE TRANSACTION BOUNDARY                              |
|                                                                                    |
|  1. UPDATE EnterpriseWorkflowExecution SET status = 'COMPLETED' ...                |
|  2. INSERT INTO EnterpriseWorkflowOutboxEvent (topic, payload, status = 'PENDING') |
+------------------------------------------------------------------------------------+
                                       │ Commit
                                       ▼
                     +----------------------------------+
                     |    PostgreSQL Outbox Table       |
                     +----------------------------------+
                                       │
                                       │ Poll / Notification
                                       ▼
                     +----------------------------------+
                     |  EnterpriseWorkflowOutboxService |
                     +----------------------------------+
                                       │
                    ┌──────────────────┴──────────────────┐
                    ▼                                     ▼
        +-----------------------+             +-----------------------+
        | Event Bus Dispatch    |             | External Webhook Push |
        +-----------------------+             +-----------------------+
```

### Outbox Polling & Backoff
- Outbox worker polls for events with `status IN ('PENDING', 'RETRYING')` AND `nextRetryAt <= now`.
- Upon successful dispatch to downstream consumers, status transitions to `PUBLISHED` with `publishedAt = now`.
- If dispatch fails (e.g., transient network partition or recipient downtime):
  - `retryCount` is incremented.
  - `nextRetryAt` is calculated using exponential backoff with jitter:
    $$\text{delay} = \min(300000, 1000 \times 2^{\text{retryCount}} + \text{random}(0, 1000))$$
  - If `retryCount >= maxRetries` (default 5), status transitions to `FAILED` and an alert is emitted to the Dead-Letter Queue.

---

## 5. DISTRIBUTED EXECUTION SEQUENCE

The following diagram illustrates the complete end-to-end lifecycle of an execution job processed across distributed workers:

```mermaid
sequenceDiagram
    autonumber
    actor Trigger as Event / API Trigger
    participant Queue as Priority Queue Service
    participant Outbox as Transactional Outbox
    participant W1 as Orchestrator Worker (Node 1)
    participant Lock as Lock Manager (Model 302)
    participant DB as PostgreSQL Database
    participant W2 as Task Runner (Node 2)

    Trigger->>Queue: enqueueExecution(exec_1, priority: 8)
    Queue->>DB: Persist Execution Staged
    Queue->>W1: Pull Next Highest Priority Job
    W1->>Lock: acquireLease("wf-exec:exec_1", "worker-1", ttl: 30s)
    Lock-->>W1: acquired: true, fencingToken: 104
    W1->>DB: Update Execution (status: RUNNING)
    W1->>W1: Evaluate Next DAG Steps
    W1->>Queue: enqueueStep(step_credit_charge, targetRole: TASK_RUNNER)
    Queue->>W2: Pull Step Job
    W2->>W2: Execute Action Adapter (Credit Charge)
    W2->>Queue: stepCompleted(step_credit_charge, result: { txId: "tx_99" })
    W1->>Lock: validateFencingToken("wf-exec:exec_1", 104)
    Lock-->>W1: Valid (Token 104 matches)
    W1->>DB: Atomic Update (Step Complete & Outbox Event Created)
    W1->>Lock: releaseLease("wf-exec:exec_1", "worker-1")
    Lock-->>W1: Released
    Outbox->>Outbox: Poll & Dispatch Outbox Event (Execution Completed)
```

---

## 6. TENANT CONCURRENCY BOUNDARIES & FAIR SHARING

FlowReach AI enforces enterprise multi-tenancy rules at the queue and worker scheduling layer:
1. **Per-Tenant Concurrency Caps:** Each organization is configured with a maximum concurrent execution ceiling (e.g., 50 parallel workflows for Enterprise tier, 10 for Standard tier).
2. **Fair Queue Round-Robin:** When pulling jobs, workers group pending jobs by `organisationId` to prevent a single high-volume tenant from starving other organizations.
3. **Tenant Resource Isolation:** Worker capacity and queue depth are tracked per organization, rejecting new burst triggers with HTTP 429 (`Too Many Requests - Tenant Workflow Concurrency Limit Exceeded`) when limits are breached.
