# FLOWREACH AI — PHASE 21, STAGE 8 ENGINE REFERENCE
## SAGA TRANSACTION ORCHESTRATION & STATE MACHINE SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 8 of 14 — Distributed Execution Orchestration & Saga Enhancements  
**Document:** Saga Engine Reference & State Machine Specification  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. FORMAL SAGA PATTERN IN FLOWREACH AI

In distributed enterprise architectures spanning multiple databases, external SaaS applications (Stripe, HubSpot, Twilio, ERPs), and internal micro-services, traditional Two-Phase Commit (2PC) is impractical due to blocking, high latency, and lack of cross-vendor support.

FlowReach AI implements the **Saga Pattern** with an Orchestrated State Machine:
- A distributed transaction is broken down into a series of local transactions $T_1, T_2, \dots, T_n$.
- Each local transaction $T_i$ updates state and registers a corresponding compensating transaction $C_i$.
- If any transaction $T_k$ fails ($1 \le k \le n$), the orchestrator initiates backward compensation, invoking $C_{k-1}, \dots, C_1$ to undo the side effects of already completed transactions.

---

## 2. SAGA STATE MACHINE RUNTIME

The saga lifecycle is governed by a strict finite state machine tracked in Model 304 (`EnterpriseWorkflowSagaInstance`):

```mermaid
stateDiagram-v2
    [*] --> PENDING: createSagaInstance()
    PENDING --> RUNNING: startExecution()
    RUNNING --> COMPLETED: allStepsSucceeded()
    RUNNING --> FAILED: forwardStepFailed()
    RUNNING --> TIMED_OUT: executionDeadlineExceeded()
    RUNNING --> CANCELLED: operatorCancel()
    FAILED --> COMPENSATING: initiateCompensation()
    COMPENSATING --> COMPENSATED: allCompensationsSucceeded()
    COMPENSATING --> PARTIALLY_COMPENSATED: nonFatalCompensationErrors()
    COMPENSATING --> REQUIRES_INTERVENTION: irreversibleStepEncountered()
    COMPENSATING --> REQUIRES_INTERVENTION: fatalCompensationFailure()
    REQUIRES_INTERVENTION --> COMPENSATED: markInterventionResolved(full)
    REQUIRES_INTERVENTION --> PARTIALLY_COMPENSATED: markInterventionResolved(partial)
    COMPENSATED --> [*]
    PARTIALLY_COMPENSATED --> [*]
    COMPLETED --> [*]
    CANCELLED --> [*]
    TIMED_OUT --> [*]
```

