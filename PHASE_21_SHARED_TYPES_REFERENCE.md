# FlowReach AI — Phase 21 Shared Types & Contracts Reference
## Enterprise Workflow Automation & Orchestration Engine (Models 276–295)

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Package:** `@flowreach/shared`  
**Location:** `packages/shared/src/`  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** Stage 2 of 14 — Database Schema, Shared Types & Backward-Compatible Foundation  
**Version:** 1.0.0  
**Timestamp:** 2026-11-25T12:15:00+01:00  

---

## 1. Executive Summary

This reference document specifies the shared TypeScript types, constants, interfaces, and runtime validation contracts implemented in `@flowreach/shared` for Phase 21.

These shared artifacts establish a unified, compile-time and runtime type-safe communication bridge across all four tiers of the FlowReach AI monorepo:
1. **Backend Engine (`apps/api`):** NestJS orchestrators, step workers, state machines, and controllers.
2. **Web Application (`apps/web`):** React 18 / Vite canvas builder, node drawers, inspector panes, and analytics dashboards.
3. **Mobile Application (`apps/mobile`):** React Native / Expo operational views, execution telemetry, and mobile approval centres.
4. **Integration Tests (`tests/`):** Graph topological verification, tenant isolation validation, and state machine assertion suites.

---

## 2. Shared File Architecture

All Phase 21 shared artifacts are organized into three dedicated modules within `packages/shared/src/` and exported via the central package entry point:

```
packages/shared/src/
├── constants/
│   └── enterprise-workflow.constants.ts   # Enums, statuses, node archetypes, system bounds
├── types/
│   └── enterprise-workflow.types.ts       # Entity interfaces, node configs, graph models, DAG types
├── validation/
│   └── enterprise-workflow.validation.ts  # Kahn's DAG cycle detection, graph & node schema validators
└── index.ts                               # Unified public re-export barrel
```

---

## 3. Constants & Enums Reference

### 3.1. Workflow Lifecycle Statuses (`ENTERPRISE_WORKFLOW_STATUS`)
Defines the lifecycle state of a workflow definition:
- `draft`: Inactive, under design; cannot be triggered by external events.
- `active`: Production-ready, responding to triggers and schedules.
- `paused`: Temporarily suspended; existing executions finish, new triggers are buffered or ignored.
- `archived`: Read-only, historical preservation; retains executions and audit logs.
- `deprecated`: Active for in-flight tasks, but disallowed for new workflow attachments.

### 3.2. Enterprise Departments (`ENTERPRISE_WORKFLOW_DEPARTMENT`)
Cross-departmental categorization supporting enterprise-wide automation beyond CRM:
- `sales`: Pipeline advancement, deal stage transitions, quote generation.
- `marketing`: Lead nurturing, multi-channel journeys, attribution, webinar sync.
- `support`: Ticket escalations, SLA breaches, sentiment-driven routing.
- `finance`: Invoice collection, payment reminders, billing notifications.
- `hr`: Employee onboarding, hardware provisioning, offboarding checklists.
- `procurement`: Vendor vetting, purchase order approvals, contract reviews.
- `operations`: Incident escalation, facility alerts, supply chain sync.
- `onboarding`: Multi-step client onboarding, compliance document collection.
- `revenue`: Renewal automation, churn risk alerts, expansion workflows.
- `admin`: User provisioning, role assignment, tenant-wide policy enforcement.
- `projects`: Milestone notifications, task assignment, sprint sync.
- `integrations`: Cross-system sync, data warehouse ETL, webhook ingestion.

### 3.3. Workflow Functional Categories (`ENTERPRISE_WORKFLOW_CATEGORY`)
- `general`: General purpose business workflow.
- `approval`: Multi-tier human approval chain.
- `data_sync`: Bi-directional data sync between CRM, ERP, and databases.
- `sla_escalation`: Time-critical ticket/deal escalation pipelines.
- `lifecycle`: User, lead, or account state machine orchestration.
- `reporting`: Automated periodic analytics snapshot generation.

### 3.4. Trigger Types (`WORKFLOW_TRIGGER_TYPE`)
- `event`: Triggered by internal domain event (e.g., `deal.won`, `ticket.created`).
- `schedule`: Triggered by cron or fixed interval timer.
- `webhook`: Triggered by inbound HTTP webhook with signature verification.
- `manual`: Triggered by authorized user from UI or mobile app.
- `metric_threshold`: Triggered when an SLA or business metric breaches a threshold.
- `data_change`: Triggered by change-data-capture (CDC) on specified database entities.
- `subworkflow`: Triggered as a child process of a parent workflow.
- `legacy_automation`: Triggered by Phase 5 legacy automation adapter for backward compatibility.

