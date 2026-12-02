# FlowReach AI — Phase 21 Node Registry Reference
## Enterprise Workflow Automation & Orchestration Engine
### Canonical 14 Node Archetypes & Visual Studio Specifications

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Service:** `EnterpriseWorkflowNodeRegistryService`  
**Location:** `apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-node-registry.service.ts`  
**Shared Constants:** `@flowreach/shared/constants/enterprise-workflow.constants.ts`  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** Stage 3 of 14 — Enterprise Workflow Definition, Versioning & Visual Builder Backend  
**Version:** 1.0.0  
**Timestamp:** 2026-11-25T14:35:00+01:00  

---

## 1. Executive Summary

This reference document provides the definitive specification for the **Canonical Node Type Registry** in FlowReach AI Phase 21.

The registry serves as the authoritative contract consumed by:
1. **Backend Validation Services:** Enforcing required configuration fields, port compatibility, and loop bounds.
2. **Visual Workflow Studio (React/Vite):** Dynamically populating the node drawer, rendering typed input/output connection handles, and generating schema-driven property inspector panels.
3. **Mobile Telemetry Views (React Native/Expo):** Rendering archetype-specific status chips and icons.

---

## 2. Canonical Archetypes & Compatibility Alias Mapping

The FlowReach AI workflow engine supports **14 canonical node archetypes**. To ensure seamless compatibility with earlier specification drafts without introducing duplicate database representations, compatibility aliases are resolved to their canonical counterparts at the registry boundary:

| Canonical Identifier | Display Name | Category | Compatibility Aliases | Requires Human Approval | Publication Eligible |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `trigger` | Workflow Trigger | `triggers` | None | No | Yes |
| `action` | Domain Action | `actions` | None | No | Yes |
| `condition` | Boolean Condition | `logic` | None | No | Yes |
| `switch` | Multi-Way Switch | `logic` | None | No | Yes |
| `fork` | Parallel Fork | `logic` | None | No | Yes |
| `join` | Synchronization Join | `logic` | None | No | Yes |
| `delay` | Timer / Delay | `logic` | None | No | Yes |
| `approval` | Human Approval Request | `governance` | None | **Yes** | Yes |
| `loop` | Bounded Loop | `logic` | None | No | Yes |
| `transform` | Data Transformation | `actions` | None | No | Yes |
| `ai` | AI Agent / LLM Synthesis | `actions` | `ai_agent` | No | Yes |
| `webhook` | Outbound Webhook | `integration`| `webhook_out` | No | Yes |
| `sub_workflow` | Subworkflow Invocation | `logic` | `subworkflow` | No | Yes |
| `end` | Terminal End Node | `terminal` | None | No | Yes |

---

## 3. Detailed Archetype Specifications

### 3.1. `trigger` (Workflow Trigger)
- **Description:** Workflow entry point responding to events, schedules, or inbound webhooks.
- **Input Ports:** None (0) — Triggers cannot have incoming execution edges.
- **Output Ports:**
  - `default` (`main`): Emitted when trigger fires.
- **Configuration Properties:**
  - `triggerType` (`string`, required): `'event' | 'schedule' | 'webhook' | 'manual' | 'metric_threshold' | 'data_change' | 'subworkflow' | 'legacy_automation'`
  - `eventName` (`string`, optional): e.g., `'crm.deal.won'`, `'support.ticket.p1'`
  - `filterExpression` (`string`, optional): AST expression filter
  - `cronExpression` (`string`, optional): Quartz/cron syntax
  - `timezone` (`string`, optional, default `'UTC'`)
  - `debounceWindowMs` (`number`, optional, min 0)

### 3.2. `action` (Domain Action)
- **Description:** Executes operations across FlowReach domain adapters (CRM, Sales, Marketing, Support, Finance, HR).
- **Input Ports:**
  - `default` (`main`): Triggers action execution.
- **Output Ports:**
  - `default` (`main`): Emitted upon successful action completion.
  - `error` (`error`): Emitted when action fails after retries exhausted.