### State Machine Transition Rules
The state machine strictly enforces legal transitions defined in [enterprise-workflow-state-machine.service.ts](file:///c:/xampp/htdocs/FlowReachAI/apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-state-machine.service.ts):
```typescript
[EXECUTION_STATUS.FAILED]: [
  EXECUTION_STATUS.COMPENSATING,
  EXECUTION_STATUS.CANCELLED
],
[EXECUTION_STATUS.COMPENSATING]: [
  EXECUTION_STATUS.COMPENSATED,
  EXECUTION_STATUS.PARTIALLY_COMPENSATED,
  EXECUTION_STATUS.REQUIRES_INTERVENTION,
  EXECUTION_STATUS.TIMED_OUT,
  EXECUTION_STATUS.FAILED
],
[EXECUTION_STATUS.REQUIRES_INTERVENTION]: [
  EXECUTION_STATUS.COMPENSATED,
  EXECUTION_STATUS.PARTIALLY_COMPENSATED,
  EXECUTION_STATUS.FAILED
]
```

---

## 3. SAGA STEP DEFINITION CONTRACT (`ISagaStep`)

Each forward step within a saga registers a backward compensation definition conforming to `@flowreach/shared`:

```typescript
export interface ISagaStep {
  stepId: string;
  stepName: string;
  actionType: string;               // e.g., 'FINANCE.CHARGE_CUSTOMER'
  forwardPayload: Record<string, any>;
  forwardResult?: Record<string, any>;
  compensationAction: string;       // e.g., 'FINANCE.REFUND_CHARGE'
  compensationPayload: Record<string, any>;
  compensationResult?: Record<string, any>;
  isIrreversible?: boolean;         // true if action cannot be rolled back
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'COMPENSATED' | 'COMPENSATION_FAILED' | 'SKIPPED';
  idempotencyKey: string;           // Guarantees safe replay
  executedAt?: string;
  compensatedAt?: string;
  error?: string;
}
```

### Key Step Attributes
1. **`actionType` vs `compensationAction`:** Defines the forward business operation and its semantic opposite (e.g., `CRM.CREATE_CONTACT` $\rightarrow$ `CRM.DELETE_CONTACT`, `ERP.RESERVE_INVENTORY` $\rightarrow$ `ERP.RELEASE_INVENTORY`).
2. **`isIrreversible` Flag:** Flags external physical operations that cannot be undone by software (e.g., physical equipment dispatch, external non-refundable payment, sent SMS notification).
3. **`idempotencyKey`:** Unique deterministic string composed of `orgId:sagaId:stepId:action` to prevent duplicate execution during network retries.

---

## 4. COMPENSATION STRATEGIES

FlowReach AI provides two automated rollback strategies configured via `compensationStrategy`:

### 4.1 Backward Sequential Compensation (`BACKWARD_SEQUENTIAL`)
- **Default Strategy:** Steps are rolled back in strict Last-In, First-Out (LIFO) reverse order of forward completion.
- **Workflow Mechanics:**
  Given completed steps $[S_1, S_2, S_3]$:
  1. $C_3$ (Compensate $S_3$) is executed and awaited.
  2. If $C_3$ succeeds, $C_2$ is executed and awaited.
  3. If $C_2$ succeeds, $C_1$ is executed and awaited.
  4. Final state transitions to `COMPENSATED`.
- **Application Domain:** Mandatory when step dependencies exist (e.g., $S_2$ created an invoice referencing a customer created in $S_1$; $C_2$ must void the invoice before $C_1$ archives the customer).

### 4.2 Parallel Compensation (`PARALLEL`)
- **High-Throughput Strategy:** Executes all compensating actions concurrently using `Promise.allSettled`.
- **Workflow Mechanics:**
  Given completed steps $[S_1, S_2, S_3]$:
  $$\text{All } [C_1, C_2, C_3] \text{ are fired simultaneously.}$$
  - If all succeed: State transitions to `COMPENSATED`.
  - If some succeed and non-critical ones fail: State transitions to `PARTIALLY_COMPENSATED`.
  - If any critical failure or irreversible step occurs: State transitions to `REQUIRES_INTERVENTION`.
- **Application Domain:** Ideal for independent side-effect rollback (e.g., releasing multiple independent service reservations across distinct external partners).

---

## 5. IRREVERSIBLE ACTION HANDLING & MANUAL INTERVENTION

When a workflow interacts with physical or non-reversible external systems, automatic compensation is impossible:

```
Step 1: Reserve Inventory [Reversible]        --> Success
Step 2: Charge Credit Card [Reversible]       --> Success
Step 3: Print Shipping Label [Irreversible]   --> Success
Step 4: Book Courier Pickup [External Failed] --> FAILED!
                        │
                        ▼
                Initiate Rollback
                        │
                        ▼
   Step 3 is marked isIrreversible: true
   Halts automated rollback!
   Transitions Saga to REQUIRES_INTERVENTION
                        │
                        ▼
   Operator inspects issue in UI / API:
   POST /api/v1/enterprise-workflows/distributed/sagas/:sagaId/intervene
   {
     "resolution": "RESOLVED_MANUALLY",
     "notes": "Shipping label voided manually via carrier portal by support.",
     "operatorId": "usr_ops_88"
   }
                        │
                        ▼
   Remaining steps 2 & 1 compensated automatically.
   Saga transitions to COMPENSATED.
```

---

## 6. SAGA METRICS & AUDIT LOGGING

Every compensation execution, step outcome, and operator intervention generates an immutable entry in the saga's `logs` JSON array:

```json
[
  {
    "timestamp": "2026-11-26T12:45:00.123Z",
    "event": "SAGA_COMPENSATION_STARTED",
    "strategy": "BACKWARD_SEQUENTIAL",
    "totalStepsToCompensate": 2
  },
  {
    "timestamp": "2026-11-26T12:45:01.050Z",
    "event": "STEP_COMPENSATED",
    "stepId": "step_charge",
    "action": "FINANCE.REFUND_CHARGE",
    "durationMs": 927
  },
  {
    "timestamp": "2026-11-26T12:45:02.110Z",
    "event": "SAGA_COMPENSATION_COMPLETED",
    "finalStatus": "COMPENSATED"
  }
]
```
These logs provide full compliance auditing for financial regulations (SOX, PCI-DSS) and enterprise operational review.