### 3.5. Node Archetypes (`WORKFLOW_NODE_TYPE`)
FlowReach AI Phase 21 supports 14 enterprise node archetypes:

| Archetype | Identifier | Description | In-Ports | Out-Ports |
| :--- | :--- | :--- | :--- | :--- |
| **Trigger** | `trigger` | Workflow entry point responding to events, schedules, or webhooks. | 0 | 1 |
| **Action** | `action` | Executes an operation in a FlowReach domain or external connector. | 1 | 1 |
| **Condition** | `condition` | Boolean branch evaluating dynamic expressions against context. | 1 | 2 (`true`, `false`) |
| **Switch** | `switch` | Multi-way branch matching an expression against cases with default. | 1 | $\ge 2$ (case keys + `default`) |
| **Delay** | `delay` | Pauses execution for fixed duration or until specific timestamp. | 1 | 1 |
| **Fork** | `fork` | Parallel split executing multiple concurrent outbound branches. | 1 | $\ge 2$ |
| **Join** | `join` | Synchronization barrier waiting for parallel branches (`ALL`, `ANY`, `N_OF_M`). | $\ge 2$ | 1 |
| **Loop** | `loop` | Iteration block (`for_each`, `while`, `count`) with safety limits. | 1 | 2 (`body`, `exit`) |
| **Subworkflow** | `subworkflow` | Invokes child workflow synchronously or asynchronously. | 1 | 1 |
| **Approval** | `approval` | Pauses execution for human review with timeout and auto-escalation. | 1 | 2 (`approved`, `rejected`) |
| **AI Agent** | `ai_agent` | Prompts LLM or executes an autonomous agent tool loop. | 1 | 1 |
| **Transform** | `transform` | Data transformation (JSONata, template, mapping, math). | 1 | 1 |
| **Webhook Out** | `webhook_out` | Outbound HTTP request with retry policy and signing. | 1 | 1 |
| **End** | `end` | Terminal node marking successful workflow completion. | $\ge 1$ | 0 |

### 3.6. Join Policies (`WORKFLOW_JOIN_POLICY`)
- `all`: Waits for all incoming parallel edges to complete before continuing.
- `any`: Continues as soon as the first incoming edge arrives; cancels pending branches.
- `n_of_m`: Continues when a quorum of $N$ incoming branches out of $M$ total branches arrives.

### 3.7. Loop Types (`WORKFLOW_LOOP_TYPE`)
- `for_each`: Iterates over an array in the execution context.
- `while`: Continues looping while condition evaluates to true.
- `count`: Executes fixed number of times based on an integer counter.

### 3.8. Approval Decision Types (`WORKFLOW_APPROVAL_TYPE`)
- `single`: Any single designated approver decision settles the request.
- `unanimous`: All designated approvers must approve.
- `any_majority`: Simple majority approval ($\ge 51\%$) settles the request.
- `quorum`: Configured minimum number of approvals required.

### 3.9. Execution Lifecycle States (`ENTERPRISE_WORKFLOW_EXECUTION_STATUS`)
- `pending`: Queued for execution worker pickup.
- `running`: Actively executing steps in the BullMQ engine.
- `waiting`: Paused awaiting timer, external webhook, or human approval.
- `completed`: Successfully reached an `end` node with all steps concluded.
- `failed`: Terminated due to unhandled step error after retries exhausted.
- `cancelled`: Manually cancelled by user or tenant administrator.
- `timed_out`: Exceeded overall workflow execution SLA timeout.
- `compensating`: Executing LIFO compensation actions to revert side effects (Saga pattern).
- `compensated`: All registered compensation actions successfully executed.

### 3.10. Step Execution States (`ENTERPRISE_WORKFLOW_STEP_STATUS`)
- `pending`, `running`, `completed`, `failed`, `skipped`, `waiting_approval`, `timed_out`, `compensated`.