- **Configuration Properties:**
  - `domainAdapter` (`string`, required): `'crm' | 'sales' | 'marketing' | 'support' | 'finance' | 'hr' | 'operations' | 'custom_api'`
  - `actionName` (`string`, required): e.g., `'create_invoice'`, `'escalate_ticket'`, `'send_sms'`
  - `params` (`object`, optional): Action invocation arguments
  - `isCompensatable` (`boolean`, optional, default `false`)
  - `compensationHandler` (`string`, optional): Saga rollback handler name

### 3.3. `condition` (Boolean Condition)
- **Description:** Evaluates dynamic boolean rules against workflow context.
- **Input Ports:**
  - `default` (`main`): Initiates condition evaluation.
- **Output Ports:**
  - `true` (`true`): Followed when expression evaluates to true.
  - `false` (`false`): Followed when expression evaluates to false.
- **Configuration Properties:**
  - `expression` (`string`, required): e.g., `'context.deal.amount > 50000 && context.deal.stage === "won"'`

### 3.4. `switch` (Multi-Way Switch)
- **Description:** Matches an expression against configured cases with a fallback default branch.
- **Input Ports:**
  - `default` (`main`): Initiates switch evaluation.
- **Output Ports:**
  - Dynamic case ports (`caseKey`) + `default` (`default` fallback).
- **Configuration Properties:**
  - `expression` (`string`, required): Discriminator evaluation expression
  - `cases` (`array`, required, min 2): Array of `{ caseKey, matchValue, targetPort }`
  - `defaultPort` (`string`, default `'default'`)

### 3.5. `fork` (Parallel Fork)
- **Description:** Splits execution into multiple concurrent parallel branches.
- **Input Ports:**
  - `default` (`main`): Initiates fork split.
- **Output Ports:**
  - Multiple branch ports (`branchKeys`).
- **Configuration Properties:**
  - `branchKeys` (`array of string`, required, min 2): Names of parallel branches.

### 3.6. `join` (Synchronization Join)
- **Description:** Synchronization barrier waiting for parallel branches.
- **Input Ports:**
  - Multiple incoming branch ports.
- **Output Ports:**
  - `default` (`main`): Emitted when join policy is satisfied.
- **Configuration Properties:**
  - `joinPolicy` (`string`, required): `'all' | 'any' | 'n_of_m'`
  - `requiredCount` (`number`, optional): Minimum branches needed for `'n_of_m'`
  - `timeoutSeconds` (`number`, optional): Barrier wait timeout

### 3.7. `delay` (Timer / Delay)
- **Description:** Pauses workflow execution for a fixed duration or until an absolute timestamp.
- **Input Ports:**
  - `default` (`main`): Starts delay.
- **Output Ports:**
  - `default` (`main`): Emitted upon timer expiration.
- **Configuration Properties:**
  - `delayType` (`string`, required): `'relative' | 'absolute'`
  - `durationSeconds` (`number`, optional, min 1)
  - `resumeAtTimestamp` (`string`, optional): ISO 8601 timestamp string

### 3.8. `approval` (Human Approval Request)
- **Description:** Pauses execution for human review via Web, Mobile, or Telegram.
- **Input Ports:**
  - `default` (`main`): Generates human approval request.
- **Output Ports:**
  - `approved` (`approved`): Followed when decision is Approved.
  - `rejected` (`rejected`): Followed when decision is Rejected.
  - `timeout` (`timeout`): Followed when SLA escalation triggers.
- **Configuration Properties:**
  - `approvalTitle` (`string`, required)
  - `approvalDescription` (`string`, optional)
  - `requiredRole` (`string`, required): e.g., `'manager'`, `'director'`, `'cfo'`
  - `approvalType` (`string`, optional): `'single' | 'multi_sequential' | 'multi_parallel' | 'four_eyes'`
  - `minimumApprovals` (`number`, optional, min 1)
  - `expiresAfterMinutes` (`number`, optional)
  - `escalationAction` (`string`, optional): `'auto_reject' | 'auto_approve' | 'escalate_manager' | 'alert_admin'`

