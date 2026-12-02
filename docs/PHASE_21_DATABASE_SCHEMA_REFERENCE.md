# FLOWREACH AI — PHASE 21 DATABASE SCHEMA REFERENCE
## Enterprise Workflow Automation Models (Models 276–295) — Field Specifications, Foreign Keys & Indexes

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 2 — Database Schema, Shared Types & Backward-Compatible Foundation  
**ORM:** Prisma 5.22.0  
**Database:** PostgreSQL 15+  
**Status:** IMPLEMENTED & VALIDATED  

---

## 1. ARCHITECTURAL OVERVIEW

Phase 21 introduces twenty (20) new database models designated as **Models 276–295** in `apps/api/prisma/schema.prisma`. 

These models form the relational backbone of the enterprise workflow engine while maintaining full backward compatibility with Phase 5 CRM automation models (`AutomationWorkflow`, `AutomationExecution`, `AutomationApproval`) and Phase 16 integrations (`EnterpriseIntegrationAccount`).

---

## 2. DETAILED MODEL SPECIFICATIONS (MODELS 276–295)

### 276. `EnterpriseWorkflow` (`enterprise_workflows`)
Root definition entity for enterprise business processes spanning 12 business domains.
- `id` (String, UUID, PK): Unique workflow identifier.
- `organisationId` (String, FK $\rightarrow$ `organisations.id`, Cascade): Tenant isolation boundary.
- `name` (String): Business process title.
- `description` (String?, Text): Detailed functional description.
- `department` (String): Department classification (`sales`, `marketing`, `support`, `finance`, `hr`, `procurement`, `operations`, `onboarding`, `revenue`, `admin`, `projects`, `integrations`).
- `category` (String, Default: `'general'`): Classification (`approval`, `data_sync`, `sla_escalation`, `lifecycle`, `reporting`).
- `status` (String, Default: `'draft'`): Lifecycle state (`draft`, `active`, `paused`, `archived`, `deprecated`).
- `activeVersion` (Int, Default: 1): Currently published active version number.
- `isLocked` (Boolean, Default: false): Prevents concurrent editing by multiple architects.
- `lockedByUserId` (String?): User currently holding the canvas lock.
- `tags` (Json, Default: `'[]'`): Searchable tags for categorization.
- `slaPolicyId` (String?, FK $\rightarrow$ `enterprise_workflow_sla_policies.id`, SetNull): Bound execution timing SLA.
- `legacyWorkflowId` (String?, FK $\rightarrow$ `automation_workflows.id`, SetNull): Controlled backward-compatibility link to Phase 5 CRM workflows.
- `createdById` (String, FK $\rightarrow$ `users.id`, Restrict): Architect who created the workflow.
- `updatedById` (String?): Last editor.
- `createdAt`, `updatedAt` (DateTime): Audit timestamps.
- **Indexes:** `@@index([organisationId, status])`, `@@index([organisationId, department])`, `@@index([createdById])`, `@@index([legacyWorkflowId])`.

### 277. `EnterpriseWorkflowVersion` (`enterprise_workflow_versions`)
Immutable published DAG snapshots ensuring past executions run against exact version definitions.
- `id` (String, UUID, PK): Unique version identifier.
- `workflowId` (String, FK $\rightarrow$ `enterprise_workflows.id`, Cascade): Parent workflow.
- `organisationId` (String): Tenant identifier for composite queries.
- `version` (Int): Monotonically increasing version integer ($1, 2, 3\dots$).
- `definitionHash` (String): SHA-256 cryptographic digest of the node and edge graph.
- `changeSummary` (String?): Release notes describing modifications from previous version.
- `canvasViewport` (Json, Default: `'{"x":0,"y":0,"zoom":1}'`): Visual studio coordinates and zoom factor.
- `isPublished` (Boolean, Default: false): Gating flag separating working draft from production.
- `publishedAt` (DateTime?): Timestamp of publication.
- `publishedByUserId` (String?): User who certified and published the version.
- `createdAt` (DateTime): Creation timestamp.
- **Constraints & Indexes:** `@@unique([workflowId, version])`, `@@index([organisationId, isPublished])`.

