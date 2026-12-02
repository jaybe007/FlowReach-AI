# FLOWREACH AI — PHASE 21, STAGE 5
## ENTERPRISE WORKFLOW EXECUTION ENGINE & RUNTIME REFERENCE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 5 of 14 — Workflow Execution Engine & State Machine Runtime  
**Module:** `apps/api/src/modules/enterprise-workflows/`  
**Publication Date:** November 2026  

---

## 1. ARCHITECTURAL OVERVIEW

The **FlowReach AI Enterprise Workflow Execution Engine** is a high-throughput, fault-tolerant, deterministic directed acyclic graph (DAG) execution engine designed for mission-critical business automation. It consumes staged workflow executions created by the Stage 4 Trigger & Event Engine, manages distributed state, evaluates conditional logic, parallelizes execution branches, and guarantees idempotent step execution.

```mermaid
flowchart TD
    TriggerEngine["Stage 4: Trigger & Event Engine"] -->|Enqueues Job| WFQueue["BullMQ workflow.execution.queue"]
    WFQueue -->|Poll / Receive| ExecEngine["EnterpriseWorkflowExecutionEngineService"]
    
    subgraph Execution Coordination
        ExecEngine -->|Acquire Lock| LockMgr["EnterpriseWorkflowLockManagerService"]
        ExecEngine -->|State Validation| StateMachine["EnterpriseWorkflowStateMachineService"]
        ExecEngine -->|Fetch Immutable Snapshot| VersionGraph["EnterpriseWorkflowVersion (Nodes & Edges)"]
    end
    
    subgraph Step Runtime Execution
        ExecEngine --> StepRuntime["EnterpriseWorkflowStepRuntimeService"]
        StepRuntime --> NodeEval{"Node Type Evaluation"}
        NodeEval -->|Trigger Node| StepCheck["Checkpoint Model 284"]
        NodeEval -->|Condition Gate| CondEval["Evaluate Criteria"]
        NodeEval -->|Action Node| ActionRunner["EnterpriseWorkflowActionRunnerService"]
        NodeEval -->|Delay Node| DelayHandler["Schedule Timer / Sleep"]
        NodeEval -->|End Node| TerminalJoin["DAG Convergence"]
    end
    
    subgraph Observability & Storage
        StepCheck --> StepDB[("Model 284: StepExecutions")]
        StepRuntime --> LogDB[("Model 285: ExecutionLogs")]
        StateMachine --> AuditDB[("Model 287: AuditLogs")]
        ExecEngine --> ExecDB[("Model 283: WorkflowExecution")]
    end
```

---

## 2. CORE COMPONENTS & SERVICES

### 2.1 EnterpriseWorkflowExecutionEngineService
- **Location:** `apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-execution-engine.service.ts`
- **Purpose:** Coordinates end-to-end execution lifecycle, enforces concurrency limits per tenant, obtains and maintains distributed execution locks, dispatches DAG processing to `EnterpriseWorkflowStepRuntimeService`, handles manual operators (pause, resume, cancel, retry), and records terminal completion states.
- **Key Methods:**
  - `startExecution(executionId: string)`: Claims execution lock, transitions status from `queued` to `running`, retrieves workflow version snapshot, and invokes DAG traversal.
  - `pauseExecution(executionId: string, reason?: string)`: Sets state to `paused`, records pause timestamp, and releases lock.
  - `resumeExecution(executionId: string)`: Re-acquires lock, transitions state from `paused` to `running`, identifies uncompleted step frontiers, and resumes DAG processing.
  - `cancelExecution(executionId: string, reason?: string)`: Transitions state to `cancelled`, marks any running steps as `cancelled`, records audit trail, and releases lock.
  - `retryExecution(executionId: string)`: Re-evaluates failed or timed-out execution, resets error state, and transitions back to `queued` or `running`.

