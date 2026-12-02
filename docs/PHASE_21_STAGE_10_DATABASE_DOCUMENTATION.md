# FLOWREACH AI — PHASE 21, STAGE 10 DATABASE DOCUMENTATION
## AI WORKFLOW INTELLIGENCE & ORCHESTRATION SCHEMA SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 10 of 14 — AI Workflow Intelligence, Synthesis & Natural-Language Orchestration  
**Document:** Database Architecture, Entity Relationship Specifications & Index Strategy  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. SCHEMA ARCHITECTURE OVERVIEW

Phase 21, Stage 10 extends the FlowReach AI PostgreSQL schema with **Models 315 through 323**. These additive models provide multi-tenant persistence for natural language generation sessions, requirement extractions, clarification dialogues, DAG synthesis proposals, graph optimizations, sandboxed simulation reports, contextual explanations, failure repairs, and token consumption ledgers.

Every table enforces row-level multi-tenant isolation via indexed `organisation_id` foreign keys with cascading deletions.

```mermaid
erDiagram
    ORGANISATIONS ||--o{ ENTERPRISE_WORKFLOW_AI_SESSIONS : "owns"
    ORGANISATIONS ||--o{ ENTERPRISE_WORKFLOW_AI_OPTIMIZATIONS : "owns"
    ORGANISATIONS ||--o{ ENTERPRISE_WORKFLOW_AI_EXPLANATIONS : "owns"
    ORGANISATIONS ||--o{ ENTERPRISE_WORKFLOW_AI_REPAIR_PROPOSALS : "owns"
    ORGANISATIONS ||--o{ ENTERPRISE_WORKFLOW_AI_USAGE_RECORDS : "billed"

    ENTERPRISE_WORKFLOW_AI_SESSIONS ||--o{ ENTERPRISE_WORKFLOW_AI_REQUIREMENTS : "has"
    ENTERPRISE_WORKFLOW_AI_SESSIONS ||--o{ ENTERPRISE_WORKFLOW_AI_CLARIFICATIONS : "prompts"
    ENTERPRISE_WORKFLOW_AI_SESSIONS ||--o{ ENTERPRISE_WORKFLOW_AI_SYNTHESES : "generates"
    ENTERPRISE_WORKFLOW_AI_SESSIONS ||--o{ ENTERPRISE_WORKFLOW_AI_SIMULATION_REPORTS : "evaluates"

    ENTERPRISE_WORKFLOWS ||--o{ ENTERPRISE_WORKFLOW_AI_OPTIMIZATIONS : "optimizes"
    ENTERPRISE_WORKFLOWS ||--o{ ENTERPRISE_WORKFLOW_AI_SIMULATION_REPORTS : "simulates"
    ENTERPRISE_WORKFLOWS ||--o{ ENTERPRISE_WORKFLOW_AI_REPAIR_PROPOSALS : "repairs"

    ENTERPRISE_WORKFLOW_EXECUTIONS ||--o{ ENTERPRISE_WORKFLOW_AI_REPAIR_PROPOSALS : "diagnoses"
    ENTERPRISE_WORKFLOW_EXECUTIONS ||--o{ ENTERPRISE_WORKFLOW_AI_EXPLANATIONS : "queries"
```

---

## 2. DETAILED MODEL SPECIFICATIONS (MODELS 315–323)

### Model 315: `EnterpriseWorkflowAiSession`
- **Table Name:** `enterprise_workflow_ai_sessions`
- **Purpose:** Tracks multi-turn natural language generation dialogues and orchestration sessions.
- **Attributes:**
  - `id` (UUID, Primary Key)
  - `organisationId` (UUID, Foreign Key -> `Organisation.id`, ON DELETE CASCADE)
  - `userId` (UUID, Foreign Key -> `User.id`, ON DELETE CASCADE)
  - `workflowId` (UUID, Optional, Foreign Key -> `EnterpriseWorkflow.id`, ON DELETE SET NULL)
  - `title` (String, default: "New AI Workflow Session")
  - `status` (String: `IN_PROGRESS`, `CLARIFICATION_REQUIRED`, `SYNTHESIZED`, `VALIDATED`, `SIMULATED`, `APPLIED`, `FAILED`)
  - `initialPrompt` (Text, user input prompt)
  - `refinedPrompt` (Text, Optional, refined multi-turn prompt)
  - `provider` (String: `openai`, `gemini`, `anthropic`, `mock`)
  - `model` (String, default: `gpt-4o-mini`)
  - `contextMetadata` (JSONB)
  - `createdAt`, `updatedAt` (DateTime)
- **Indexes:**
  - `[organisationId, status]`
  - `[userId]`
  - `[workflowId]`

