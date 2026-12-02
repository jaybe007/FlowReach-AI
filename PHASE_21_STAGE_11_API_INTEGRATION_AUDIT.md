# FLOWREACH AI — PHASE 21, STAGE 11 API INTEGRATION AUDIT
## ENTERPRISE WORKFLOW STUDIO — BACKEND API ENDPOINT AUDIT & CONTRACT VERIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 11 of 14 — Enterprise Workflow Studio — Advanced Web Application & Visual Orchestration Interface  
**Date:** 27 November 2026  
**Status:** ALL BACKEND ENDPOINTS VERIFIED OPERATIONAL  

---

## 1. ENDPOINT INVENTORY & AUDIT

A complete audit of `apps/api/src/modules/enterprise-workflows/controllers` was conducted to ensure that the Enterprise Workflow Studio frontend connects exclusively to real, operational backend endpoints.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        BACKEND API ARCHITECTURE FOR WORKFLOW STUDIO                    │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  Core Workflows:    /api/v1/enterprise-workflows (Definitions, Graphs, Versions)       │
│  Executions:        /api/v1/enterprise-workflows/executions (Instances, Step Runs)     │
│  AI Intelligence:   /api/v1/enterprise-workflows/ai (Synthesis, Optimizations)         │
│  Human Approvals:   /api/v1/enterprise-workflows/approvals (Inbox, Decisions, SLAs)    │
│  Connectors:        /api/v1/enterprise-workflows/connectors (Catalog, Health Checks)   │
│  Rules & BRMS:      /api/v1/enterprise-workflows/decision-tables & rules              │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### 1.1 Core Workflow Definitions & Canvas Graph (`EnterpriseWorkflowController`)
- `GET /api/v1/enterprise-workflows/node-types`: Metadata for all 14 canonical workflow node archetypes.
- `GET /api/v1/enterprise-workflows/stats`: High-level tenant metrics (total, active, draft, executions).
- `GET /api/v1/enterprise-workflows`: Search and filter workflows with pagination.
- `POST /api/v1/enterprise-workflows`: Create new workflow definition with initial draft version.
- `GET /api/v1/enterprise-workflows/:id`: Workflow metadata, active version, and version count.
- `PATCH /api/v1/enterprise-workflows/:id`: Update workflow metadata (name, description, tags).
- `POST /api/v1/enterprise-workflows/:id/archive`: Archive workflow.
- `POST /api/v1/enterprise-workflows/:id/restore`: Restore archived workflow.
- `DELETE /api/v1/enterprise-workflows/:id`: Safely delete draft workflow.
- `GET /api/v1/enterprise-workflows/:id/graph?version=`: Retrieve full visual graph snapshot (nodes + edges).
- `PUT /api/v1/enterprise-workflows/:id/graph`: Save visual graph snapshot into current draft version.
- `POST /api/v1/enterprise-workflows/:id/nodes`: Add single node to draft.
- `PATCH /api/v1/enterprise-workflows/:id/nodes/:nodeId`: Update node position `(x, y)` or config.
- `DELETE /api/v1/enterprise-workflows/:id/nodes/:nodeId`: Remove node from draft.
- `POST /api/v1/enterprise-workflows/:id/edges`: Add directed edge.
- `DELETE /api/v1/enterprise-workflows/:id/edges/:edgeId`: Remove directed edge.
- `POST /api/v1/enterprise-workflows/:id/validate`: Run Kahn cycle check and DAG integrity validation.
- `POST /api/v1/enterprise-workflows/:id/versions`: Create new draft version.
- `GET /api/v1/enterprise-workflows/:id/versions`: List version history with definition hashes.
- `GET /api/v1/enterprise-workflows/:id/versions/compare?v1=&v2=`: Structured diff between two versions.
- `POST /api/v1/enterprise-workflows/:id/versions/:versionId/publish`: Publish validated draft version.

