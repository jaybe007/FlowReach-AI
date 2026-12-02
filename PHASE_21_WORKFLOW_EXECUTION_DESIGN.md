# FLOWREACH AI — PHASE 21 WORKFLOW EXECUTION DESIGN
## Directed Acyclic Graph (DAG) Engine, State Checkpointing, Saga Rollbacks and Fault-Tolerant Orchestration

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 1 — Architecture Discovery, System Analysis & Technical Blueprint  
**Status:** DRAFT FOR APPROVAL  

---

## 1. DAG EXECUTION MODEL & STATE MACHINE

The Phase 21 Workflow Engine executes business logic as a **Directed Acyclic Graph (DAG)** of discrete nodes connected by directed edges.

```mermaid
stateDiagram-v2
    [*] --> Pending : Triggered
    Pending --> Running : Worker Picked
    Running --> WaitingTimer : Delay Node
    WaitingTimer --> Running : Timer Expired
    Running --> WaitingApproval : Approval Node
    WaitingApproval --> Running : Approved
    WaitingApproval --> Failed : Rejected / Expired
    Running --> Completed : Terminal Node Reached
    Running --> Failed : Error & Retries Exhausted
    Failed --> Compensating : Compensation Registered
    Compensating --> Compensated : Rollbacks Executed
    Compensating --> Failed : Compensation Failed
    Completed --> [*]
    Compensated --> [*]
```

### 1.1 Node Execution Lifecycle
Every individual node step transitions through structured operational states in `EnterpriseWorkflowStepExecution`:
- `PENDING`: Awaiting predecessor completion or worker allocation.
- `RUNNING`: Adapter or evaluation function currently executing.
- `COMPLETED`: Successfully produced outputs and updated workflow execution context.
- `WAITING_APPROVAL`: Execution paused; human approval token dispatched.
- `WAITING_TIMER`: Delayed until scheduled timestamp in Redis.
- `SKIPPED`: Condition gate evaluated to false; downstream branches bypassed.
- `FAILED`: Node encountered an unhandled exception or upstream error.
- `COMPENSATED`: Successfully unwound by a subsequent compensation handler.

---

## 2. PARALLEL FORK AND JOIN SYNCHRONIZATION

Enterprise workflows frequently branch into concurrent asynchronous operations (e.g. running background security checks while simultaneously generating a billing contract).

```mermaid
flowchart TD
    Fork[Parallel Fork Node] --> BranchA[Branch A: Generate Contract]
    Fork --> BranchB[Branch B: Run Credit Check]
    Fork --> BranchC[Branch C: Provision Staging Environment]

    BranchA --> Join[Join Barrier Node]
    BranchB --> Join
    BranchC --> Join

    Join --> Next[Next Step: Request Executive Signoff]
```

### 2.1 Synchronization Algorithm (The Barrier Pattern)
1. **Fork Execution:** When the engine encounters a `fork` node, it identifies all outbound edges and schedules independent BullMQ jobs for each branch root node.
2. **Context Partitioning:** Each parallel branch operates on an isolated branch scope preventing race conditions.
3. **Join Barrier Evaluation:**
   - The `join` node configuration specifies join semantics:
     - `ALL`: Wait for 100% of incoming branches to reach the barrier.
     - `ANY`: Trigger downstream execution upon the first branch arrival (cancelling remaining branches or letting them finish silently).
     - `N_OF_M`: Proceed when $K$ of $M$ branches arrive.
   - **Atomic State Tracking:** BullMQ worker executes an atomic Redis `HINCRBY` transaction on key `wf:join:<execId>:<nodeKey>`.
   - When the threshold is reached, the coordinator merges branch context outputs and dispatches the downstream node.

---

## 3. LOOPING AND ITERATION SEMANTICS

