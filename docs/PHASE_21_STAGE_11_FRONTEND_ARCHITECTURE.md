# FLOWREACH AI — PHASE 21, STAGE 11 FRONTEND ARCHITECTURE
## ENTERPRISE WORKFLOW STUDIO — WEB APPLICATION ARCHITECTURAL SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 11 of 14 — Enterprise Workflow Studio — Advanced Web Application & Visual Orchestration Interface  
**Date:** 27 November 2026  
**Status:** ARCHITECTURALLY CERTIFIED  

---

## 1. ARCHITECTURAL OVERVIEW & DESIGN PRINCIPLES

The **Enterprise Workflow Studio** is designed as a unified, enterprise-grade orchestration workstation that brings together all previously built Phase 21 capabilities—DAG definition, versioning, event triggers, action adapters, BRMS rules, distributed saga coordination, human-in-the-loop approvals, and AI synthesis—into a cohesive, highly responsive visual experience.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        FLOWREACH ENTERPRISE WORKFLOW STUDIO                             │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                               TOP APPLICATION NAVBAR                                   │
│  [Logo] [Tenant Switcher] [Workflow Selector] [Version Badge] [Validate] [Publish]     │
├──────────────┬─────────────────────────────────────────────────────────┬───────────────┤
│ STUDIO NAV   │                    MAIN WORKSPACE                       │ CONTEXT PANEL │
│ ──────────   │                                                         │ ───────────── │
│ • Dashboard  │  ┌───────────────────────────────────────────────────┐  │ • Properties  │
│ • Designer   │  │                                                   │  │ • AI Assistant│
│ • AI Studio  │  │               VISUAL DAG CANVAS                   │  │ • Validation  │
│ • Executions │  │        (Interactive Drag-and-Drop Nodes,          │  │ • Version Diff│
│ • Approvals  │  │         Orthogonal Connectors, Zoom/Pan)          │  │ • Step Trace  │
│ • Templates  │  │                                                   │  │ • Node Config │
│ • Analytics  │  └───────────────────────────────────────────────────┘  │               │
│ • Connectors │       [Mini-Map] [Zoom Controls] [Undo/Redo]            │               │
└──────────────┴─────────────────────────────────────────────────────────┴───────────────┘
```

### Core Architectural Principles:
1. **Single Pane of Glass:** A unified workstation unifying design, monitoring, approvals, AI intelligence, and administration under a consistent design system.
2. **Zero-Trust Multi-Tenancy:** The frontend consumes organization-isolated endpoints, automatically propagating JWT authentication and tenant context. No cross-tenant data leakage is structurally possible.
3. **Deterministic Canvas-to-Backend Mapping:** Visual coordinates `(x, y)`, node types, edge configurations, and ports map 1:1 to Phase 21 database schemas (Models 277 `EnterpriseWorkflowNode` and 278 `EnterpriseWorkflowEdge`).
4. **Draft-Only Mutation Safety:** The visual designer operates exclusively against **Draft** versions. Published versions are treated as strictly immutable and open in read-only / monitor mode.
5. **Progressive Disclosure:** Advanced settings (timeout retries, idempotent fencing tokens, saga compensations) are organized in structured tabs within the properties panel to prevent visual clutter while retaining full enterprise power.

---

## 2. MODULAR SUBSYSTEM DECOMPOSITION

The Enterprise Workflow Studio comprises 9 cohesive modules sharing state, routing, and design tokens:

### Module 1: Enterprise Workflow Dashboard
- **Responsibility:** High-level operational health, telemetry cards, execution volume trends, success/failure ratios, and SLA compliance gauges.
- **Data Source:** `GET /api/v1/enterprise-workflows/stats` and `GET /api/v1/enterprise-workflows/executions`.

### Module 2: Advanced Visual Workflow Designer
- **Responsibility:** The flagship visual DAG editor.
- **Capabilities:**
  - Drag-and-drop node placement from a categorized palette.
  - Interactive SVG edge drawing with orthogonal Bézier connectors.
  - Multi-node selection, deletion, panning, and zooming (20% to 200%).
  - Live grid snapping (16px grid) and automatic alignment helpers.
  - Interactive mini-map reflecting current viewport and node positions.
  - Multi-level Undo / Redo history stack.
  - Contextual Node Properties Inspector.
- **Node Archetype Support:** Supports all 14 canonical node types from Stage 3 (`TRIGGER`, `ACTION`, `CONDITION`, `DELAY`, `APPROVAL`, `FORK`, `JOIN`, `LOOP`, `TRANSFORM`, `SUB_WORKFLOW`, `SWITCH`, `WEBHOOK`, `EVENT`, `END`).

### Module 3: Embedded AI Workflow Studio
- **Responsibility:** Seamless integration of Stage 10 AI capabilities into the visual canvas.
- **Capabilities:**
  - Conversational intent bar: Describe workflow goals in plain English.
  - Interactive Clarification dialogue for missing roles, triggers, or SLAs.
  - 1-Click DAG Synthesis directly populating the visual designer.
  - AI Optimization proposals (`PARALLELIZATION`, `TIMEOUT_TUNING`, `SLA_PROTECTION`) with one-click draft application.
  - Contextual AI Assistant side panel explaining selected nodes and suggesting next steps.
- **Reusability Guarantee:** Directly utilizes `workflow-ai.api.ts` and enhances existing Stage 10 components.

### Module 4: Execution Monitor & Live Tracker
- **Responsibility:** Real-time visibility into workflow execution instances.
- **Capabilities:**
  - Live execution status (`QUEUED`, `RUNNING`, `WAITING`, `COMPLETED`, `FAILED`, `COMPENSATING`, `CANCELLED`).
  - Node-by-node execution state overlay directly on the workflow graph (color-coded nodes: green for success, blue for running, red for failed, amber for waiting).
  - Chronological step execution timeline with start/finish timestamps, durations, and retry counts.
  - Execution log console with search and severity filtering (`DEBUG`, `INFO`, `WARN`, `ERROR`).
  - Manual execution controls: Pause, Resume, Cancel, and Retry.
- **Data Source:** `GET /api/v1/enterprise-workflows/executions` and `GET /api/v1/enterprise-workflows/executions/:id/steps`.

### Module 5: Approvals & Human Interaction Center
- **Responsibility:** Unified management of human-in-the-loop decisions from Stage 9.
- **Capabilities:**
  - Approvals Inbox with priority badges (`LOW`, `MEDIUM`, `HIGH`, `URGENT`, `CRITICAL`).
  - SLA countdown timers and breach warning indicators.
  - Interactive Form Renderer for data collection steps.
  - Decision action modal (Approve, Reject, Delegate, Request Info) with compliance reason input.
- **Data Source:** `workflow-approval.api.ts` and `GET /api/v1/enterprise-workflows/approvals/inbox`.

### Module 6: Workflow Version Control & Visual Diff Comparison
- **Responsibility:** Historical version management and auditability.
- **Capabilities:**
  - Version history timeline showing version numbers, hashes, publication dates, and change summaries.
  - Visual Version Diff Viewer: Highlights added nodes (green outline), removed nodes (red dashed outline), and modified properties (amber glow).
  - 1-Click Rollback / Branch to Draft: Clones any published version into a new editable draft.
- **Data Source:** `GET /api/v1/enterprise-workflows/:id/versions` and `GET /api/v1/enterprise-workflows/:id/versions/compare`.

### Module 7: Enterprise Template Library
- **Responsibility:** Curated, production-ready workflow templates for enterprise departments.
- **Capabilities:**
  - Filter by category: Sales Automation, Marketing Operations, Customer Onboarding, Finance & Billing, HR & Procurement, IT & Security.
  - Template card preview showing node count, required integrations, and complexity.
  - Visual DAG preview before instantiation.
  - 1-Click "Instantiate Template" creating a new workflow draft ready for editing.

### Module 8: Workflow Analytics & SLA Reporting
- **Responsibility:** In-depth performance intelligence.
- **Capabilities:**
  - Execution volume by day, week, month.
  - Success vs. failure distribution across workflows.
  - Mean time to execution (MTTE) and critical path analysis.
  - SLA compliance rate and approval turnaround time metrics.
  - Export permitted data to CSV.

### Module 9: Connectors & Integration Management
- **Responsibility:** Overview of external enterprise connections used by workflow action adapters.
- **Capabilities:**
  - Catalog of enterprise connectors (Stripe, HubSpot, Salesforce, Slack, SendGrid, PostgreSQL, Custom REST).
  - Health check indicators and connection test triggers (`POST .../connectors/:id/test`).
  - Credential security badge (AES-256-GCM encrypted; no plaintext exposure).

---

## 3. STATE MANAGEMENT & DATA FLOW ARCHITECTURE

```
                                [ Backend REST APIs ]
                                          │
                                          ▼
                       [ Centralized API Clients ]
              (workflow.api.ts, workflow-ai.api.ts, workflow-approval.api.ts)
                                          │
                                          ▼
                      [ WorkflowStudioContext / Hook ]
           ┌──────────────────────────────┼─────────────────────────────┐
           ▼                              ▼                             ▼
   [ Workflow Metadata ]          [ Active Draft Graph ]        [ UI Interaction State ]
   - id, name, category           - nodes: IWorkflowNode[]      - selectedNodeId
   - activeVersion, isPublished   - edges: IWorkflowEdge[]      - activeTab / activeDrawer
   - versionHistory               - dirty: boolean              - zoom (0.2 - 2.0)
   - validationStatus             - undoStack / redoStack       - pan: { x, y }
           │                              │                             │
           └──────────────────────────────┼─────────────────────────────┘
                                          │
                                          ▼
                        [ Reactive Visual Studio Canvas ]
