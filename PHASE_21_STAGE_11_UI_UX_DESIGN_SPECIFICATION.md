# FLOWREACH AI — PHASE 21, STAGE 11 UI/UX DESIGN SPECIFICATION
## ENTERPRISE WORKFLOW STUDIO — VISUAL DESIGN TOKENS, INTERACTION PATTERNS & ACCESSIBILITY

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 11 of 14 — Enterprise Workflow Studio — Advanced Web Application & Visual Orchestration Interface  
**Date:** 27 November 2026  
**Status:** DESIGN SYSTEM CERTIFIED  

---

## 1. DESIGN PHILOSOPHY & VISUAL IDENTITY

The **Enterprise Workflow Studio** is designed to look, feel, and function like a high-density, mission-critical automation command center. The visual identity reflects enterprise precision, clean visual hierarchy, low eye fatigue during prolonged workflow editing, and unambiguous status indicators.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        VISUAL DESIGN FOUNDATION & TOKENS                               │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  Dark Surfaces:  bg-surface-950 (#0a0f1d) → bg-surface-900 (#0f172a)                  │
│  Borders:        border-slate-800 (#1e293b) / border-slate-700 (#334155)              │
│  Brand Primary:  brand-600 (#2563eb) → brand-500 (#3b82f6)                            │
│  AI Highlights:  violet-600 (#7c3aed) → fuchsia-500 (#d946ef)                          │
│  Typography:     Inter / System Sans-Serif, Tabular Numbers for Timers                 │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. 14 CANONICAL NODE ARCHETYPES — VISUAL SPECIFICATION

Every workflow node on the canvas reflects one of the 14 canonical node types defined in Stage 3 (`EnterpriseWorkflowNodeRegistryService`). Each node archetype features distinct color coding, icon badges, and input/output port definitions:

| Archetype | Accent Color | Border / Glow | Icon | Description & Ports |
|---|---|---|---|---|
| **`TRIGGER`** | Cyan | `border-cyan-500/50` | `Zap` | Workflow entry point (Schedule, Webhook, Event). 0 input, 1 output. |
| **`ACTION`** | Indigo | `border-indigo-500/50` | `Play` | Domain executor step (CRM, Email, HTTP, Stripe). 1 input, 1 output. |
| **`CONDITION`** | Amber | `border-amber-500/50` | `GitBranch` | Binary or AST evaluation node. 1 input, 2 outputs (`true`, `false`). |
| **`DELAY`** | Violet | `border-violet-500/50` | `Clock` | Fixed or calendar wait state. 1 input, 1 output. |
| **`APPROVAL`** | Orange | `border-orange-500/50` | `ShieldCheck` | Human-in-the-loop approval step. 1 input, 2 outputs (`approved`, `rejected`). |
| **`FORK`** | Sky | `border-sky-500/50` | `GitFork` | Parallel branching gateway. 1 input, N outputs. |
| **`JOIN`** | Emerald | `border-emerald-500/50` | `GitMerge` | Parallel synchronization gateway. N inputs, 1 output. |
| **`LOOP`** | Rose | `border-rose-500/50` | `RotateCw` | Iteration controller over collections. 1 input, 2 outputs (`loop`, `done`). |
| **`TRANSFORM`** | Teal | `border-teal-500/50` | `FileCode` | Data mapping and payload transformation. 1 input, 1 output. |
| **`SUB_WORKFLOW`** | Fuchsia | `border-fuchsia-500/50` | `Layers` | Invocation of nested workflow DAG. 1 input, 1 output. |
| **`SWITCH`** | Yellow | `border-yellow-500/50` | `ListFilter` | Multi-way branching based on discrete value. 1 input, N labeled outputs. |
| **`WEBHOOK`** | Blue | `border-blue-500/50` | `Webhook` | Outbound external webhook dispatch. 1 input, 1 output. |
| **`EVENT`** | Green | `border-green-500/50` | `Activity` | Internal domain event publication. 1 input, 1 output. |
| **`END`** | Slate | `border-slate-500/50` | `CheckCircle2` | Terminal step of workflow branch. 1 input, 0 output. |

---

## 3. CANVAS INTERACTION SPECIFICATION

```
             ┌───────────────────────────────────────────────┐
             │ Node Card: 260px wide, rounded-xl             │
             │ [Icon]  Verify ICP Fit           [Status Dot] │
             │ Type: ACTION • CRM Adapter                    │
             │ Parameters: { minScore: 80 }                  │
             └───────────────────────┬───────────────────────┘
                                     │
                     Orthogonal Bézier Connector Curve
                        (stroke: #475569, width: 2)
                                     │
                                     ▼
             ┌───────────────────────┴───────────────────────┐
             │ Node Card: High-Value Gate                    │
             │ [Icon]  Score > 80?                           │
             │ Output Ports: [True (Green)]   [False (Gray)] │
             └───────────┬───────────────────────┬───────────┘
                         │                       │
                         ▼                       ▼
```

### Canvas Interaction Behaviors:
- **Node Dragging:** Nodes snap to an underlying 16px grid. Moving a node updates its `(x, y)` coordinates in the active graph state.
- **Edge Drawing:** Clicking on an output port begins an edge path. Moving the cursor renders a live dashed line. Releasing over a valid target input port commits the edge. Self-loops are disallowed.
- **Edge Styling:** Edges render as smooth cubic Bézier curves:
  $$\text{Path} = M(x_1, y_1)\; C(x_1, y_1 + \Delta y / 2),\; (x_2, y_2 - \Delta y / 2),\; (x_2, y_2)$$
  Conditional edges carry distinct badges (`True` in emerald, `False` in slate).
- **Zoom & Pan Controls:** Floating toolbar with Zoom In (+10%), Zoom Out (-10%), Fit to Viewport, Reset (100%), and Pan Mode toggle.
- **Interactive Mini-Map:** Located in the bottom-right corner (180px × 120px) showing high-level cluster layout and current visible viewport rectangle.

---

## 4. CONTEXTUAL DRAWER & PANEL INTERACTIONS

### 4.1 Node Properties Inspector (Right Slide-Over)
- Appears whenever a node is selected on the canvas.
- Features four structured tabs:
  1. **General:** Node name, description, archetype, enabled status.
  2. **Configuration:** Dynamic JSON/form fields based on node archetype (e.g., target URL for HTTP, timeout duration for DELAY, consensus policy for APPROVAL).
  3. **Error Handling & Retry:** Maximum retry count, backoff strategy (`EXPONENTIAL`, `FIXED`), fallback route.
  4. **Security & Permissions:** Required role (`SUPERADMIN`, `ADMIN`, `MANAGER`, `OPERATOR`) to execute or inspect this step.

### 4.2 Graph Validation Drawer (Bottom Slide-Up Tray)
- Automatically evaluates the DAG whenever changes occur.
- Lists error badges (`No Terminal Node`, `Orphan Node Detected`, `Cycle Detected`, `Missing Required Config`).
- Clicking any error badge immediately centers the viewport onto the offending node and highlights it with a pulsing red border.

### 4.3 Live Execution State Overlay
- When viewing an active or past execution (`/workflows/executions/:id`), the canvas switches to **Execution Mode**:
  - `RUNNING` nodes display an animated blue pulsing halo.
  - `COMPLETED` nodes render with an emerald checkmark badge.
  - `FAILED` nodes display a crimson ring and error tooltip.
  - `WAITING` (Approval/Delay) nodes display an amber clock with a countdown timer.
  - Clicking any node opens its exact step execution logs and duration metrics.

---

## 5. ACCESSIBILITY (WCAG 2.1 AA) SPECIFICATION

- **Keyboard Navigation:** Users can navigate between nodes using `Tab` and `Shift+Tab`. Pressing `Enter` opens the node inspector. Pressing `Delete` or `Backspace` removes the selected node after confirmation.
- **Color Contrast:** All text tokens meet minimum 4.5:1 contrast ratios against `bg-surface-950` and `bg-surface-900`.
- **Focus Rings:** Interactive elements feature high-visibility 2px focus rings (`focus:ring-2 focus:ring-brand-500 focus:outline-none`).
- **Screen Reader Support:** All SVG icons include accessible titles, and status indicators have corresponding `aria-label` descriptors.
