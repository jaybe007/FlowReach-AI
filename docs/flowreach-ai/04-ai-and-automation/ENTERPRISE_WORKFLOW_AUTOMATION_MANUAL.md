# FlowReach AI — Enterprise Workflow Automation Manual

> **Document Reference:** `FR-DOC-AIW-002` | **Version:** `1.0.0-stage5` | **Status:** `Draft — Stage 5 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Audience:** Organisation Administrators (`ORG_OWNER`, `ORG_ADMIN`), Workflow Designers (custom role w/ `workflows:manage`), Approvers, Solution Architects  
> **Canonical Source:** `docs/flowreach-ai/04-ai-and-automation/ENTERPRISE_WORKFLOW_AUTOMATION_MANUAL.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Enterprise Workflow Architecture & Lifecycle](#2-enterprise-workflow-architecture--lifecycle)
3. [Visual Workflow Designer & All 14 Node Archetypes (`/workflows/designer`)](#3-visual-workflow-designer--all-14-node-archetypes-workflowsdesigner)
4. [DAG Structural Validation, Versioning & Parameter Interpolation](#4-dag-structural-validation-versioning--parameter-interpolation)
5. [Sandboxed Business Rules Engine & Decision Tables](#5-sandboxed-business-rules-engine--decision-tables)
6. [Domain Action Adapters & Encrypted Credential Vault](#6-domain-action-adapters--encrypted-credential-vault)
7. [Human-in-the-Loop Approvals, Forms, Delegations & SLA Escalations (`/approvals`)](#7-human-in-the-loop-approvals-forms-delegations--sla-escalations-approvals)
8. [Execution Monitoring, Distributed Leases, Saga Compensation & DLQ](#8-execution-monitoring-distributed-leases-saga-compensation--dlq)
9. [AI Workflow Studio & Marketplace Templates](#9-ai-workflow-studio--marketplace-templates)
10. [Workflow Automation Troubleshooting & Known Operational Limits](#10-workflow-automation-troubleshooting--known-operational-limits)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-AIW-002` |
| Publication Track | `04-ai-and-automation/` (Stage 5 Deliverable 2 of 2) |
| Backend Authority | `apps/api/src/modules/enterprise-workflows/` (`12` controllers, `60` Prisma models), `packages/shared/src/validation/enterprise-workflow.validation.ts` |
| Companion Manual | [AI Assistant User Guide](./AI_ASSISTANT_USER_GUIDE.md) (`FR-DOC-AIW-001`) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage5` | 2026-12-04 | Workflow Engineering & Docs Audit | Initial Stage 5 Enterprise Workflow Automation Manual grounded in Phase 21 implementation, live Visual Designer inspection, and honest runtime boundaries. |

---

## 2. Enterprise Workflow Architecture & Lifecycle

FlowReach AI's Phase 21 **Enterprise Workflow Studio** models business processes as **Directed Acyclic Graphs (DAGs)**—meaning workflows flow forward through triggers, rules, approvals, parallel forks, and actions without infinite loops, and every published version is cryptographically hashed (`SHA-256`) for immutable auditability.

```mermaid
stateDiagram-v2
  [*] --> Draft : Create in Studio / Visual Designer
  Draft --> Validated : Validate Graph (DAG cycle & schema check)
  Validated --> Published : Publish Immutable Version (SHA-256 hash)
  Published --> Executing : Trigger Event / Webhook / Manual Run
  Executing --> PausedApproval : Approval Node Reached (SLA Timer Active)
  PausedApproval --> Executing : Approved via /approvals or Token
  PausedApproval --> Compensating : Rejected or Escalated Failure
  Executing --> Completed : Terminal End Reached
  Executing --> Compensating : Unrecoverable Step Failure
  Compensating --> RolledBack : Saga Compensations Logged / DLQ
  Published --> Archived : Archive Workflow (Restorable)
```

### All 10 Studio Navigation Tabs (`/workflows`)
Inside **Enterprise Workflow Studio** (`EnterpriseWorkflowStudioPage`), workflows are managed across 10 sub-views:
1. **Dashboard** (`/workflows`) — KPI overview, search/department/status filters, workflow table.
2. **Visual Designer** (`/workflows/designer`) — Interactive node-and-edge DAG canvas with mini-map and zoom controls.
3. **AI Studio** (`/workflows/ai-studio`) — Natural-language workflow synthesis, simulation, and diagnostics.
4. **Live Monitor** (`/workflows/executions`) — Step-level execution state machine trace and logs.
5. **Approvals** (`/approvals` or `/workflows/approvals`) — Human approval inbox, forms, delegations, and SLA tracking.
6. **Versions & Diff** (`/workflows/versions`) — Immutable version history and graph comparison.
7. **Blueprints** (`/workflows/templates`) — Reusable internal workflow blueprints.
8. **Marketplace** — Community/organisation template publishing, moderation, reviews, and imports.
9. **Analytics** (`/workflows/analytics`) — Execution volume, success/failure rates, and latency summaries.
10. **Connectors** (`/workflows/integrations`) — Encrypted workflow connector configurations.

---

## 3. Visual Workflow Designer & All 14 Node Archetypes (`/workflows/designer`)

### Procedure 3.1 — Build, Validate & Publish a Workflow in Visual Designer
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`, or a custom tenant role assigned `workflows:manage` (`MANAGER` has read-only `workflows:read`).
2. **Required Permissions:** `workflows:read`, `workflows:manage`.
3. **Prerequisites:** Active organisation workspace; any outbound HTTP connector secrets configured under the **Connectors** tab.
4. **Exact Navigation:** Sidebar -> **AI & Automation** -> **Visual Designer** (`/workflows/designer`) or **Workflow Studio (P21)** (`/workflows`) -> **+ New Workflow**.
5. **Step-by-Step Instructions:**
   1. From the left **Node Archetype Palette**, drag or add nodes from the **14 supported archetypes**:
      - **Flow & Entry:** `Trigger`, `Delay`, `Terminal End`
      - **Logic & Routing:** `Condition`, `Switch`, `Fork`, `Join`, `Loop`, `Transform`, `Sub-Workflow`
      - **Human & External Execution:** `Approval`, `Action`, `Webhook Out`, `Emit Event`
   2. Connect nodes with directed edges and configure properties (action keys, rule expressions, approval policies, timeouts) inside the right-hand **Node Properties Drawer** (`NodePropertiesDrawer`).
   3. Use toolbar controls (**Undo `Ctrl+Z`**, **Redo `Ctrl+Y`**, **Zoom In `+`**, **Zoom Out `-`**, **Reset**, and **Canvas Mini-Map**) to arrange complex pipelines.
   4. Click **Validate Graph** to run structural DAG validation (`validateEnterpriseWorkflowGraph`).
   5. Click **Save Draft**, then click **Publish** (`Publish v2` / next version) to freeze an immutable SHA-256 versioned snapshot.
6. **Expected Result:** Graph passes validation with zero cycle or orphan-node errors and creates a published `EnterpriseWorkflowVersion` record in PostgreSQL.
7. **Possible Errors:**
   - Cycle detected (edge pointing back to an upstream node), missing `Trigger` entry node, or invalid node configuration schema.
   - Freshly seeded workspace with 0 workflows logs a harmless background `404` on placeholder `wf-demo-1` before your first workflow is created.
8. **Resolution Procedures:** Remove circular edges (use bounded `Loop` nodes instead of raw cycles), attach a valid `Trigger` and `Terminal End`, and create/select a saved workflow record.

![FlowReach AI Visual Workflow Designer](../08-screenshots-and-media/web-workflow-designer.png)
*Figure 1 — Authentic live capture of the Visual Workflow Designer (`/workflows/designer`), showing the 10 studio tabs, left 14-node archetype palette, interactive DAG canvas, toolbar (`Undo`, `Redo`, `Validate Graph`, `AI Studio`, `Save Draft`, `Publish`), and Canvas Mini-Map.*

---

## 4. DAG Structural Validation, Versioning & Parameter Interpolation

- **Structural Compiler (`validateEnterpriseWorkflowGraph`):** Verifies acyclic topology (topological sort), valid source/target edge references, reachable paths from trigger nodes, and required variable definitions (`validateVariableDefinition`).
- **Immutable Versioning:** Every published version stores its canonical graph snapshot and `SHA-256` hash (`EnterpriseWorkflowVersion`), ensuring in-flight executions finish deterministically on the exact version that started them even if a newer draft is edited.
- **Parameter Interpolation (`EnterpriseWorkflowInterpolationService`):** Supports template placeholders (such as `{{trigger.payload.email}}` or `{{steps.score_lead.output.score}}`) to pass data cleanly between steps without executing arbitrary JavaScript.

---

## 5. Sandboxed Business Rules Engine & Decision Tables

- **Zero-`eval` Custom AST Evaluator (`rules/ast-expression.*`):** Condition and rule nodes evaluate expressions through a dedicated recursive-descent lexer, parser, and AST evaluator (verified by `20` unit tests in `ast-expression.service.spec.ts`). Prototype pollution, `Function()`, `eval()`, and arbitrary Node process access are impossible by design.
- **Decision Tables (`EnterpriseWorkflowDecisionTable`):** Support multi-column input matching (e.g., *Deal Amount* + *Region* + *Discount %*) mapped to deterministic output actions (e.g., *Auto-Approve*, *Route to Manager*, *Escalate to CFO*), versioned independently and testable via `EnterpriseWorkflowRuleTestScenario` before publishing.
- *(API Prefix Note: Direct API calls to rule, decision-table, and simulation controllers are currently subject to `LIM-API-01` double `/api/v1/api/v1/` mounting — verify paths via Swagger `/api/docs`.)*

---

## 6. Domain Action Adapters & Encrypted Credential Vault

### Encrypted Credential Storage (`EnterpriseWorkflowCredentialService`)
Workflow secrets and third-party API tokens are encrypted at rest using **AES-256-GCM** with the fail-closed 32-byte `WORKFLOW_CREDENTIAL_KEY` (`resolveValidated32ByteKey`), with automatic sensitive-field masking (`maskSensitiveData`) in execution logs.

### Honest Domain Adapter Capability Table (`EnterpriseWorkflowAdapterRegistryService`)
All **8** domain adapters register at startup (`Initialized EnterpriseWorkflowAdapterRegistry with 8 domain adapters`). Operators must distinguish real execution from current simulation scaffolds:

| Adapter Key | Real Live Execution Today? | Verified Implementation Behaviour |
| :--- | :---: | :--- |
| **`custom_api`** (`CustomApiDomainAdapter`) | **Yes (Real HTTP)** | Executes live `fetch()` HTTP requests with header redaction and built-in SSRF IP/CIDR/hostname blocklist (`isRestrictedHost` blocks localhost, RFC 1918 private IPs, and `169.254.0.0/16`). |
| **`crm`** (`CrmDomainAdapter`) | **Partial (`1` of `13` actions)** | `update_lead_score` writes directly to `prisma.lead`; the remaining 12 CRM actions and compensation handlers return simulated responses. |
| **`finance`, `sales`, `marketing`, `support`, `operations`, `hr`** (6 adapters) | **Simulated Scaffolds (`C`)** | Return structured synthetic IDs (e.g., `inv_*`, `opp_*`, `ticket_*`) without mutating live Prisma domain tables yet. |

---

## 7. Human-in-the-Loop Approvals, Forms, Delegations & SLA Escalations (`/approvals`)

### Procedure 7.1 — Review & Decide a Workflow Approval Request
1. **Who Can Perform:** Users, roles, teams, departments, or managers explicitly matched by `EnterpriseWorkflowApprovalAssignment` (note: *"Workflow Approver"* is assigned dynamically per workflow policy rather than via a fixed system `RoleCode`).
2. **Required Permissions:** Authenticated workspace user matching the approval assignment (or holder of a valid single-use signed `EnterpriseWorkflowApprovalToken`).
3. **Prerequisites:** An active workflow execution paused at an `Approval` node.
4. **Exact Navigation:** Sidebar -> **AI & Automation** -> **Approval Inbox** (`/approvals`), or Studio tab -> **Approvals**.
5. **Step-by-Step Instructions:**
   1. Open **Approval Inbox** (`/approvals`) to inspect pending requests, SLA countdown timers, and business context payloads.
   2. Complete any interactive fields attached via `EnterpriseWorkflowApprovalForm`.
   3. Click **Approve** or **Reject** with a recorded rationale (multi-level chains automatically advance from Level 1 to Level 2 upon consensus; if you are out of office, configure an active `EnterpriseWorkflowApprovalDelegation`).
6. **Expected Result:** `EnterpriseWorkflowApprovalDecision` and immutable `EnterpriseWorkflowApprovalAudit` records are written; approved workflows resume execution while rejected requests terminate or trigger Saga compensation.
7. **Possible Errors:** Expired approval token, SLA breach escalation already triggered, or `LIM-API-01` double-prefix 404 when calling `/api/v1/enterprise-workflows/approvals/*` directly before prefix normalisation.
8. **Resolution Procedures:** Request a fresh approval token or re-route via an `ORG_OWNER`/`ORG_ADMIN`; confirm exact endpoint mount paths in Swagger (`/api/docs`).

---

## 8. Execution Monitoring, Distributed Leases, Saga Compensation & DLQ

- **Execution State Machine (`/workflows/executions`):** Tracks every run across `EnterpriseWorkflowExecution`, `EnterpriseWorkflowStepExecution`, and `EnterpriseWorkflowExecutionLog`.
- **Saga Rollback Orchestration (`EnterpriseWorkflowSagaService`):** Supports `BACKWARD_SEQUENTIAL` and `PARALLEL` compensation strategies when downstream steps fail, persisting irrecoverable failures to `EnterpriseWorkflowDeadLetter` (DLQ) for operator inspection and retry.
- **Important Runtime Queue & Scheduling Caveats (`LIM-WRK-01` / `LIM-WRK-02`):**
  1. `EnterpriseWorkflowQueueService` currently buffers execution, step, saga, and recovery jobs in **in-memory JavaScript arrays** rather than Redis/BullMQ workers.
  2. `EnterpriseWorkflowScheduleService` parses 5-field cron expressions accurately, **but no active `@Cron` or `setInterval` daemon polls `processDueSchedules()` automatically** in the current build.
  3. `apps/worker`'s `WorkflowExecutionProcessor` is currently a log-only stub without execution-engine wiring.
  - *Operational Guidance:* Do not rely on unattended overnight cron workflows or multi-instance horizontal worker failover until BullMQ worker bindings are activated.

---

## 9. AI Workflow Studio & Marketplace Templates

- **AI Workflow Studio (`/workflows/ai-studio`):** Supports multi-provider NL-to-DAG synthesis (`OpenAI`, `Google Gemini`, `Anthropic Claude`, or deterministic mock fallback) with `sanitizePrompt()` injection removal and `redactContext()` secret/PII masking.
  - *Known Frontend Bug (`LIM-WEB-01`):* `apps/web/src/api/workflow-ai.api.ts` currently uses raw `fetch` without attaching `Authorization: Bearer` or `X-Tenant-Id` headers, and `EnterpriseWorkflowAiController` is double-prefixed (`/api/v1/api/v1/enterprise-workflows/ai`). Author production graphs directly via **Visual Designer** (`/workflows/designer`) until both are patched.
- **Workflow Marketplace (`/workflows/templates` & **Marketplace** tab):** Supports publishing versioned templates (`EnterpriseWorkflowMarketplaceTemplate`), category/tag browsing, tenant sharing, moderation reviews, ratings, and importing templates cleanly into your organisation workspace (`EnterpriseWorkflowMarketplaceController` exposes both `/api/v1/enterprise-workflows/marketplace` and the legacy alias).

---

## 10. Workflow Automation Troubleshooting & Known Operational Limits

| Issue | Root Cause | Workaround / Engineering Reference |
| :--- | :--- | :--- |
| AI Workflow Studio submit returns `401` / `404` | `workflow-ai.api.ts` omits auth headers (`LIM-WEB-01`) + controller double-prefix (`LIM-API-01`) | Build and validate graphs directly in **Visual Designer** (`/workflows/designer`). |
| Scheduled cron workflow did not auto-fire | No active daemon cron poller or BullMQ worker bound (`LIM-WRK-01`/`02`) | Trigger workflow runs manually or via inbound webhook calls until worker polling is wired. |
| Finance/Sales/HR/Support action node returns mock ID (`inv_*`, `ticket_*`) | 6 of 7 internal domain adapters are currently simulated scaffolds (`LIM-INT-01`) | Use **Custom API HTTP** (`custom_api`) nodes for live outbound HTTP integrations (SSRF-protected). |
| `Webhook Out` / `Custom API` call blocked | Destination resolved to localhost, private RFC 1918 IP, or cloud metadata IP (`169.254.169.254`) | Target only public routable HTTPS endpoints. |
| Session drops after 15 minutes idle while designing | Access JWT expires in `15m` (`JWT_ACCESS_EXPIRATION`) | Click **Save Draft** frequently and re-authenticate cleanly when prompted. |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