### 2.2 EnterpriseWorkflowStepRuntimeService
- **Location:** `apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-step-runtime.service.ts`
- **Purpose:** Executes the DAG of steps defined on an immutable `EnterpriseWorkflowVersion`. Resolves dependencies, processes condition nodes, fans out parallel branches, executes actions via `EnterpriseWorkflowActionRunnerService`, checks point data in Model 284, and updates context data.
- **Key Methods:**
  - `executeDag(executionId: string, version: any, initialContext: any)`: Traverses the workflow graph starting from trigger nodes, evaluating child nodes sequentially or in parallel until terminal nodes are reached.
  - `executeStep(executionId: string, node: IWorkflowNode, context: any)`: Executes a single node with idempotency checks, records `EnterpriseWorkflowStepExecution` status (`running`, `completed`, `failed`), and logs execution telemetry into Model 285.
  - `evaluateConditionNode(node: IWorkflowNode, context: any)`: Resolves condition criteria against cumulative execution context, determining which outgoing branch (`true`, `false`, or custom label) to activate.
  - `findNextReadyNodes(nodes: IWorkflowNode[], edges: IWorkflowEdge[], completedStepKeys: Set<string>, executionId: string)`: Analyzes edge topology and node join policies (`any` vs `all`) to determine nodes whose inbound dependencies have completed.

### 2.3 EnterpriseWorkflowLockManagerService
- **Location:** `apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-lock-manager.service.ts`
- **Purpose:** Prevents duplicate concurrent processing of the same execution across worker nodes and enforces organisation concurrency quotas (Model 294 `EnterpriseWorkflowQuota.maxConcurrentRuns`).
- **Lock Format:** Key `wf:lock:<executionId>`, token UUIDv4, default TTL 60 seconds with heartbeat renewal.

---

## 3. DAG TRAVERSAL & EXECUTION ALGORITHM

```mermaid
flowchart TD
    Start([Start DAG Traversal]) --> FindRoot[Identify Trigger / Root Nodes]
    FindRoot --> EnqueueFrontier[Add to Active Frontier Queue]
    
    EnqueueFrontier --> PopBatch{Active Frontier Empty?}
    PopBatch -- Yes --> VerifyTerminal[Check If All Reachable Nodes Finished]
    VerifyTerminal --> MarkComplete([Mark Execution COMPLETED])
    
    PopBatch -- No --> ExecParallel[Execute Ready Nodes in Parallel]
    
    ExecParallel --> CheckNode{Node Type?}
    
    CheckNode -- Action --> InvokeAction[Invoke Action Adapter Runner]
    CheckNode -- Condition --> EvalCondition[Evaluate Rules / Predicates]
    CheckNode -- Delay --> EvalDelay[Handle Duration / Wait]
    CheckNode -- End --> MarkEndStep[Mark Step Done]
    
    InvokeAction --> RecordStep[Record Step Execution & Log Telemetry]
    EvalCondition --> ChooseBranch[Filter Outgoing Edges: True / False]
    EvalDelay --> RecordStep
    MarkEndStep --> RecordStep
    
    ChooseBranch --> RecordStep
    RecordStep --> UpdateContext[Merge Outputs into contextData.steps]
    UpdateContext --> EvalJoin{Evaluate Target Join Policy}
    
    EvalJoin -- All Inbound Met --> AddTarget[Add Target to Next Frontier]
    EvalJoin -- Any Inbound Met --> AddTarget
    EvalJoin -- Inbound Pending --> WaitDep[Wait for Sibling Branches]
    
    AddTarget --> EnqueueFrontier
    WaitDep --> EnqueueFrontier
```

### 3.1 Step State Checkpointing (Model 284: `EnterpriseWorkflowStepExecution`)
For every executed node, a record is maintained with:
- `executionId`: Scoped to parent workflow execution.
- `stepKey`: Matches the node identifier in the workflow definition DAG.
- `nodeType`: Node category (`trigger`, `action`, `condition`, `delay`, `end`).
- `status`: Canonical step state (`pending`, `running`, `completed`, `failed`, `skipped`, `cancelled`).
- `attemptNumber`: Incremented on retries.
- `inputPayload`: Resolved and interpolated arguments supplied to the node.
- `outputPayload`: Execution results and response payloads.
- `errorMessage`: Captured exception message and stack trace if failed.
- `startedAt` & `completedAt`: Precise microsecond timestamps for duration auditing.

