# FlowReach AI — Phase 21 Graph Definition & DAG Reference
## Visual Canvas Representation, Port Contracts & Topological Validation

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Service:** `EnterpriseWorkflowGraphService`  
**Location:** `apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-graph.service.ts`  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** Stage 3 of 14 — Enterprise Workflow Definition, Versioning & Visual Builder Backend  
**Version:** 1.0.0  
**Timestamp:** 2026-11-25T14:45:00+01:00  

---

## 1. Executive Summary

In FlowReach AI Phase 21, workflow logic is modeled as a **Directed Acyclic Graph (DAG)** of interconnected computational steps.

The graph architecture solves two distinct requirements simultaneously:
1. **Relational Normalization:** Nodes and edges are stored in normalized PostgreSQL tables (`EnterpriseWorkflowNode` and `EnterpriseWorkflowEdge`) linked to an immutable version record, enabling relational querying, step-level indexing, and cascading deletes.
2. **Visual Canvas Serialization:** The backend serializes the graph into a format optimized for the future React visual canvas builder, complete with 2D Cartesian coordinates (`positionX`, `positionY`), viewport pan/zoom states, and dynamic port contracts.

---

## 2. Graph Data Model

### 2.1. Node Entity (`EnterpriseWorkflowNode`, Model 278)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `String` (UUID) | Primary key |
| `versionId` | `String` | Foreign key referencing parent `EnterpriseWorkflowVersion` |
| `nodeKey` | `String` | Stable alphanumeric identifier on canvas (e.g., `node_trigger_1`) |
| `nodeType` | `String` | Canonical archetype identifier (one of the 14 registered types) |
| `label` | `String` | User-facing display title on canvas node card |
| `description`| `String?` | Human-readable explanation of the step |
| `positionX` | `Float` | X coordinate in canvas space (pixels) |
| `positionY` | `Float` | Y coordinate in canvas space (pixels) |
| `domainAdapter` | `String?` | Target FlowReach domain (`crm`, `sales`, `finance`, etc.) |
| `actionName` | `String?` | Specific operation invoked within domain |
| `config` | `Json` | Archetype-specific configuration payload |
| `inputSchema` | `Json` | JSON Schema validating context variables consumed by node |
| `outputSchema`| `Json` | JSON Schema describing variables emitted into context |
| `retryPolicy` | `Json` | Retry configuration (`maxAttempts`, `backoff`, `initialIntervalMs`) |
| `timeoutSeconds`| `Int` | Step execution timeout ceiling (default 300s) |
| `isCompensation`| `Boolean` | Flags step as a Saga rollback compensation action |

### 2.2. Edge Entity (`EnterpriseWorkflowEdge`, Model 279)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `String` (UUID) | Primary key |
| `versionId` | `String` | Foreign key referencing parent `EnterpriseWorkflowVersion` |
| `edgeKey` | `String` | Stable alphanumeric identifier on canvas (e.g., `edge_1_to_2`) |
| `sourceNodeKey` | `String` | `nodeKey` of origin node |
| `targetNodeKey` | `String` | `nodeKey` of destination node |
| `sourcePort` | `String` | Source output port (`default`, `true`, `false`, `approved`, etc.) |
| `targetPort` | `String` | Target input port (`default`, `main`, etc.) |
| `conditionExpression` | `String?` | Dynamic AST expression required to traverse edge |
| `label` | `String?` | Optional text label rendered along edge line |

---

## 3. Visual Builder Canvas Contract

When the frontend visual studio requests a graph via `GET /api/v1/enterprise-workflows/:id/graph`, the backend dynamically decorates raw database nodes with registered port schemas from `EnterpriseWorkflowNodeRegistryService`:

```json
{
  "workflow": {
    "id": "wf-849c-491a",
    "name": "Procurement Requisition Pipeline",
    "status": "draft",
    "department": "procurement"
  },
  "version": {
    "id": "ver-39ba-411a",
    "version": 1,
    "isPublished": false,
    "definitionHash": "9b12a...7c",
    "canvasViewport": { "x": 0, "y": 0, "zoom": 1.0 }
  },
  "nodes": [
    {
      "nodeKey": "trigger_start",
      "nodeType": "trigger",
      "label": "Start Flow",
      "positionX": 100,
      "positionY": 200,
      "config": { "triggerType": "manual" },
      "availableInputPorts": [],
      "availableOutputPorts": [
        { "id": "default", "name": "Start Flow", "type": "main" }
      ]
    }
  ],
  "edges": []
}
```

This contract allows the React canvas to immediately render connection handles with port labels, enforcing valid drag-and-drop connections in the UI.

---

## 4. Graph Integrity & Topological Validation

Before any workflow version can be published, `EnterpriseWorkflowGraphService.validateGraph` executes comprehensive structural analysis:

```
┌────────────────────────────────────────────────────────┐
│             Pre-Flight Graph Validation                │
├────────────────────────────────────────────────────────┤
│ 1. Boundary Verification (Trigger >= 1, End >= 1)      │
├────────────────────────────────────────────────────────┤
│ 2. Key Uniqueness & Referencing (Zero dangling edges)  │
├────────────────────────────────────────────────────────┤
│ 3. Reachability BFS (Detect disconnected/orphans)      │
├────────────────────────────────────────────────────────┤
│ 4. Dead-End Detection (All paths lead to End node)     │
├────────────────────────────────────────────────────────┤
│ 5. Kahn's Algorithm (DAG Cycle Detection O(V + E))     │
├────────────────────────────────────────────────────────┤
│ 6. Bounded Loops (maxIterations <= 1000)               │
├────────────────────────────────────────────────────────┤
│ 7. Governance Gates (High-risk action approval check)  │
└────────────────────────────────────────────────────────┘
```

### 4.1. Kahn's Topological Sort Algorithm
To guarantee that workflows execute without infinite execution loops, Kahn's algorithm runs on every validation check:
1. Calculates in-degree for every node in $O(E)$.
2. Enqueues all nodes with in-degree 0.
3. Iteratively dequeues nodes, increments processed counter, and decrements in-degree of neighbor nodes.
4. If `processedCount < totalNodes`, a cycle exists.
5. Remaining nodes with `inDegree > 0` are explicitly identified and returned in the error payload:
   ```json
   {
     "errorCode": "DAG_CYCLE_DETECTED",
     "message": "Graph contains an invalid cyclic dependency involving nodes: [act_a, act_b].",
     "suggestedCorrection": "Remove circular edges. Use bounded Loop nodes for iteration instead of graph cycles."
   }
   ```

### 4.2. Bounded Iteration vs. Graph Cycles
Unrestricted circular edges ($A \to B \to A$) are strictly disallowed. Iterative workflows must use the canonical `loop` node archetype:
- `loop` nodes enforce `maxIterations` between 1 and 1,000.
- `loop` nodes expose dedicated `body` and `exit` ports.
- The engine processes loop iterations within a single bounded node state rather than cyclical graph traversal.

### 4.3. Reachability Analysis (BFS Traversal)
A breadth-first search traverses outward from all `trigger` nodes. Any nodes not discovered during traversal are flagged with `UNREACHABLE_NODE` warnings, alerting architects to disconnected logic prior to release.