### 3.11. System Constraints (`WORKFLOW_CONSTRAINTS`)
Guards against resource exhaustion and denial-of-service:
- `MAX_NODES_PER_VERSION`: 200 nodes per workflow snapshot.
- `MAX_EDGES_PER_VERSION`: 400 edges per workflow snapshot.
- `MAX_VARIABLES_PER_WORKFLOW`: 50 state variables.
- `MAX_SUBWORKFLOW_DEPTH`: 5 nested workflow calls.
- `MAX_LOOP_ITERATIONS`: 1,000 iterations per loop node.
- `MAX_EXECUTION_DURATION_HOURS`: 720 hours (30 days maximum duration for long-running workflows).
- `MAX_STEP_RETRIES`: 5 automatic retry attempts per step.
- `DEFAULT_STEP_TIMEOUT_MS`: 30,000 ms (30 seconds).
- `MAX_PAYLOAD_SIZE_BYTES`: 10,485,760 bytes (10 MB).

---

## 4. Entity Interfaces (Models 276–295)

The shared package provides strictly-typed interfaces representing all 20 Phase 21 Prisma models:

1. `IEnterpriseWorkflow`: Workflow root entity with multi-tenant context, department, category, SLA config, and backward-compatible `legacyWorkflowId`.
2. `IEnterpriseWorkflowVersion`: Immutable semantic version definition with full graph snapshot JSON and publish metadata.
3. `IEnterpriseWorkflowNode`: Normalized node model for relational querying, UI coordinates, archetype, and JSON config.
4. `IEnterpriseWorkflowEdge`: Normalized edge model connecting source/target nodes and ports with optional transition conditions.
5. `IEnterpriseWorkflowTrigger`: Trigger configuration, event names, webhook URLs, and replay idempotency settings.
6. `IEnterpriseWorkflowSchedule`: Cron expressions, timezone-aware schedules, and next run calculation.
7. `IEnterpriseWorkflowVariable`: Typed workflow variables (`string`, `number`, `boolean`, `json`, `secret`) with validation regex/schemas.
8. `IEnterpriseWorkflowExecution`: Execution instance tracking overall state, trigger source, payload, context data, error details, and backward-compatible `legacyExecutionId`.
9. `IEnterpriseWorkflowStepExecution`: Detailed per-step execution audit, inputs, outputs, execution duration, and retry attempts.
10. `IEnterpriseWorkflowExecutionLog`: Structured log stream (`debug`, `info`, `warn`, `error`) indexed by execution and tenant.
11. `IEnterpriseWorkflowApprovalRequest`: Human approval request with multi-channel routing (email, web, mobile, Telegram), escalation timeouts, and backward-compatible `legacyApprovalId`.
12. `IEnterpriseWorkflowApprovalDecision`: Individual approver decision records with signatures, comments, and client metadata.
13. `IEnterpriseWorkflowTemplate`: Curated and tenant-specific workflow templates across departments with complexity indicators.
14. `IEnterpriseWorkflowConnector`: External/internal connectors with authentication configs and link to Phase 16 `integrationAccountId`.
15. `IEnterpriseWorkflowSlaPolicy`: SLA thresholds, target execution times, escalation steps, and business hour calendars.
16. `IEnterpriseWorkflowSlaViolation`: Tracked SLA breaches, breach durations, escalation statuses, and notifications sent.
17. `IEnterpriseWorkflowAiInsight`: AI-driven optimization recommendations (bottlenecks, error rate reductions, suggested parallelism).
18. `IEnterpriseWorkflowCompensationAction`: Saga pattern rollback registrations for forward actions, executed in reverse LIFO order.
19. `IEnterpriseWorkflowQuota`: Multi-tenant rate limits, concurrent execution caps, monthly usage counters, and soft/hard limits.
20. `IEnterpriseWorkflowAuditLog`: Tamper-evident immutable audit trail of all definition, state, and permission modifications.

---

## 5. Graph and Node Configuration Types

### 5.1. Graph Snapshot Model
```typescript
export interface IEnterpriseWorkflowGraphSnapshot {
  nodes: IEnterpriseWorkflowNodeDefinition[];
  edges: IEnterpriseWorkflowEdgeDefinition[];
  viewport?: { x: number; y: number; zoom: number };
}
```

### 5.2. Node Port Contract
Every node exposes typed input and output ports:
```typescript
export interface IWorkflowPortDefinition {
  id: string;
  name: string;
  type: 'main' | 'true' | 'false' | 'case' | 'default' | 'body' | 'exit' | 'approved' | 'rejected' | 'error';
  dataType?: string;
  description?: string;
}
```