### 3.2 Granular Execution Logs (Model 285: `EnterpriseWorkflowExecutionLog`)
Structured telemetry logged during execution:
- Levels: `debug`, `info`, `warn`, `error`.
- Fields: `executionId`, `stepKey`, `level`, `message`, `metadata`, `createdAt`.

---

## 4. DYNAMIC CONTEXT ACCUMULATION & DATA FLOW

Every workflow run maintains an expanding `contextData` JSON dictionary:
```json
{
  "trigger": {
    "type": "event",
    "event": "lead.created",
    "payload": {
      "leadId": "lead_99812",
      "company": "Acme Global",
      "email": "corp@acme.com",
      "annualRevenue": 1500000
    }
  },
  "steps": {
    "step_score_lead": {
      "status": "completed",
      "data": {
        "score": 85,
        "classification": "HOT"
      }
    },
    "step_create_deal": {
      "status": "completed",
      "data": {
        "dealId": "deal_4412",
        "stage": "discovery",
        "value": 1500000
      }
    }
  },
  "variables": {
    "region": "EMEA",
    "slaHours": 4
  }
}
```

Downstream steps reference previous step outputs using mustache tokens:
- `{{steps.step_score_lead.data.score}}` $\to$ Evaluates to integer `85`.
- `{{trigger.payload.company}}` $\to$ Evaluates to string `"Acme Global"`.
- `{{steps.step_unknown.data.val || 'Default Value'}}` $\to$ Evaluates to `"Default Value"`.

---

## 5. REST APIS & CONTROLLER REFERENCE

Exposed via `EnterpriseWorkflowExecutionController` (`apps/api/src/modules/enterprise-workflows/controllers/enterprise-workflow-execution.controller.ts`):

| Endpoint | Method | Role | Description |
| :--- | :--- | :--- | :--- |
| `/api/enterprise-workflows/executions` | `GET` | Viewer+ | Lists workflow executions with tenant isolation and status filters |
| `/api/enterprise-workflows/executions/:id` | `GET` | Viewer+ | Retrieves full execution details including steps and runtime logs |
| `/api/enterprise-workflows/executions/:id/steps` | `GET` | Viewer+ | Lists step execution records for a specific execution |
| `/api/enterprise-workflows/executions/:id/cancel` | `POST` | Operator+ | Cancels an active or queued execution |
| `/api/enterprise-workflows/executions/:id/pause` | `POST` | Operator+ | Pauses an active execution |
| `/api/enterprise-workflows/executions/:id/resume` | `POST` | Operator+ | Resumes a paused execution |
| `/api/enterprise-workflows/executions/:id/retry` | `POST` | Operator+ | Retries a failed or timed-out execution |
| `/api/enterprise-workflows/executions/metrics/queues` | `GET` | Admin | Returns real-time BullMQ queue depth and processing metrics |
| `/api/enterprise-workflows/executions/recovery/scan` | `POST` | Admin | Triggers recovery scan for abandoned or orphaned executions |

---

## 6. TENANT ISOLATION GUARANTEES

1. **Database Queries:** Every query to `EnterpriseWorkflowExecution`, `EnterpriseWorkflowStepExecution`, `EnterpriseWorkflowExecutionLog`, and `EnterpriseWorkflowAuditLog` explicitly scopes by `organisationId`.
2. **Lock Namespacing:** Concurrency counts and execution locks are isolated per organisation to prevent noisy-neighbour starvation.
3. **Execution Context:** Tenant-specific secrets, credentials, and API connections are never shared across workflow context boundaries.