### 278. `EnterpriseWorkflowNode` (`enterprise_workflow_nodes`)
Discrete nodes in the visual DAG graph.
- `id` (String, UUID, PK): Node record identifier.
- `versionId` (String, FK $\rightarrow$ `enterprise_workflow_versions.id`, Cascade): Owning version.
- `nodeKey` (String): Human-readable unique key within version (e.g. `'node_trigger_1'`).
- `nodeType` (String): One of the 14 archetypes (`trigger`, `action`, `condition`, `switch`, `fork`, `join`, `delay`, `approval`, `loop`, `transform`, `ai`, `webhook`, `sub_workflow`, `end`).
- `label` (String): Display label on visual canvas.
- `description` (String?): Optional subtitle.
- `positionX`, `positionY` (Float): Visual canvas 2D coordinates.
- `domainAdapter` (String?): Target domain service for action nodes (`sales`, `finance`, `marketing_journey`, `support`, etc.).
- `actionName` (String?): Target function within adapter (`create_invoice`, `enroll_recipient`).
- `config` (Json, Default: `'{}'`): Archetype-specific configuration payload.
- `inputSchema`, `outputSchema` (Json, Default: `'{}'`): JSON schema contracts.
- `retryPolicy` (Json, Default: `'{"maxAttempts":3,"backoff":"exponential"}'`): Retry policy.
- `timeoutSeconds` (Int, Default: 300): Execution timeout ceiling.
- `isCompensation` (Boolean, Default: false): Marks node as a Saga rollback compensation action.
- **Constraints & Indexes:** `@@unique([versionId, nodeKey])`, `@@index([versionId, nodeType])`.

### 279. `EnterpriseWorkflowEdge` (`enterprise_workflow_edges`)
Directed connections between nodes with port bindings and condition expressions.
- `id` (String, UUID, PK): Edge record identifier.
- `versionId` (String, FK $\rightarrow$ `enterprise_workflow_versions.id`, Cascade): Owning version.
- `edgeKey` (String): Unique key within version (e.g. `'edge_1_to_2'`).
- `sourceNodeKey` (String): Originating node.
- `targetNodeKey` (String): Destination node.
- `sourcePort` (String, Default: `'default'`): Originating port handle (`default`, `true`, `false`, `branch_a`, etc.).
- `targetPort` (String, Default: `'default'`): Destination port handle.
- `conditionExpression` (String?, Text): Optional AST expression filter.
- `label` (String?): Visual edge annotation.
- **Constraints & Indexes:** `@@unique([versionId, edgeKey])`, `@@index([versionId, sourceNodeKey])`, `@@index([versionId, targetNodeKey])`.

### 280. `EnterpriseWorkflowTrigger` (`enterprise_workflow_triggers`)
Configured event, webhook, and schedule trigger bindings.
- `id` (String, UUID, PK): Trigger identifier.
- `workflowId` (String, FK $\rightarrow$ `enterprise_workflows.id`, Cascade): Owning workflow.
- `organisationId` (String): Tenant identifier.
- `triggerType` (String): `domain_event`, `webhook`, `schedule`, `manual`, `threshold`.
- `eventName` (String?): Subscribed event name (`crm.deal.won`, `support.ticket.p1`).
- `filterExpression` (String?, Text): Optional AST payload filter.
- `webhookToken` (String?, Unique): Cryptographic random token for public webhook URL.
- `webhookSecret` (String?): Pre-shared HMAC-SHA256 signature secret.
- `debounceWindowMs` (Int, Default: 0): Sliding debounce window in milliseconds.
- `isActive` (Boolean, Default: true): Enables or pauses trigger.
- `createdAt` (DateTime): Timestamp.
- **Indexes:** `@@index([organisationId, eventName])`, `@@index([webhookToken])`.

