# FLOWREACH AI — ENTERPRISE ACTION EXECUTION FRAMEWORK
## Unified Node Execution, Parameter Resolution, Retries & State Checkpointing

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 5 — Action Execution Framework & Domain Adapters  
**Package:** `@flowreach/api` & `@flowreach/shared`  
**Database Models:** Model 283 (`EnterpriseWorkflowExecution`), Model 284 (`EnterpriseWorkflowStepExecution`), Model 285 (`EnterpriseWorkflowExecutionLog`), Model 293 (`EnterpriseWorkflowCompensationAction`)  

---

## 1. EXECUTIVE SUMMARY

The **Enterprise Action Execution Framework** provides the unified runtime subsystem responsible for executing business operations across all FlowReach AI modules and external SaaS systems. Designed as a zero-trust, stateless execution pipeline, the framework orchestrates:
- **Dynamic Parameter Interpolation:** Transforming abstract template expressions (`{{trigger.deal.amount}}`, `{{steps.checkRisk.score}}`) into typed runtime payloads.
- **Pre-Flight Schema Validation:** Verifying mandatory parameters against canonical domain adapter action schemas prior to dispatch.
- **Configurable Fault Tolerance:** Enforcing retry policies with exponential backoff and jitter, preventing cascading microservice failures.
- **Distributed State Checkpointing:** Recording node start, duration, input/output data, and telemetry logs into PostgreSQL models 284 and 285.
- **Saga Compensation Registration:** Automatically enrolling reversible operations into Model 293 for LIFO rollback on unhandled failures.

```
       +-------------------------------------------------------+
       |             Workflow Execution Context                |
       |  { trigger: {...}, steps: {...}, variables: {...} }   |
       +-------------------------------------------------------+
                                   |
                                   v
       +-------------------------------------------------------+
       |      EnterpriseWorkflowInterpolationService           |
       |  - Mustache Token Extraction & Resolution             |
       |  - Type Preservation (Numbers, Booleans, Objects)     |
       +-------------------------------------------------------+
                                   |
                                   v
       +-------------------------------------------------------+
       |         Step Tracker: startStep() Checkpoint          |
       |      (EnterpriseWorkflowStepExecution Model 284)      |
       +-------------------------------------------------------+
                                   |
                     +-------------+-------------+
                     | Execution Loop with Retry |
                     +-------------+-------------+
                                   |
                                   v
       +-------------------------------------------------------+
       |             Target Domain Adapter Invocation          |
       |   (CRM / Sales / Marketing / Finance / Support / etc) |
       +-------------------------------------------------------+
                     |                           |
            (Success) v                 (Failure) v
       +-----------------------+     +-------------------------+
       | completeStep()        |     | failStep() or Retry     |
       | - Save outputData     |     | - Backoff: Rate * 2^att |
       | - Register Saga       |     | - Record Error Log      |
       | - Update contextData  |     | - Trigger Compensation  |
       +-----------------------+     +-------------------------+
```

---

## 2. CORE ARCHITECTURAL COMPONENTS

### 2.1 Action Runner Service (`EnterpriseWorkflowActionRunnerService`)
The central orchestrator in `apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-action-runner.service.ts` coordinates each node execution:
1. Resolves the requested `domainAdapter` and `actionName` from top-level node properties or node configuration.
2. Invokes `EnterpriseWorkflowInterpolationService` to transform template strings into typed runtime values.
3. Validates mandatory parameters against the target action's schema.
4. Initializes a step checkpoint in `EnterpriseWorkflowStepExecution` with status `running`.
5. Wraps adapter invocation with timeout protection (`Promise.race` with `timeoutSeconds`).
6. Executes with retry policies:
   $$\text{Backoff Interval} = \min\left(\text{initialIntervalMs} \cdot (\text{backoffRate})^{\text{attempt} - 1}, \text{maxIntervalMs}\right)$$
7. Finalizes step telemetry, appends structured logs to `EnterpriseWorkflowExecutionLog`, and merges the output into `EnterpriseWorkflowExecution.contextData`.
8. Enrolls reversible actions in `EnterpriseWorkflowCompensationAction`.

### 2.2 Dynamic Parameter Interpolation (`EnterpriseWorkflowInterpolationService`)
Located in `apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-interpolation.service.ts`:
- **Preserves Native Types:** If a string is solely a token (e.g., `"{{trigger.deal.amount}}"`), it resolves to the primitive number `85000` or boolean `true` rather than converting to a string.
- **Substring Substitution:** If surrounded by prose (e.g., `"Order {{trigger.orderId}} is confirmed"`), it replaces tokens cleanly.
- **Nested Traversal:** Recursively handles nested dictionaries, arrays, and objects.
- **Array Indexing:** Supports bracket (`contacts[0].email`) and dot (`contacts.0.email`) indexing.
- **Fallback Syntax:** Supports conditional defaults (e.g., `{{trigger.email || "support@flowreach.ai"}}`).

### 2.3 Step Execution Telemetry & Checkpointing (`EnterpriseWorkflowStepTrackerService`)
Located in `apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-step-tracker.service.ts`:
- Manages Prisma Model 284 (`EnterpriseWorkflowStepExecution`) and Model 285 (`EnterpriseWorkflowExecutionLog`).
- Records:
  - `status`: `'pending' | 'running' | 'completed' | 'failed' | 'skipped' | 'waiting'`
  - `attemptNumber`: Incremented on each retry.
  - `inputData`: Full interpolated payload passed to adapter.
  - `outputData`: Serialized JSON payload returned by adapter.
  - `durationMs`: Wall-clock execution time in milliseconds.
  - `logs`: Granular log traces (`debug`, `info`, `warn`, `error`).

---

## 3. LIVE ACTION TESTING & REST APIS

To support visual canvas design and interactive node testing, dedicated REST endpoints allow tenants to verify action nodes without triggering end-to-end execution:

| Method | Endpoint | Description | Guard |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/enterprise-workflows/actions/adapters` | Discovers all registered domain adapters and action definitions | JWT + Tenant |
| `GET` | `/api/v1/enterprise-workflows/actions/adapters/:adapterKey` | Retrieves metadata and parameter schemas for a domain adapter | JWT + Tenant |
| `POST` | `/api/v1/enterprise-workflows/actions/test-run` | Executes an isolated test run of an action with sample context data | JWT + Tenant |
| `GET` | `/api/v1/enterprise-workflows/executions/:id/compensations` | Lists registered compensation rollback actions for an execution | JWT + Tenant |
| `POST` | `/api/v1/enterprise-workflows/executions/:id/compensate` | Triggers LIFO Saga compensation rollback for an execution | JWT + Tenant |

---

## 4. MULTI-TENANT ISOLATION AND SECURITY

- **Organisation Scoping:** Every execution and step checkpoint is strictly scoped by `organisationId`.
- **Cross-Tenant Rollback Prevention:** A tenant cannot query or trigger Saga compensation rollbacks for another tenant's executions.
- **SSRF Protection:** External HTTP requests executed via the `custom_api` adapter block link-local AWS metadata (`169.254.169.254`), loopback addresses (`127.0.0.1`, `localhost`), and reserved cloud metadata services.
