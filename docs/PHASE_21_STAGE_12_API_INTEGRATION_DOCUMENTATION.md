# FLOWREACH AI — PHASE 21, STAGE 12
## MOBILE API INTEGRATION & CLIENT CONTRACT DOCUMENTATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 12 of 14 — Enterprise Mobile Workflow Application & Cross-Platform Orchestration  
**Status:** COMPLETE & PRODUCTION-READY  

---

## 1. INTEGRATION ARCHITECTURE OVERVIEW

The FlowReach AI Mobile Workflow Application interacts with the NestJS API backend (`apps/api`) via a dedicated, hardened REST client layer encapsulated within `mobileWorkflowService` (`apps/mobile/src/services/workflow.service.ts`).

All mobile requests strictly adhere to FlowReach AI's Zero-Trust Multi-Tenancy Architecture, ensuring complete tenant isolation, hardware-backed token authorization, and network resilience.

### Required HTTP Headers on Mobile Requests
```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
X-Tenant-Id: <CURRENT_ORGANIZATION_ID>
X-Client-Platform: mobile_react_native
X-Device-Id: <SECURE_DEVICE_UUID>
Content-Type: application/json
Accept: application/json
```

---

## 2. API ENDPOINTS & SCHEMAS

### 2.1 Workflow Operations Telemetry & KPIs
- **Endpoint:** `GET /enterprise-workflows/stats`
- **Description:** Returns real-time aggregate statistics for active tenant workflows, running cluster executions, pending HITL approvals, and SLA health.
- **Response `200 OK`:**
```json
{
  "totalWorkflows": 12,
  "publishedWorkflows": 8,
  "draftWorkflows": 4,
  "activeWorkflows": 8,
  "runningExecutions": 5,
  "totalExecutions": 1450,
  "successfulExecutions": 1395,
  "failedExecutions": 55,
  "pendingApprovals": 6,
  "slaBreaches": 1,
  "avgDurationMs": 1650,
  "successRate": 96.2
}
```

### 2.2 Workflow Catalog & Definitions
- **Endpoint:** `GET /enterprise-workflows`
- **Query Params:** `department` (optional), `status` (optional), `search` (optional)
- **Response `200 OK`:**
```json
{
  "items": [
    {
      "id": "wf-demo-1",
      "name": "Enterprise Lead Scoring & VIP Routing",
      "description": "Scores incoming high-value leads and alerts Director via Telegram.",
      "status": "active",
      "department": "sales",
      "category": "general",
      "tags": ["leads", "vip", "crm"],
      "activeVersion": 2,
      "totalExecutions": 245,
      "successfulExecutions": 238,
      "failedExecutions": 7,
      "lastExecutedAt": "2026-11-27T07:30:00.000Z",
      "createdAt": "2026-11-20T10:00:00.000Z"
    }
  ],
  "total": 1
}
```

### 2.3 Visual DAG Flowchart Hierarchy
- **Endpoint:** `GET /enterprise-workflows/:id/graph`
- **Description:** Returns the linearized DAG nodes and directed edges for vertical hierarchical mobile rendering.
- **Response `200 OK`:**
```json
{
  "nodes": [
    {
      "id": "n1",
      "nodeKey": "trigger_inbound",
      "name": "Inbound Lead Webhook",
      "type": "trigger",
      "x": 0,
      "y": 0,
      "config": { "event": "lead.created" }
    },
    {
      "id": "n2",
      "nodeKey": "verify_icp",
      "name": "Verify ICP Score >= 80",
      "type": "condition",
      "x": 0,
      "y": 1,
      "config": { "expression": "leadScore >= 80" }
    },
    {
      "id": "n3",
      "nodeKey": "manager_approval",
      "name": "Manager Approval Gate",
      "type": "approval",
      "x": 0,
      "y": 2,
      "config": { "consensus": "ALL_APPROVE", "slaHours": 24 },
      "requiresApproval": true,
      "timeoutSeconds": 86400
    }
  ],
  "edges": [
    { "id": "e1", "sourceNodeKey": "trigger_inbound", "targetNodeKey": "verify_icp" },
    { "id": "e2", "sourceNodeKey": "verify_icp", "targetNodeKey": "manager_approval", "label": "True" }
  ]
}
```