### 281. `EnterpriseWorkflowSchedule` (`enterprise_workflow_schedules`)
Recurring cron and calendar execution timers.
- `id` (String, UUID, PK): Schedule identifier.
- `workflowId` (String, FK $\rightarrow$ `enterprise_workflows.id`, Cascade): Owning workflow.
- `organisationId` (String): Tenant identifier.
- `cronExpression` (String): Standard 5-field cron syntax (e.g. `'0 9 * * 1-5'`).
- `timezone` (String, Default: `'UTC'`): Execution timezone.
- `startTime`, `endTime` (DateTime?): Validity boundaries.
- `nextRunAt`, `lastRunAt` (DateTime?): Execution tracker timestamps.
- `isActive` (Boolean, Default: true): Enablement toggle.
- `createdAt` (DateTime): Timestamp.
- **Indexes:** `@@index([organisationId, isActive, nextRunAt])`.

### 282. `EnterpriseWorkflowVariable` (`enterprise_workflow_variables`)
Scoped, typed execution state variables with optional encryption.
- `id` (String, UUID, PK): Variable identifier.
- `workflowId` (String, FK $\rightarrow$ `enterprise_workflows.id`, Cascade): Owning workflow.
- `organisationId` (String): Tenant identifier.
- `variableKey` (String): Variable identifier name (e.g. `'maxDiscountPercent'`).
- `dataType` (String): Data type (`string`, `number`, `boolean`, `json`, `secret`).
- `defaultValue` (String?, Text): Default value.
- `isEncrypted` (Boolean, Default: false): Indicates AES-256 encrypted storage.
- `isRequired` (Boolean, Default: false): Mandatory input flag.
- `description` (String?): Description.
- **Constraints:** `@@unique([workflowId, variableKey])`.

### 283. `EnterpriseWorkflowExecution` (`enterprise_workflow_executions`)
Stateful process instances tracking active run states and context data.
- `id` (String, UUID, PK): Execution run identifier.
- `workflowId` (String, FK $\rightarrow$ `enterprise_workflows.id`, Cascade): Parent workflow.
- `versionId` (String, FK $\rightarrow$ `enterprise_workflow_versions.id`, Restrict): Exact version executed.
- `organisationId` (String): Tenant identifier.
- `correlationId` (String, Default: UUID): Distributed trace identifier.
- `idempotencyKey` (String?, Unique): Deduplication key preventing duplicate executions.
- `status` (String, Default: `'pending'`): `pending`, `running`, `waiting_approval`, `waiting_timer`, `completed`, `failed`, `cancelled`, `compensated`.
- `triggerType` (String): Type of trigger that started the run.
- `triggerPayload` (Json, Default: `'{}'`): Inbound payload snapshot.
- `contextData` (Json, Default: `'{}'`): Dynamic execution state variable store.
- `currentNodeKeys` (Json, Default: `'[]'`): Currently active node keys (supports parallel branches).
- `legacyExecutionId` (String?, FK $\rightarrow$ `automation_executions.id`, SetNull): Link to Phase 5 execution.
- `startedAt`, `completedAt` (DateTime?): Timing timestamps.
- `durationMs` (Int, Default: 0): Total run time in milliseconds.
- `errorMessage`, `errorStack` (String?, Text): Error diagnostic information.
- `failedNodeKey` (String?): Key of node that encountered terminal fault.
- `isCompensated` (Boolean, Default: false): Saga rollback flag.
- `createdAt` (DateTime): Timestamp.
- **Indexes:** `@@index([organisationId, status])`, `@@index([workflowId, status])`, `@@index([correlationId])`, `@@index([startedAt])`, `@@index([legacyExecutionId])`.