### 5.3. Archetype Configuration Payloads
Each of the 14 archetypes possesses an explicit, strongly-typed configuration interface:
- `IActionNodeConfig`: Target service/domain, operation, inputs mapping, output variable.
- `IConditionNodeConfig`: Left expression, operator (`equals`, `gt`, `contains`, etc.), right expression, combinator (`AND`, `OR`).
- `ISwitchNodeConfig`: Discriminator expression, cases array (value, label, targetPortId), defaultPortId.
- `IDelayNodeConfig`: Delay type (`fixed_duration`, `until_time`), seconds or ISO timestamp expression.
- `IForkNodeConfig`: Target branch names and IDs.
- `IJoinNodeConfig`: Join policy (`ALL`, `ANY`, `N_OF_M`), expectedBranchCount, timeoutMs.
- `ILoopNodeConfig`: Loop type (`for_each`, `while`, `count`), iterator variable, max iterations safeguard.
- `ISubworkflowNodeConfig`: Target subworkflow ID or version ID, synchronous vs. asynchronous execution, input mappings.
- `IApprovalNodeConfig`: Approval type (`single`, `unanimous`, etc.), approver user IDs, role IDs, escalation timeout hours.
- `IAiAgentNodeConfig`: Model identifier, system prompt, temperature, tools enabled, structured output JSON schema.
- `ITransformNodeConfig`: Engine (`jsonata`, `mapping`, `template`), transformation expression or mapping table.
- `IWebhookOutNodeConfig`: HTTP method, target URL expression, headers, body template, retry policy.

---

## 6. Runtime Validation APIs

The `@flowreach/shared` validation module exports three pure runtime validation functions:

### 6.1. `validateEnterpriseWorkflowGraph(graph: IEnterpriseWorkflowGraphSnapshot): IValidationResult`
Validates visual workflow DAG snapshots:
1. **Node & Edge Bounds:** Verifies node count $\in [1, 200]$ and edge count $\le 400$.
2. **Boundary Nodes:** Enforces presence of at least one `trigger` node and at least one `end` node.
3. **Key Uniqueness:** Validates that all node keys and edge keys are distinct.
4. **Referential Integrity:** Verifies that all edges reference valid, existing source and target nodes.
5. **DAG Cycle Detection (Kahn's Algorithm):** Computes in-degrees for all nodes; iteratively removes 0-in-degree nodes; detects cycles if any nodes remain unprocessed ($O(V + E)$ time complexity).
6. **Orphan Node Detection:** Emits validation warnings for nodes disconnected from the graph (0 in-degree and 0 out-degree in multi-node workflows).

### 6.2. `validateNodeConfiguration(node: IEnterpriseWorkflowNodeDefinition): IValidationResult`
Enforces archetype-specific configuration schemas:
- Validates that `action` nodes define `service` and `operation`.
- Validates that `condition` nodes specify a condition expression or structured rule.
- Validates that `switch` nodes specify expression and at least 2 cases.
- Validates that `delay` nodes specify duration seconds or target time.
- Validates that `subworkflow` nodes define target `subworkflowId`.
- Validates that `approval` nodes define approver roles or user lists.
- Validates that `webhook_out` nodes provide a valid URL string or expression.

### 6.3. `validateVariableDefinition(variable: IEnterpriseWorkflowVariableDefinition): IValidationResult`
Enforces variable name conventions (alphanumeric/underscore starting with letter) and verifies that variable values conform to declared data types (`string`, `number`, `boolean`, `json`, `secret`).

---

## 7. Backward-Compatibility Guarantees

The shared contracts maintain 100% non-breaking backward compatibility with Phase 5 CRM automation:
- **Phase 5 Entities:** `AutomationWorkflow`, `AutomationWorkflowVersion`, `AutomationExecution`, and `AutomationApproval` interfaces in `@flowreach/shared` remain completely untouched and active.
- **Controlled Bridging:** Phase 21 entities link to Phase 5 entities via optional foreign-key fields (`legacyWorkflowId`, `legacyExecutionId`, `legacyApprovalId`).
- **No Overlapping Enums:** Phase 21 constants use distinct, namespaced identifiers (`ENTERPRISE_WORKFLOW_*`, `WORKFLOW_NODE_TYPE`) preventing type collision with legacy types.

---

## 8. Verification & Compilation Status

- **TypeScript Compilation:** Clean compilation via `npm run build --workspace=@flowreach/shared`.
- **Distribution Output:** Built to `packages/shared/dist/` with accompanying `.d.ts` declaration files and source maps.
- **Automated Tests:** 13 Phase 21 graph validation, cycle detection, and type constraint tests passing in `tests/integration/enterprise-workflow-schema-types.spec.ts`.