### 1.2 Execution Runtime & Monitoring (`EnterpriseWorkflowExecutionController`)
- `GET /api/v1/enterprise-workflows/executions`: List execution instances with pagination and status filters.
- `GET /api/v1/enterprise-workflows/executions/:id`: Full execution record, including stepRuns, version, and graph.
- `GET /api/v1/enterprise-workflows/executions/:id/steps`: Step runs and granular log history.
- `POST /api/v1/enterprise-workflows/executions/:id/cancel`: Cancel active or waiting execution.
- `POST /api/v1/enterprise-workflows/executions/:id/pause`: Pause active execution.
- `POST /api/v1/enterprise-workflows/executions/:id/resume`: Resume paused execution.
- `POST /api/v1/enterprise-workflows/executions/:id/retry`: Retry failed execution from checkpoint.
- `GET /api/v1/enterprise-workflows/executions/metrics/queues`: Live worker queue depth and telemetry.

### 1.3 AI Workflow Intelligence (`EnterpriseWorkflowAiController` — Stage 10)
- `POST /api/v1/enterprise-workflows/ai/sessions`: Create AI multi-turn session.
- `POST /api/v1/enterprise-workflows/ai/sessions/:id/interpret`: Interpret natural language prompt.
- `POST /api/v1/enterprise-workflows/ai/sessions/:id/clarifications/answer`: Submit clarification answers.
- `POST /api/v1/enterprise-workflows/ai/sessions/:id/synthesize`: Synthesize DAG from requirements.
- `POST /api/v1/enterprise-workflows/ai/sessions/:id/synthesize/apply`: Apply synthesized DAG to draft version.
- `POST /api/v1/enterprise-workflows/ai/sessions/:id/optimizations`: Generate graph optimizations.
- `POST /api/v1/enterprise-workflows/ai/sessions/:id/optimizations/:optId/apply`: Apply optimization to draft.
- `POST /api/v1/enterprise-workflows/ai/sessions/:id/simulate`: Run sandboxed dry-run DAG simulation.
- `POST /api/v1/enterprise-workflows/ai/sessions/:id/explain`: Explain workflow graph in natural language.
- `POST /api/v1/enterprise-workflows/ai/sessions/:id/diagnose`: Diagnose failed execution and generate repair patch.
- `POST /api/v1/enterprise-workflows/ai/sessions/:id/repairs/:repairId/apply`: Apply repair patch to draft.

### 1.4 Approvals & Human-in-the-Loop (`EnterpriseWorkflowApprovalController` — Stage 9)
- `GET /api/v1/enterprise-workflows/approvals/inbox`: Pending approval requests for authenticated user.
- `GET /api/v1/enterprise-workflows/approvals/requests/:id`: Specific approval request details and form.
- `POST /api/v1/enterprise-workflows/approvals/requests/:id/decisions`: Submit approval decision (Approve/Reject).
- `GET /api/v1/enterprise-workflows/approvals/delegations`: Active proxy delegations.
- `POST /api/v1/enterprise-workflows/approvals/sla/check`: Trigger SLA watchdog check.

### 1.5 Connectors & External Integrations (`EnterpriseWorkflowConnectorController` — Stage 6)
- `GET /api/v1/enterprise-workflows/connectors/catalog`: List supported third-party and custom enterprise connectors.
- `GET /api/v1/enterprise-workflows/connectors`: List configured connectors for current tenant.
- `POST /api/v1/enterprise-workflows/connectors`: Register new connector.
- `POST /api/v1/enterprise-workflows/connectors/:id/test`: Trigger live connection health check.

---

## 2. FRONTEND CLIENT CONSOLIDATION

To ensure clean separation of concerns and maintainability, the frontend API architecture will use:
1. **`workflow.api.ts` (NEW):** Core workflow definitions, canvas graph manipulation, version control, publishing, execution tracking, and connector catalog.
2. **`workflow-ai.api.ts` (EXISTING — Stage 10):** Maintained and reused for all 16 AI intelligence endpoints.
3. **`workflow-approval.api.ts` (EXISTING — Stage 9):** Maintained and reused for approvals, decisions, forms, and delegations.

All API clients route requests through `apps/web/src/api/client.ts`, which automatically injects:
- `Authorization: Bearer <token>`
- `x-tenant-id: <organisationId>`
- Standardized error handling and JSON parsing.

**Zero-Mock Policy Confirmation:** All dashboard metrics, graph nodes, execution step logs, and approval requests are backed by real database records.
