# FLOWREACH AI — PHASE 21, STAGE 11 VISUAL WORKFLOW DESIGNER SPECIFICATION
## INTERACTIVE DAG CANVAS, NODE PALETTE & GRAPH RUNTIME MANUAL

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 11 of 14 — Enterprise Workflow Studio — Advanced Web Application & Visual Orchestration Interface  
**Date:** 27 November 2026  
**Status:** SPECIFICATION CERTIFIED  

---

## 1. VISUAL WORKFLOW CANVAS OVERVIEW

The **Visual Workflow Designer** is the central workstation component of Phase 21, Stage 11. It provides a drag-and-drop, interactive canvas where enterprise workflow architects can construct, connect, configure, validate, and simulate complex Directed Acyclic Graphs (DAGs).

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        VISUAL CANVAS RUNTIME TOPOLOGY                                  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  Canvas Viewport:    Infinite 2D Workspace with Pan & Zoom (0.3x - 2.0x)               │
│  Grid Alignment:     Snaps node coordinates (x, y) to 16px increments                  │
│  Connection Engine:  SVG Cubic Bézier Paths with directional arrowheads                │
│  Node Archetypes:    14 Canonical Types (Trigger, Action, Condition, Approval, etc.)    │
│  State Management:   Immutable history stack supporting Undo (Ctrl+Z) & Redo (Ctrl+Y)  │
│  Properties Drawer:  Contextual right slide-over for node attributes and retries       │
│  Validation Engine:  Kahn cycle detection and terminal node reachability analysis      │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. DRAG-AND-DROP COORDINATE ENGINE & GRID SNAPPING

### 2.1 Coordinate Transformation Matrix
The visual canvas decouples DOM mouse coordinates from virtual graph coordinates using an affine transformation:
$$\text{Graph}_X = \frac{\text{Mouse}_X - \text{CanvasOrigin}_X - \text{Pan}_X}{\text{Zoom}} - \text{DragOffset}_X$$
$$\text{Graph}_Y = \frac{\text{Mouse}_Y - \text{CanvasOrigin}_Y - \text{Pan}_Y}{\text{Zoom}} - \text{DragOffset}_Y$$

### 2.2 16px Grid Snapping Formula
To maintain visual alignment across nodes:
$$\text{Snapped}_X = \text{round}\left(\frac{\text{Graph}_X}{16}\right) \times 16$$
$$\text{Snapped}_Y = \text{round}\left(\frac{\text{Graph}_Y}{16}\right) \times 16$$
This guarantees that node coordinates always map cleanly to standard integer increments when persisted to Model 277 (`EnterpriseWorkflowNode`).

---

## 3. ORTHOGONAL & SMOOTH BÉZIER CONNECTOR MATH

Connecting edges are rendered dynamically within an overlay SVG layer:

```
[Source Node (x1, y1)] ──► [Port (sx, sy)]
                                  │
                                  C1 (sx + dx, sy)
                                  │
                                  C2 (tx - dx, ty)
                                  │
                                  ▼
                        [Port (tx, ty)] ──► [Target Node (x2, y2)]
```

### 3.1 Path Generation Formula
For a connection between source node $(x_1, y_1)$ and target node $(x_2, y_2)$ with width 260px and height 80px:
- Source Right Port: $sx = (x_1 + 260) \times \text{zoom} + \text{pan}_x$, $sy = (y_1 + 40) \times \text{zoom} + \text{pan}_y$
- Target Left Port: $tx = x_2 \times \text{zoom} + \text{pan}_x$, $ty = (y_2 + 40) \times \text{zoom} + \text{pan}_y$
- Control Distance: $dx = \max(40, (tx - sx) / 2)$
- SVG Path Command:
  $$\text{d} = M(sx, sy)\; C(sx + dx, sy),\; (tx - dx, ty),\; (tx, ty)$$

Conditional branches append visual labels directly at the curve midpoint:
$$\text{Mid}_X = \frac{sx + tx}{2}, \quad \text{Mid}_Y = \frac{sy + ty}{2} - 8$$

---

## 4. 14 CANONICAL NODE ARCHETYPES IMPLEMENTATION

The palette and canvas support all 14 canonical node types defined in Stage 3:

| Archetype | Icon | Accent | Primary Output Ports | Common Configuration Fields |
|---|---|---|---|---|
| `trigger` | `Zap` | Cyan | Outbound (default) | `triggerEvent`, `cronExpression`, `debounceSeconds` |
| `action` | `Play` | Indigo | Outbound (default) | `adapter` (`crm`, `sales`, `finance`), `actionType`, `params` |
| `condition` | `GitBranch` | Amber | `true`, `false` | `expression` (AST rules, e.g. `leadScore >= 80`) |
| `delay` | `Clock` | Violet | Outbound (default) | `durationSeconds`, `businessCalendar`, `timeZone` |
| `approval` | `ShieldCheck` | Orange | `approved`, `rejected` | `consensusPolicy`, `slaHours`, `requiresApproval: true` |
| `fork` | `GitFork` | Sky | N branch outputs | `branches: string[]` |
| `join` | `GitMerge` | Emerald | Outbound (default) | `joinPolicy` (`ALL`, `ANY`, `N_OF_M`), `expectedHops` |
| `loop` | `RotateCw` | Rose | `loop`, `done` | `collectionExpression`, `maxIterations` |
| `transform` | `FileCode` | Teal | Outbound (default) | `mappingTemplate`, `outputSchema` |
| `sub_workflow`| `Layers` | Fuchsia | Outbound (default) | `targetWorkflowId`, `targetVersion` |
| `switch` | `ListFilter` | Yellow | Multiple custom outputs | `switchVariable`, `caseRoutes: Record<string, string>` |
| `webhook` | `Webhook` | Blue | Outbound (default) | `targetUrl`, `httpMethod`, `secretKeyVaultRef` |
| `event` | `Activity` | Green | Outbound (default) | `eventName`, `aggregateType`, `payloadMapping` |
| `end` | `CheckCircle2` | Slate | None (Terminal) | `finalStatus: 'COMPLETED' \| 'CANCELLED'` |

---

## 5. REAL-TIME GRAPH VALIDATION & ERROR RECOVERY

The visual designer connects to `POST /api/v1/enterprise-workflows/:id/validate` to enforce structural safety:

### Validation Rules Checked:
1. **Single Entry Point:** Graph must have exactly one root `TRIGGER` node.
2. **Terminal Node Reachability:** Every non-terminal branch must terminate at an `END` node.
3. **Acyclicity Guarantee:** Kahn's topological sort is executed to verify no circular edge loops exist.
4. **Orphan Node Detection:** Nodes with zero inputs and zero outputs are flagged.
5. **Config Schema Validation:** Essential parameters (e.g. valid URLs, valid expressions) are validated.

When an error occurs, the validation tray allows clicking the issue to center and highlight the offending node.