To process bulk records (e.g. iterating over 50 order line items or 200 employee records) safely without memory exhaustion:
- **Loop Node Specification:**
  - `arrayExpression`: Path to array in context (e.g. `{{steps.fetchItems.items}}`).
  - `itemAlias`: Variable name injected per iteration (e.g. `item`).
  - `concurrencyLimit`: Maximum concurrent iterations (default: 5, max: 20).
  - `maxIterations`: Circuit-breaker ceiling preventing infinite loops (default: 500, max: 2,500).
- **Iteration Execution:** The loop controller shards the array into windowed batches, enqueuing them to BullMQ step queues.

---

## 4. DISTRIBUTED SAGA PATTERN & COMPENSATION ROLLBACKS

Enterprise workflows span multiple external and internal systems (Stripe, Salesforce, internal DB, SAP ERP). Distributed two-phase commit (2PC) is impractical across cloud SaaS APIs. Therefore, Phase 21 implements the **Saga Orchestration Pattern**:

```
Forward Execution:
[ Step 1: Reserve Inventory ] ──► [ Step 2: Charge Credit Card ] ──► [ Step 3: Post to ERP (FAILS!) ]
                                                                                   │
Compensation Rollback:                                                             ▼
[ Compensate 1: Release Stock ] ◄── [ Compensate 2: Issue Refund ] ◄── [ Trigger Saga Rollback ]
```

### 4.1 Compensation Protocol
1. **Registration:** As each forward action node succeeds, if it defines a compensation handler, an entry is written to `EnterpriseWorkflowCompensationAction`:
   ```typescript
   await tx.enterpriseWorkflowCompensationAction.create({
     data: {
       executionId,
       nodeKey: node.nodeKey,
       compensationHandler: 'refund_payment',
       payload: { chargeId: output.chargeId, amount: input.amount },
       status: 'registered',
     },
   });
   ```
2. **Triggering:** If a downstream node fails and exhausts retries with failure policy set to `ABORT_AND_COMPENSATE`, the coordinator transitions the workflow to `COMPENSATING`.
3. **Reverse Execution:** The coordinator fetches registered compensation actions in strict **LIFO (Last-In, First-Out)** reverse chronological order and executes their reversal handlers.
4. **Resolution:** If all compensations succeed, execution status is finalized to `COMPENSATED`. If a compensation handler fails, it is flagged as `COMPENSATION_FAILED` and alerts the CISO/Admin team.

---

## 5. STATE CHECKPOINTING & RESUME ARCHITECTURE

To guarantee that long-running workflows (which may wait days for customer responses or approvals) survive worker reboots, server crashes, and database failovers:
1. **Transactional Step Checkpointing:** Before and after every node execution, the node status, input payload, output payload, and updated execution context are committed to PostgreSQL.
2. **Stateless Workers:** Worker processes carry zero in-memory state between jobs. Any worker in the cluster can pick up any step transition by loading the execution checkpoint from PostgreSQL.
3. **Idempotency Safeguards:** Every step job pushed to BullMQ carries an idempotency hash:
   $$\text{JobId} = \text{SHA256}(\text{executionId} + \text{nodeKey} + \text{attemptNumber})$$
   BullMQ guarantees that duplicated Redis messages will not trigger redundant executions.

---

## 6. DEAD-LETTER QUEUES & MANUAL REPLAY CAPABILITIES

When unexpected runtime faults occur (e.g. third-party CRM API returns 500 Internal Server Error after 5 exponential backoff retries):
1. **Dead-Letter Storage:** The job is moved to `workflow-dead-letter` queue. The execution state is marked `FAILED` with full error stack and payload snapshots stored in `EnterpriseWorkflowExecutionLog`.
2. **Admin Observability:** The Workflow Execution Monitor on web and mobile highlights the failed node in red with root cause analysis.
3. **One-Click Replay:** An authorized administrator or process architect can review the failure, optionally modify the context variables or fix the external connector, and click **"Retry Step"**. The coordinator re-enqueues the step from the failed checkpoint without re-running earlier completed steps.
