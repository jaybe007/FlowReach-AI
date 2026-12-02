# FLOWREACH AI — PHASE 21, STAGE 11 API INTEGRATION DOCUMENTATION
## ENTERPRISE WORKFLOW STUDIO — FRONTEND API CLIENT REFERENCE & CONTRACT SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 11 of 14 — Enterprise Workflow Studio — Advanced Web Application & Visual Orchestration Interface  
**Date:** 27 November 2026  
**Status:** SPECIFICATION CERTIFIED  

---

## 1. OVERVIEW & CENTRALIZED CLIENT ARCHITECTURE

All frontend interactions in the **Enterprise Workflow Studio** interface route through three modular API clients:
1. `workflow.api.ts`: Core definitions, graph manipulation, versioning, publishing, execution monitoring, and connector registry.
2. `workflow-ai.api.ts`: Stage 10 AI session management, prompt interpretation, clarification answering, synthesis, optimization, simulation, and self-healing diagnostics.
3. `workflow-approval.api.ts`: Stage 9 Human-in-the-Loop approval requests, consensus evaluations, interactive forms, and SLA watchdog timers.

Requests automatically include JWT Bearer tokens and the active organization header (`X-Tenant-Id: <organisationId>`), preventing cross-tenant leakage.

---

## 2. CORE WORKFLOW DEFINITIONS & GRAPH APIS

### 2.1 Retrieve High-Level Studio Telemetry
- **Method & Path:** `GET /api/v1/enterprise-workflows/stats`
- **Response:**
  ```json
  {
    "totalWorkflows": 8,
    "publishedWorkflows": 5,
    "draftWorkflows": 3,
    "activeWorkflows": 5,
    "totalExecutions": 524,
    "successfulExecutions": 498,
    "failedExecutions": 26,
    "runningExecutions": 3,
    "pendingApprovals": 4,
    "slaBreaches": 1,
    "avgDurationMs": 1420,
    "successRate": 95.0
  }
  ```

### 2.2 Save Canvas Graph Snapshot
- **Method & Path:** `PUT /api/v1/enterprise-workflows/:id/graph`
- **Request Body:**
  ```json
  {
    "nodes": [
      {
        "id": "node-1",
        "nodeKey": "trigger_lead",
        "name": "Lead Webhook",
        "type": "trigger",
        "x": 100,
        "y": 100,
        "config": { "triggerEvent": "lead.created" },
        "timeoutSeconds": 300
      }
    ],
    "edges": [
      {
        "id": "edge-1",
        "sourceNodeKey": "trigger_lead",
        "targetNodeKey": "verify_score",
        "label": "On Received"
      }
    ]
  }
  ```

### 2.3 Run Deterministic Graph Validation
- **Method & Path:** `POST /api/v1/enterprise-workflows/:id/validate`
- **Response:**
  ```json
  {
    "isValid": true,
    "hasCycles": false,
    "terminalNodeKeys": ["conclude_pipeline"],
    "unreachableNodeKeys": [],
    "errors": [],
    "warnings": []
  }
  ```

---

## 3. VERSIONING & PUBLISHING APIS

### 3.1 Compare Two Versions
- **Method & Path:** `GET /api/v1/enterprise-workflows/:id/versions/compare?v1=1&v2=2`
- **Response:**
  ```json
  {
    "v1": 1,
    "v2": 2,
    "addedNodes": [{ "nodeKey": "approval_gate", "type": "approval" }],
    "removedNodes": [],
    "modifiedNodes": [{ "nodeKey": "verify_score", "changes": ["expression updated"] }],
    "summary": {
      "nodesAddedCount": 1,
      "nodesRemovedCount": 0,
      "nodesModifiedCount": 1,
      "edgesAddedCount": 2,
      "edgesRemovedCount": 1
    }
  }
  ```

### 3.2 Publish Draft Version Atomically
- **Method & Path:** `POST /api/v1/enterprise-workflows/:id/versions/:versionId/publish`
- **Request Body:**
  ```json
  {
    "changeSummary": "Promoted to production with manager approval clearance gate."
  }
  ```

---

## 4. EXECUTION MONITORING & STEP RUN TRACE APIS

### 4.1 Execution Control Endpoints
- **Pause Execution:** `POST /api/v1/enterprise-workflows/executions/:id/pause`
- **Resume Execution:** `POST /api/v1/enterprise-workflows/executions/:id/resume`
- **Cancel Execution:** `POST /api/v1/enterprise-workflows/executions/:id/cancel`
- **Retry Execution:** `POST /api/v1/enterprise-workflows/executions/:id/retry`

### 4.2 Step Run Details & Console Logs
- **Method & Path:** `GET /api/v1/enterprise-workflows/executions/:id/steps`
- **Response:**
  ```json
  {
    "executionId": "exec_7a8f9b01",
    "count": 3,
    "data": [
      {
        "id": "sr_1",
        "nodeKey": "trigger_lead",
        "status": "completed",
        "durationMs": 140,
        "logs": [
          { "timestamp": "2026-11-27T08:00:00Z", "level": "INFO", "message": "Webhook payload ingested" }
        ]
      }
    ]
  }
  ```

---

## 5. CONNECTORS & CREDENTIAL VAULT APIS

- **Get Supported Catalog:** `GET /api/v1/enterprise-workflows/connectors/catalog`
- **List Configured Connectors:** `GET /api/v1/enterprise-workflows/connectors`
- **Test Connector Health:** `POST /api/v1/enterprise-workflows/connectors/:id/test`
  Returns round-trip latency (`latencyMs`) and HTTP status.