### 3.9. `loop` (Bounded Loop)
- **Description:** Iterates over arrays with strict execution boundaries.
- **Input Ports:**
  - `default` (`main`): Enters loop.
- **Output Ports:**
  - `body` (`body`): Executed once per item.
  - `exit` (`exit`): Followed when all iterations complete or break is called.
- **Configuration Properties:**
  - `arrayExpression` (`string`, required): Array reference in context
  - `itemAlias` (`string`, optional, default `'item'`)
  - `concurrencyLimit` (`number`, optional, default 1, max 20)
  - `maxIterations` (`number`, required, min 1, max 1000): Enforced safety ceiling

### 3.10. `transform` (Data Transformation)
- **Description:** Reshapes, maps, or projects context JSON variables.
- **Input Ports:**
  - `default` (`main`): Initiates transformation.
- **Output Ports:**
  - `default` (`main`): Emitted on transformation success.
- **Configuration Properties:**
  - `mappingRules` (`object`, required): Key-value projection dictionary
  - `targetVariable` (`string`, optional): Context variable name to assign result

### 3.11. `ai` (AI Agent / LLM Synthesis)
- **Description:** Generates intelligent summaries, classifications, or agent decisions via LLMs.
- **Input Ports:**
  - `default` (`main`): Prompts AI model.
- **Output Ports:**
  - `default` (`main`): Emitted on completion with response payload.
  - `error` (`error`): Emitted on LLM/API error.
- **Configuration Properties:**
  - `promptTemplate` (`string`, required): Mustache/liquid prompt template
  - `model` (`string`, optional, default `'gpt-4o'`)
  - `temperature` (`number`, optional, default 0.7, min 0, max 2)
  - `maxTokens` (`number`, optional, min 1, max 8192)
  - `targetVariable` (`string`, optional)
  - `outputFormat` (`string`, optional): `'json' | 'text'`

### 3.12. `webhook` (Outbound Webhook)
- **Description:** Dispatches authenticated HTTP requests to external systems.
- **Input Ports:**
  - `default` (`main`): Dispatches HTTP call.
- **Output Ports:**
  - `default` (`main`): Emitted on 2xx response.
  - `error` (`error`): Emitted on 4xx/5xx failure.
- **Configuration Properties:**
  - `url` (`string`, required): Target endpoint URL
  - `method` (`string`, required): `'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'`
  - `headers` (`object`, optional)
  - `bodyTemplate` (`any`, optional)
  - `timeoutMs` (`number`, optional, default 10000, max 60000)
  - `authConnectorId` (`string`, optional): Linked `EnterpriseWorkflowConnector` ID

### 3.13. `sub_workflow` (Subworkflow Invocation)
- **Description:** Invokes a child workflow synchronously or asynchronously.
- **Input Ports:**
  - `default` (`main`): Invokes child workflow.
- **Output Ports:**
  - `default` (`main`): Emitted when child completes.
  - `error` (`error`): Emitted if child workflow fails.
- **Configuration Properties:**
  - `subWorkflowId` (`string`, required): Target workflow UUID
  - `version` (`number`, optional): Pinned version (or active if omitted)
  - `inputMappings` (`object`, optional)
  - `waitForCompletion` (`boolean`, optional, default `true`)
  - `targetVariable` (`string`, optional)

### 3.14. `end` (Terminal End Node)
- **Description:** Concludes workflow execution and records final outcome.
- **Input Ports:**
  - `default` (`main`): Concludes workflow.
- **Output Ports:** None (0) — Terminal nodes have zero outgoing edges.
- **Configuration Properties:**
  - `returnPayloadExpression` (`string`, optional)
  - `executionStatus` (`string`, optional, default `'completed'`): `'completed' | 'cancelled'`

---

## 4. REST API Endpoints

The node registry is accessible via two dedicated REST endpoints:
1. `GET /api/v1/enterprise-workflows/node-types`: Lists full metadata, port definitions, and configuration schemas for all 14 archetypes.
2. `GET /api/v1/enterprise-workflows/node-types/:type`: Retrieves specification for a single archetype (accepts canonical identifiers or aliases like `ai_agent`).
