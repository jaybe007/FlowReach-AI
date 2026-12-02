# FlowReach AI — Phase 21 Enterprise Workflow API Reference
## REST API Endpoints, Request/Response Payloads & Tenant Authorization

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Base Route:** `/api/v1/enterprise-workflows` (Alias: `/api/v1/workflows/enterprise`)  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** Stage 3 of 14 — Enterprise Workflow Definition, Versioning & Visual Builder Backend  
**Version:** 1.0.0  
**Timestamp:** 2026-11-25T14:40:00+01:00  

---

## 1. Executive Summary

This reference document defines the complete REST API specification for defining, modifying, validating, versioning, and publishing enterprise workflows in FlowReach AI.

All endpoints are strictly authenticated and tenant-isolated via:
- `JwtAuthGuard`: Validates bearer token signature and active user session.
- `TenantGuard`: Enforces active organisation membership from `X-Tenant-Id` header or token context.
- `TransformInterceptor`: Envelopes all successful responses into the standard FlowReach AI response envelope:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "data": { ... },
    "timestamp": "2026-11-25T14:40:00.000Z"
  }
  ```

---

## 2. API Endpoint Inventory

| Method | Endpoint Path | Summary | Guards / Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/node-types` | List all 14 canonical node archetypes with port specifications | JWT, TenantGuard |
| `GET` | `/node-types/:type` | Get schema and builder specs for single archetype | JWT, TenantGuard |
| `GET` | `/stats` | High-level metrics, counts, and department distributions | JWT, TenantGuard |
| `GET` | `/` | List and search workflows with pagination and filters | JWT, TenantGuard |
| `POST` | `/` | Create a new workflow definition with initial draft v1 | JWT, TenantGuard |
| `GET` | `/:id` | Retrieve workflow details, published version, and draft info | JWT, TenantGuard |
| `PATCH`| `/:id` | Update workflow metadata (name, description, tags, status) | JWT, TenantGuard |
| `DELETE`| `/:id` | Safely delete an unpublished draft workflow | JWT, TenantGuard |
| `POST` | `/:id/archive` | Archive a workflow to pause execution | JWT, TenantGuard |
| `POST` | `/:id/restore` | Restore an archived workflow back to active or draft | JWT, TenantGuard |
| `GET` | `/:id/graph` | Retrieve visual canvas graph snapshot for React builder | JWT, TenantGuard |
| `PUT` | `/:id/graph` | Save complete canvas graph snapshot into current draft | JWT, TenantGuard |
| `POST` | `/:id/nodes` | Add a single node to current draft | JWT, TenantGuard |
| `PATCH`| `/:id/nodes/:nodeId`| Update node position, configuration, or retry policy | JWT, TenantGuard |
| `DELETE`| `/:id/nodes/:nodeId`| Remove node and cascade delete its connecting edges | JWT, TenantGuard |
| `POST` | `/:id/edges` | Add a directed edge between two nodes in draft | JWT, TenantGuard |
| `PATCH`| `/:id/edges/:edgeId`| Update edge ports, condition expression, or label | JWT, TenantGuard |
| `DELETE`| `/:id/edges/:edgeId`| Remove directed edge from draft | JWT, TenantGuard |
| `POST` | `/:id/validate` | Execute structural graph integrity & Kahn's DAG cycle detection | JWT, TenantGuard |
| `POST` | `/:id/versions` | Create or branch a new editable draft version | JWT, TenantGuard |
| `GET` | `/:id/versions` | List all historical published and draft versions | JWT, TenantGuard |
| `GET` | `/:id/versions/compare`| Compare two versions and return structured diff | JWT, TenantGuard |
| `GET` | `/:id/versions/:versionId`| Get specific version with complete nodes and edges | JWT, TenantGuard |
| `POST` | `/:id/versions/:versionId/publish`| Atomically publish validated draft with immutability guarantees | JWT, TenantGuard |

---

## 3. Detailed Request & Response Specifications

### 3.1. Create Enterprise Workflow
- **Route:** `POST /api/v1/enterprise-workflows`
- **Request Headers:**
  - `Authorization: Bearer <jwt-token>`
  - `X-Tenant-Id: <organisation-uuid>`
- **Request Body:**
  ```json
  {
    "name": "Vendor Onboarding & Risk Assessment",
    "description": "Automated vetting, credit check, and contract generation",
    "department": "procurement",
    "category": "approval",
    "tags": ["vendor", "compliance", "p1"]
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "statusCode": 201,
    "data": {
      "id": "wf-849c-491a",
      "organisationId": "org-tenant-alpha-001",
      "name": "Vendor Onboarding & Risk Assessment",
      "department": "procurement",
      "category": "approval",
      "status": "draft",
      "activeVersion": 1,
      "draftVersion": {
        "id": "ver-39ba-411a",
        "version": 1,
        "definitionHash": "9b12a...7c",
        "isPublished": false
      }
    }
  }
  ```