```

### State Management Features:
1. **Immutable Graph Updates:** All node moves, additions, and connection changes produce new immutable state snapshots, feeding directly into the `undoStack` and `redoStack`.
2. **Debounced Autosave:** Edits to node configurations and canvas coordinates are debounced by 1,000 ms before dispatching `PUT /api/v1/enterprise-workflows/:id/graph`, ensuring responsiveness without overwhelming the database.
3. **Draft Lock & Invalidation:** When a workflow is published, the active graph transitions to read-only mode, and editing triggers a prompt to "Create New Draft Version".

---

## 4. ROUTING & DEEP LINKING SPECIFICATION

The studio integrates into the existing client-side routing model in `apps/web/src/App.tsx`:

| Route | View Component | Description |
|---|---|---|
| `/workflows` | `EnterpriseWorkflowStudioPage` (Tab: Dashboard) | High-level overview, metrics, and workflow list |
| `/workflows/designer` | `EnterpriseWorkflowStudioPage` (Tab: Designer) | Interactive visual DAG canvas |
| `/workflows/designer/:id` | `EnterpriseWorkflowStudioPage` (Tab: Designer) | Open specific workflow in visual designer |
| `/workflows/ai-studio` | `EnterpriseWorkflowStudioPage` (Tab: AI Studio) | Natural language synthesis and optimization |
| `/workflows/executions` | `EnterpriseWorkflowStudioPage` (Tab: Executions) | Execution monitoring and live telemetry |
| `/workflows/executions/:id`| `EnterpriseWorkflowStudioPage` (Tab: Executions) | Step traces and live graph execution overlay |
| `/workflows/approvals` | `EnterpriseWorkflowStudioPage` (Tab: Approvals) | HITL inbox, decision actions, and SLAs |
| `/workflows/versions` | `EnterpriseWorkflowStudioPage` (Tab: Versions) | Version history and visual diff comparison |
| `/workflows/templates` | `EnterpriseWorkflowStudioPage` (Tab: Templates) | Enterprise template catalog and instantiation |
| `/workflows/analytics` | `EnterpriseWorkflowStudioPage` (Tab: Analytics) | Workflow utilization and SLA performance |
| `/workflows/connectors`| `EnterpriseWorkflowStudioPage` (Tab: Connectors) | External integration catalog and health |

---

## 5. PERFORMANCE, RENDERING & ACCESSIBILITY

- **Canvas Rendering Optimization:** Nodes and edges render as lightweight SVG/HTML5 DOM elements with `transform: translate3d(...)` acceleration, maintaining 60 FPS performance even on large DAGs exceeding 50 nodes.
- **Viewport Culling & Virtualization:** Execution log consoles and long workflow tables use windowed pagination, minimizing DOM memory footprints.
- **Keyboard Navigation & Accessibility:** Full keyboard shortcut support (`Ctrl+Z` Undo, `Ctrl+Y` Redo, `Delete` / `Backspace` to remove selected node, `Space + Drag` to pan canvas). All form controls, modals, and buttons include ARIA labels meeting WCAG 2.1 AA standards.