### Model 316: `EnterpriseWorkflowAiRequirement`
- **Table Name:** `enterprise_workflow_ai_requirements`
- **Purpose:** Stores extracted structured business requirements (AST intermediate representation).
- **Attributes:**
  - `id` (UUID, Primary Key)
  - `sessionId` (UUID, Foreign Key -> `EnterpriseWorkflowAiSession.id`, ON DELETE CASCADE)
  - `organisationId` (UUID)
  - `businessObjective` (Text)
  - `triggerDefinition` (JSONB: `{ type, domain, eventFilter, description }`)
  - `actionsDefinition` (JSONB: Array of action specifications)
  - `conditionsDefinition` (JSONB: Array of AST expressions and branches)
  - `delaysDefinition` (JSONB: Array of delay durations and business calendars)
  - `approvalsDefinition` (JSONB: Array of human approval requirements)
  - `escalationsDefinition` (JSONB: Array of escalation ladder triggers)
  - `integrationsNeeded` (JSONB: Array of domain adapter codes)
  - `completionCondition` (Text, Optional)
  - `failureCondition` (Text, Optional)
  - `isComplete` (Boolean, default: false)
  - `confidenceScore` (Float, default: 0.85)
  - `rawInterpretation` (JSONB)
  - `createdAt` (DateTime)
- **Indexes:**
  - `[sessionId]`
  - `[organisationId]`

### Model 317: `EnterpriseWorkflowAiClarification`
- **Table Name:** `enterprise_workflow_ai_clarifications`
- **Purpose:** Manages interactive clarification questions and user responses.
- **Attributes:**
  - `id` (UUID, Primary Key)
  - `sessionId` (UUID, Foreign Key -> `EnterpriseWorkflowAiSession.id`, ON DELETE CASCADE)
  - `organisationId` (UUID)
  - `questionKey` (String)
  - `questionText` (Text)
  - `category` (String: `trigger`, `condition`, `approval`, `credential`, `sla`, `general`)
  - `options` (JSONB: Array of suggested answers)
  - `allowsCustomInput` (Boolean, default: true)
  - `selectedAnswer` (Text, Optional)
  - `isAnswered` (Boolean, default: false)
  - `answeredAt` (DateTime, Optional)
  - `createdAt` (DateTime)
- **Indexes:**
  - `[sessionId, isAnswered]`
  - `[organisationId]`

### Model 318: `EnterpriseWorkflowAiSynthesis`
- **Table Name:** `enterprise_workflow_ai_syntheses`
- **Purpose:** Stores proposed workflow DAGs with deterministic validation status.
- **Attributes:**
  - `id` (UUID, Primary Key)
  - `sessionId` (UUID, Foreign Key -> `EnterpriseWorkflowAiSession.id`, ON DELETE CASCADE)
  - `organisationId` (UUID)
  - `synthesisVersion` (Integer, default: 1)
  - `workflowName` (String)
  - `department` (String, default: "general")
  - `category` (String, default: "general")
  - `nodes` (JSONB: Array of `EnterpriseWorkflowNodeDto`)
  - `edges` (JSONB: Array of `EnterpriseWorkflowEdgeDto`)
  - `viewport` (JSONB: `{ x, y, zoom }`)
  - `definitionHash` (String, SHA-256 graph hash)
  - `isValid` (Boolean, default: false)
  - `validationErrors` (JSONB, default: '[]')
  - `validationWarnings` (JSONB, default: '[]')
  - `rationale` (Text, Optional)
  - `appliedToDraftId` (UUID, Optional)
  - `isApplied` (Boolean, default: false)
  - `createdAt` (DateTime)
- **Indexes:**
  - `[sessionId]`
  - `[organisationId]`

### Model 319: `EnterpriseWorkflowAiOptimization`
- **Table Name:** `enterprise_workflow_ai_optimizations`
- **Purpose:** Stores non-destructive graph optimization recommendations.
- **Attributes:**
  - `id` (UUID, Primary Key)
  - `organisationId` (UUID, Foreign Key -> `Organisation.id`, ON DELETE CASCADE)
  - `workflowId` (UUID, Foreign Key -> `EnterpriseWorkflow.id`, ON DELETE CASCADE)
  - `versionNumber` (Integer)
  - `optimizationType` (String: `PARALLELIZATION`, `BATCHING`, `TIMEOUT_TUNING`, `SLA_PROTECTION`, `REDUNDANCY`)
  - `title` (String)
  - `affectedNodeKeys` (JSONB, default: '[]')
  - `currentConfig` (JSONB)
  - `proposedConfig` (JSONB)
  - `reason` (Text)
  - `expectedBenefit` (Text)
  - `potentialRisk` (Text, Optional)
  - `confidenceScore` (Float, default: 0.9)
  - `status` (String: `PENDING`, `APPROVED`, `REJECTED`, `APPLIED`)
  - `reviewedByUserId` (UUID, Optional)
  - `reviewedAt` (DateTime, Optional)
  - `createdAt` (DateTime)
- **Indexes:**
  - `[organisationId, workflowId, status]`