### 3.2. Retrieve Canvas Graph Snapshot
- **Route:** `GET /api/v1/enterprise-workflows/:id/graph`
- **Query Parameters:** `version` (optional integer: specific version, defaults to draft or published)
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "data": {
      "workflow": {
        "id": "wf-849c-491a",
        "name": "Vendor Onboarding & Risk Assessment",
        "status": "draft",
        "department": "procurement"
      },
      "version": {
        "id": "ver-39ba-411a",
        "version": 1,
        "isPublished": false,
        "definitionHash": "9b12a...7c",
        "canvasViewport": { "x": 0, "y": 0, "zoom": 1 }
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
          "availableOutputPorts": [{ "id": "default", "name": "Start Flow", "type": "main" }]
        },
        {
          "nodeKey": "end_terminal",
          "nodeType": "end",
          "label": "End Flow",
          "positionX": 500,
          "positionY": 200,
          "config": { "executionStatus": "completed" },
          "availableInputPorts": [{ "id": "default", "name": "End Execution", "type": "main" }],
          "availableOutputPorts": []
        }
      ],
      "edges": [
        {
          "edgeKey": "edge_start_to_end",
          "sourceNodeKey": "trigger_start",
          "targetNodeKey": "end_terminal",
          "sourcePort": "default",
          "targetPort": "default"
        }
      ]
    }
  }
  ```

### 3.3. Save Complete Canvas Graph
- **Route:** `PUT /api/v1/enterprise-workflows/:id/graph`
- **Request Body:**
  ```json
  {
    "nodes": [
      {
        "nodeKey": "trigger_1",
        "nodeType": "trigger",
        "label": "Invoice Ingested",
        "positionX": 100,
        "positionY": 150,
        "config": { "triggerType": "event", "eventName": "invoice.received" }
      },
      {
        "nodeKey": "approval_cfo",
        "nodeType": "approval",
        "label": "CFO Signoff",
        "positionX": 350,
        "positionY": 150,
        "config": { "approvalTitle": "Approve Large Invoice", "requiredRole": "cfo" }
      },
      {
        "nodeKey": "end_1",
        "nodeType": "end",
        "label": "Done",
        "positionX": 600,
        "positionY": 150,
        "config": {}
      }
    ],
    "edges": [
      { "edgeKey": "e1", "sourceNodeKey": "trigger_1", "targetNodeKey": "approval_cfo", "sourcePort": "default", "targetPort": "default" },
      { "edgeKey": "e2", "sourceNodeKey": "approval_cfo", "targetNodeKey": "end_1", "sourcePort": "approved", "targetPort": "default" }
    ],
    "viewport": { "x": 0, "y": 0, "zoom": 1.1 },
    "changeSummary": "Added CFO approval requirement for invoices"
  }
  ```
- **Response (200 OK):** Returns the persisted graph snapshot with updated `definitionHash`.

### 3.4. Validate Workflow Graph
- **Route:** `POST /api/v1/enterprise-workflows/:id/validate`
- **Response (200 OK - Valid Graph):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "data": {
      "isValid": true,
      "errors": [],
      "warnings": []
    }
  }
  ```
- **Response (200 OK - Graph with Structural Errors):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "data": {
      "isValid": false,
      "errors": [
        {
          "errorCode": "DAG_CYCLE_DETECTED",
          "message": "Graph contains an invalid cyclic dependency involving nodes: [act_a, act_b].",
          "category": "topology",
          "severity": "error",
          "suggestedCorrection": "Remove circular edges. Use bounded Loop nodes for iteration instead of graph cycles."
        }
      ],
      "warnings": [
        {
          "errorCode": "ORPHAN_NODE",
          "message": "Node 'node_unused' (Unused Step) is disconnected from graph.",
          "targetId": "node_unused",
          "category": "connectivity",
          "severity": "warning"
        }
      ]
    }
  }
  ```

### 3.5. Compare Workflow Versions
- **Route:** `GET /api/v1/enterprise-workflows/:id/versions/compare?v1=1&v2=2`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "data": {
      "workflowId": "wf-849c-491a",
      "version1": 1,
      "version2": 2,
      "nodesAdded": ["webhook_notify"],
      "nodesRemoved": [],
      "nodesModified": [
        {
          "nodeKey": "approval_cfo",
          "changedFields": ["config"],
          "configDiff": {
            "requiredRole": { "before": "finance_manager", "after": "cfo" }
          }
        }
      ],
      "edgesAdded": ["e3"],
      "edgesRemoved": [],
      "edgesModified": [],
      "summary": {
        "totalNodesV1": 2,
        "totalNodesV2": 3,
        "totalEdgesV1": 1,
        "totalEdgesV2": 2
      }
    }
  }
  ```

### 3.6. Publish Workflow Version
- **Route:** `POST /api/v1/enterprise-workflows/:id/versions/:versionId/publish`
- **Request Body:**
  ```json
  {
    "changeSummary": "Production Release v1.0 — Signed off by Architecture Board"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "data": {
      "message": "Workflow version 1 published successfully.",
      "workflow": {
        "id": "wf-849c-491a",
        "name": "Vendor Onboarding & Risk Assessment",
        "status": "active",
        "activeVersion": 1,
        "department": "procurement",
        "category": "approval"
      },
      "version": {
        "id": "ver-39ba-411a",
        "version": 1,
        "isPublished": true,
        "publishedAt": "2026-11-25T14:40:00.000Z",
        "publishedByUserId": "user-alpha-lead-01",
        "definitionHash": "9b12a7c4...81e",
        "changeSummary": "Production Release v1.0 — Signed off by Architecture Board"
      }
    }
  }
  ```
- **Error Response (400 Bad Request — If already published):**
  ```json
  {
    "success": false,
    "statusCode": 400,
    "message": "Version 1 is already published. Published versions are immutable. Create a new draft version to publish changes.",
    "timestamp": "2026-11-25T14:40:00.000Z"
  }
  ```