### 284. `EnterpriseWorkflowStepExecution` (`enterprise_workflow_step_executions`)
Granular execution record for each node transition in the graph.
- `id` (String, UUID, PK): Step run identifier.
- `executionId` (String, FK $\rightarrow$ `enterprise_workflow_executions.id`, Cascade): Parent execution.
- `nodeKey` (String): Node key executed.
- `nodeType` (String): Node archetype.
- `status` (String, Default: `'pending'`): `pending`, `running`, `completed`, `failed`, `skipped`, `waiting`.
- `attemptNumber` (Int, Default: 1): Current retry attempt counter.
- `inputData` (Json, Default: `'{}'`): Input variables passed to node.
- `outputData` (Json?): Output data returned by node.
- `errorMessage` (String?, Text): Step-level failure message.
- `startedAt`, `completedAt` (DateTime?): Step execution duration.
- `durationMs` (Int, Default: 0): Duration in milliseconds.
- **Indexes:** `@@index([executionId, nodeKey])`, `@@index([status])`.

### 285. `EnterpriseWorkflowExecutionLog` (`enterprise_workflow_execution_logs`)
High-resolution execution telemetry and error traces.
- `id` (String, UUID, PK): Log entry identifier.
- `stepExecutionId` (String, FK $\rightarrow$ `enterprise_workflow_step_executions.id`, Cascade): Parent step.
- `logLevel` (String, Default: `'info'`): `debug`, `info`, `warn`, `error`.
- `message` (String, Text): Log message.
- `details` (Json, Default: `'{}'`): Structured metadata.
- `timestamp` (DateTime, Default: now): Timestamp.
- **Indexes:** `@@index([stepExecutionId, timestamp])`.

### 286. `EnterpriseWorkflowApprovalRequest` (`enterprise_workflow_approval_requests`)
Four-eyes and multi-tier human approval gateway tickets.
- `id` (String, UUID, PK): Request identifier.
- `executionId` (String, FK $\rightarrow$ `enterprise_workflow_executions.id`, Cascade): Paused execution instance.
- `organisationId` (String): Tenant identifier.
- `nodeKey` (String): Approval node that created the ticket.
- `approvalTitle` (String): Summary headline.
- `approvalDescription` (String?, Text): Justification and context.
- `requiredRole` (String): Role authorized to sign off (`manager`, `director`, `cfo`, `admin`).
- `approvalType` (String, Default: `'single'`): `single`, `multi_sequential`, `multi_parallel`, `four_eyes`.
- `minimumApprovals` (Int, Default: 1): Quorum threshold.
- `status` (String, Default: `'pending'`): `pending`, `approved`, `rejected`, `expired`, `escalated`.
- `proposedChanges` (Json, Default: `'{}'`): Structured diff of proposed modifications.
- `contextSnapshot` (Json, Default: `'{}'`): Snapshot of workflow context at pause.
- `legacyApprovalId` (String?, FK $\rightarrow$ `automation_approvals.id`, SetNull): Link to Phase 5 approval inbox.
- `expiresAt` (DateTime?): SLA deadline for approval.
- `createdAt` (DateTime): Timestamp.
- **Indexes:** `@@index([organisationId, status])`, `@@index([executionId])`, `@@index([legacyApprovalId])`.

### 287. `EnterpriseWorkflowApprovalDecision` (`enterprise_workflow_approval_decisions`)
Cryptographically signed individual approver decisions.
- `id` (String, UUID, PK): Decision record identifier.
- `requestId` (String, FK $\rightarrow$ `enterprise_workflow_approval_requests.id`, Cascade): Parent request.
- `approverUserId` (String, FK $\rightarrow$ `users.id`, Restrict): User who rendered decision.
- `decision` (String): `approved`, `rejected`, `delegated`.
- `comments` (String?, Text): Approver justification notes.
- `signatureHash` (String): HMAC-SHA256 cryptographic signature proving non-repudiation.
- `delegatedToUserId` (String?): Target user if delegated.
- `decidedAt` (DateTime, Default: now): Timestamp.
- **Indexes:** `@@index([requestId])`, `@@index([approverUserId])`.