### Model 320: `EnterpriseWorkflowAiSimulationReport`
- **Table Name:** `enterprise_workflow_ai_simulation_reports`
- **Purpose:** Stores sandboxed dry-run simulation execution traces and predictive metrics.
- **Attributes:**
  - `id` (UUID, Primary Key)
  - `organisationId` (UUID)
  - `workflowId` (UUID, Optional, Foreign Key -> `EnterpriseWorkflow.id`, ON DELETE CASCADE)
  - `sessionId` (UUID, Optional, Foreign Key -> `EnterpriseWorkflowAiSession.id`, ON DELETE SET NULL)
  - `scenarioName` (String, default: "Default Scenario")
  - `inputPayload` (JSONB)
  - `simulatedPath` (JSONB: Array of executed nodes with latency and status)
  - `estimatedDurationMs` (Integer, default: 0)
  - `identifiedBottlenecks` (JSONB: Array of bottleneck node keys)
  - `slaBreachRiskPct` (Float, default: 0.0)
  - `branchEvaluationTrace` (JSONB: Array of condition evaluations)
  - `compensationSimulated` (Boolean, default: false)
  - `status` (String: `RUNNING`, `COMPLETED`, `FAILED`)
  - `createdAt` (DateTime)
- **Indexes:**
  - `[organisationId, workflowId]`
  - `[sessionId]`

### Model 321: `EnterpriseWorkflowAiExplanation`
- **Table Name:** `enterprise_workflow_ai_explanations`
- **Purpose:** Contextual Q&A records and sanitized workflow walkthroughs.
- **Attributes:**
  - `id` (UUID, Primary Key)
  - `organisationId` (UUID, Foreign Key -> `Organisation.id`, ON DELETE CASCADE)
  - `workflowId` (UUID, Optional, Foreign Key -> `EnterpriseWorkflow.id`, ON DELETE SET NULL)
  - `executionId` (UUID, Optional, Foreign Key -> `EnterpriseWorkflowExecution.id`, ON DELETE SET NULL)
  - `userId` (UUID)
  - `question` (Text)
  - `explanationType` (String: `graph_overview`, `failure_reason`, `delay_diagnosis`, `rejection_consequence`, `general`)
  - `answerText` (Text)
  - `referencedNodeKeys` (JSONB, default: '[]')
  - `metadata` (JSONB)
  - `createdAt` (DateTime)
- **Indexes:**
  - `[organisationId, workflowId]`
  - `[executionId]`

### Model 322: `EnterpriseWorkflowAiRepairProposal`
- **Table Name:** `enterprise_workflow_ai_repair_proposals`
- **Purpose:** Failure diagnostics and human-authorized configuration repair patches.
- **Attributes:**
  - `id` (UUID, Primary Key)
  - `organisationId` (UUID, Foreign Key -> `Organisation.id`, ON DELETE CASCADE)
  - `workflowId` (UUID, Foreign Key -> `EnterpriseWorkflow.id`, ON DELETE CASCADE)
  - `executionId` (UUID, Foreign Key -> `EnterpriseWorkflowExecution.id`, ON DELETE CASCADE)
  - `failedNodeKey` (String)
  - `errorCategory` (String: `RATE_LIMIT`, `CREDENTIAL`, `VALIDATION`, `TIMEOUT`, `DEPENDENCY`, `UNHANDLED`)
  - `rootCauseAnalysis` (Text)
  - `suggestedCorrection` (Text)
  - `patchConfig` (JSONB)
  - `requiresApproval` (Boolean, default: true)
  - `status` (String: `PROPOSED`, `APPROVED`, `APPLIED`, `REJECTED`)
  - `reviewedByUserId` (UUID, Optional)
  - `reviewedAt` (DateTime, Optional)
  - `appliedAt` (DateTime, Optional)
  - `createdAt` (DateTime)
- **Indexes:**
  - `[organisationId, executionId]`
  - `[workflowId, status]`

### Model 323: `EnterpriseWorkflowAiUsageRecord`
- **Table Name:** `enterprise_workflow_ai_usage_records`
- **Purpose:** Token consumption, duration, and estimated cloud cost accounting per tenant.
- **Attributes:**
  - `id` (UUID, Primary Key)
  - `organisationId` (UUID, Foreign Key -> `Organisation.id`, ON DELETE CASCADE)
  - `userId` (UUID, Optional)
  - `sessionId` (UUID, Optional)
  - `feature` (String: `SYNTHESIS`, `INTERPRETATION`, `OPTIMIZATION`, `SIMULATION`, `EXPLANATION`, `REPAIR`)
  - `provider` (String: `openai`, `gemini`, `anthropic`, `mock`)
  - `model` (String)
  - `promptTokens` (Integer)
  - `completionTokens` (Integer)
  - `totalTokens` (Integer)
  - `estimatedCostUsd` (Float, default: 0.0)
  - `durationMs` (Integer, default: 0)
  - `statusCode` (Integer, default: 200)
  - `createdAt` (DateTime)
- **Indexes:**
  - `[organisationId, feature]`
  - `[organisationId, createdAt]`

---

## 3. MIGRATION APPLICATION

Migration file: `apps/api/prisma/migrations/20261126_phase_21_stage_10_ai_workflow_intelligence/migration.sql`  
Prisma client generated: `v5.22.0`  
Validation status: `The schema at apps/api/prisma/schema.prisma is valid`