### 2.4 Human-In-The-Loop Approval Inbox
- **Endpoint:** `GET /enterprise-workflows/approvals/inbox`
- **Description:** Retrieves pending human review gates assigned to the authenticated user or their roles.
- **Response `200 OK`:**
```json
{
  "items": [
    {
      "id": "req_appr_001",
      "executionId": "exec_mob_02",
      "workflowName": "Customer Refund Clearance (HITL & SLA)",
      "approvalTitle": "Approve $1,850 Refund to FinTech Global Ltd",
      "requestingUserName": "Sarah Jenkins (Billing Lead)",
      "priority": "URGENT",
      "status": "PENDING",
      "chainLevel": 1,
      "maxChainLevels": 2,
      "remainingMinutes": 45,
      "isBreached": false,
      "contextSummary": "3-year contract cancellation requested due to regional restructuring. Approved by VP Finance.",
      "createdAt": "2026-11-27T06:00:00.000Z"
    }
  ]
}
```

### 2.5 Approval Decision Submission
- **Endpoint:** `POST /enterprise-workflows/approvals/requests/:id/decisions`
- **Request Body:**
```json
{
  "decision": "APPROVE",
  "reason": "Verified contract terms and approved discount exception via mobile."
}
```
- **Response `201 Created`:**
```json
{
  "success": true,
  "requestId": "req_appr_001",
  "decision": "APPROVE",
  "recordedAt": "2026-11-27T08:00:00.000Z"
}
```

### 2.6 Approval Delegation & Clarification Requests
- **Delegation:** `POST /enterprise-workflows/approvals/requests/:id/delegate`
```json
{
  "delegateToUserId": "usr_deputy_director",
  "reason": "Delegated during executive summit travel."
}
```
- **Clarification:** `POST /enterprise-workflows/approvals/requests/:id/clarify`
```json
{
  "questions": "Please provide the signed addendum and billing confirmation."
}
```

### 2.7 Execution Monitoring & Lifecycle Controls
- **List Executions:** `GET /enterprise-workflows/executions?status=running`
- **Execution Details & Step Logs:** `GET /enterprise-workflows/executions/:id`
- **Lifecycle Control Dispatches:** `POST /enterprise-workflows/executions/:id/:action`
  - Valid actions: `pause`, `resume`, `cancel`, `retry`.
  - Dispatches immediate state machine command to cluster orchestrator.

### 2.8 Domain Templates & Instantiation
- **List Templates:** `GET /enterprise-workflows/templates`
- **Instantiate Template:** `POST /enterprise-workflows/templates/:id/instantiate`
  - Body: `{ "name": "VIP Lead Enrichment (Sales Draft)" }`
  - Returns newly created workflow ID ready for customization.

### 2.9 Cluster Analytics & SLA Trends
- **Endpoint:** `GET /enterprise-workflows/analytics?timeframe=7d`
- **Response `200 OK`:**
```json
{
  "timeframe": "7d",
  "totalExecutions": 842,
  "successRate": 96.4,
  "meanTimeToExecutionMs": 1350,
  "slaCompliancePercent": 98.2,
  "dailyExecutions": [
    { "date": "Mon", "total": 110, "failed": 4 }
  ],
  "statusBreakdown": {
    "completed": 812,
    "failed": 23,
    "waiting": 5,
    "running": 2
  }
}
```

---

## 3. ERROR HANDLING & RESILIENCE SPECIFICATION

1. **HTTP 401 Unauthorized:** Refresh JWT via mobile auth context or transition user to `LoginScreen`.
2. **HTTP 403 Forbidden:** Tenant context violation or lack of role permissions. Surfaced via modal alert without app crash.
3. **HTTP 429 Rate Limit:** Exponential backoff retry with jitter (`200ms`, `500ms`, `1200ms`).
4. **Network Offline (Socket Disconnect):** `mobileWorkflowService` transparently serves cached snapshots for catalog, statistics, and flowchart hierarchies while alerting the user via the non-intrusive `OfflineBanner`.
5. **Strict Offline Gate:** Local commits of approval decisions are strictly prohibited while offline to prevent out-of-order state divergences.

---

**Certified by:** Cloud Current International Limited  
**API Architecture Lead:** FlowReach AI Core Team