### 288. `EnterpriseWorkflowTemplate` (`enterprise_workflow_templates`)
Reusable multi-department enterprise process templates.
- `id` (String, UUID, PK): Template identifier.
- `templateKey` (String, Unique): Semantic key (e.g. `'tpl_deal_to_cash_onboarding'`).
- `name` (String): Display name.
- `description` (String, Text): Detailed summary.
- `department`, `category` (String): Categorization.
- `definitionSnapshot` (Json): Complete DAG snapshot with pre-configured nodes and edges.
- `isSystemTemplate` (Boolean, Default: true): Distinguishes global prebuilts from tenant templates.
- `organisationId` (String?): Null for global system templates; set for tenant-owned templates.
- `createdAt` (DateTime): Timestamp.
- **Indexes:** `@@index([department, category])`.

### 289. `EnterpriseWorkflowConnector` (`enterprise_workflow_connectors`)
Integration endpoints and credential configurations with AES-256-GCM encryption.
- `id` (String, UUID, PK): Connector identifier.
- `organisationId` (String, FK $\rightarrow$ `organisations.id`, Cascade): Tenant isolation.
- `connectorType` (String): `rest_api`, `salesforce`, `hubspot`, `stripe`, `slack`, `jira`, `sap_erp`.
- `name` (String): User-friendly display name.
- `baseUrl` (String?): Endpoint URL.
- `authType` (String, Default: `'none'`): `none`, `api_key`, `bearer_token`, `oauth2`, `basic`.
- `encryptedCredentials` (String, Text): AES-256-GCM encrypted payload.
- `iv` (String): Initialization vector.
- `integrationAccountId` (String?, FK $\rightarrow$ `enterprise_integration_accounts.id`, SetNull): Link to Phase 16 vault.
- `isActive` (Boolean, Default: true): Connector status.
- `createdAt` (DateTime): Timestamp.
- **Indexes:** `@@index([organisationId, connectorType])`, `@@index([integrationAccountId])`.

### 290. `EnterpriseWorkflowSlaPolicy` (`enterprise_workflow_sla_policies`)
Execution timing policies, warning thresholds, and escalation rules.
- `id` (String, UUID, PK): Policy identifier.
- `organisationId` (String, FK $\rightarrow$ `organisations.id`, Cascade): Tenant isolation.
- `name` (String): Policy name (e.g. `'Customer Onboarding 48-Hour SLA'`).
- `description` (String?): Description.
- `targetDurationMinutes` (Int): Target maximum duration in minutes.
- `warningThresholdPct` (Int, Default: 80): Percentage of target duration when warning triggers.
- `escalationAction` (String, Default: `'notify_manager'`): `notify_manager`, `reassign`, `abort`.
- `createdAt` (DateTime): Timestamp.
- **Indexes:** `@@index([organisationId])`.

### 291. `EnterpriseWorkflowSlaViolation` (`enterprise_workflow_sla_violations`)
Audit ledger of SLA breaches and corrective escalation actions.
- `id` (String, UUID, PK): Violation identifier.
- `slaPolicyId` (String, FK $\rightarrow$ `enterprise_workflow_sla_policies.id`, Cascade): Violated policy.
- `executionId` (String, FK $\rightarrow$ `enterprise_workflow_executions.id`, Cascade): Breached execution.
- `organisationId` (String): Tenant identifier.
- `actualDurationMs` (Int): Measured duration.
- `targetDurationMs` (Int): SLA target duration.
- `breachedAt` (DateTime, Default: now): Breach timestamp.
- `actionTaken` (String?): Automated escalation action dispatched.
- **Indexes:** `@@index([organisationId, breachedAt])`, `@@index([executionId])`.

### 292. `EnterpriseWorkflowAiInsight` (`enterprise_workflow_ai_insights`)
Actionable AI recommendations, bottleneck detections, and SLA risk forecasts.
- `id` (String, UUID, PK): Insight identifier.
- `workflowId` (String, FK $\rightarrow$ `enterprise_workflows.id`, Cascade): Workflow analyzed.
- `organisationId` (String): Tenant identifier.
- `insightType` (String): `bottleneck`, `redundant_step`, `failure_pattern`, `sla_risk`, `loop_warning`.
- `severity` (String, Default: `'medium'`): `low`, `medium`, `high`, `critical`.
- `title` (String): Summary.
- `description` (String, Text): Technical explanation and rationale.
- `suggestedAction` (Json, Default: `'{}'`): Proposed DAG modification or parameter adjustment.
- `isApplied` (Boolean, Default: false): Indicates user signoff.
- `createdAt` (DateTime): Timestamp.
- **Indexes:** `@@index([organisationId, insightType])`, `@@index([workflowId])`.

### 293. `EnterpriseWorkflowCompensationAction` (`enterprise_workflow_compensation_actions`)
Saga pattern rollback compensation operations.
- `id` (String, UUID, PK): Compensation record identifier.
- `executionId` (String, FK $\rightarrow$ `enterprise_workflow_executions.id`, Cascade): Parent execution.
- `nodeKey` (String): Forward node that registered the compensation.
- `compensationHandler` (String): Handler identifier (e.g. `'refund_payment'`).
- `payload` (Json, Default: `'{}'`): Snapshot of arguments required for rollback.
- `status` (String, Default: `'registered'`): `registered`, `pending`, `executed`, `failed`, `manual_intervention_required`.
- `isCompensatable` (Boolean, Default: true): Indicates if rollback is feasible.
- `attemptCount` (Int, Default: 0): Rollback retry attempts.
- `failureReason` (String?, Text): Diagnostic if compensation fails.
- `executedAt` (DateTime?): Rollback execution timestamp.
- **Indexes:** `@@index([executionId, status])`.

### 294. `EnterpriseWorkflowQuota` (`enterprise_workflow_quotas`)
Tenant-level monthly execution limits, concurrency caps, and AI token meters.
- `id` (String, UUID, PK): Quota identifier.
- `organisationId` (String, Unique, FK $\rightarrow$ `organisations.id`, Cascade): Tenant boundary.
- `monthlyExecutionLimit` (Int, Default: 10,000): Maximum executions allowed per calendar month.
- `executionsThisMonth` (Int, Default: 0): Current consumption counter.
- `maxConcurrentRuns` (Int, Default: 25): Parallel active execution ceiling.
- `aiTokensBudgetMonthly` (Int, Default: 1,000,000): Monthly AI synthesis token budget.
- `aiTokensUsedMonthly` (Int, Default: 0): Token consumption counter.
- `periodStart` (DateTime, Default: now): Billing cycle start.
- `periodEnd` (DateTime?): Billing cycle end.

### 295. `EnterpriseWorkflowAuditLog` (`enterprise_workflow_audit_logs`)
Dedicated append-only immutable audit trail for workflow governance and lifecycle changes.
- `id` (String, UUID, PK): Audit record identifier.
- `organisationId` (String, FK $\rightarrow$ `organisations.id`, Cascade): Tenant isolation.
- `workflowId` (String?, FK $\rightarrow$ `enterprise_workflows.id`, SetNull): Associated workflow.
- `executionId` (String?, FK $\rightarrow$ `enterprise_workflow_executions.id`, SetNull): Associated run.
- `actorUserId` (String?): User ID who triggered the action.
- `actorType` (String, Default: `'user'`): `user`, `system`, `ai_assistant`, `worker`.
- `action` (String): Lifecycle action (`workflow.created`, `workflow.published`, `workflow.executed`, `workflow.paused`, `approval.granted`, `sla.breached`).
- `details` (Json, Default: `'{}'`): Action details and state diffs.
- `ipAddress` (String?): Network origin IP.
- `timestamp` (DateTime, Default: now): Timestamp.
- **Indexes:** `@@index([organisationId, timestamp])`, `@@index([workflowId])`, `@@index([executionId])`.
