# FLOWREACH AI — PHASE 21 API DESIGN
## Enterprise RESTful Endpoints, Request/Response DTOs and Validation Schemas

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestraction Engine  
**Stage:** 1 — Architecture Discovery, System Analysis & Technical Blueprint  
**Status:** DRAFT FOR APPROVAL  

---

## 1. API ARCHITECTURE & CONTROLLER GROUPING

The Phase 21 API is exposed under `/api/v1/workflows/` and structured into seven (7) dedicated NestJS controllers protected by `JwtAuthGuard`, `TenantGuard`, and RBAC permissions.

```
/api/v1/workflows/
  ├── [EnterpriseWorkflowController]            --> Workflow definitions, CRUD, metadata
  ├── [EnterpriseWorkflowVersionController]     --> Versioning, DAG publishing, diffs
  ├── [EnterpriseWorkflowExecutionController]   --> Run orchestration, steps, replay
  ├── [EnterpriseWorkflowApprovalController]    --> Human governance, decision signoffs
  ├── [EnterpriseWorkflowTriggerController]     --> Domain events, webhooks, crons
  ├── [EnterpriseWorkflowAiController]          --> NL synthesis, optimization, insights
  └── [EnterpriseWorkflowConnectorController]   --> Third-party integrations & credentials
```

---

## 2. DETAILED ENDPOINT SPECIFICATIONS

### 2.1 EnterpriseWorkflowController (`/api/v1/workflows`)

#### `GET /api/v1/workflows`
- **Description:** Retrieve paginated list of workflows for the tenant.
- **Query Params:** `page` (default: 1), `limit` (default: 20), `department`, `status`, `search`.
- **Response `200 OK`:**
  ```json
  {
    "data": [
      {
        "id": "wf-uuid-1",
        "name": "High-Value Enterprise Onboarding",
        "description": "Cross-departmental deal-to-cash workflow",
        "department": "sales",
        "category": "lifecycle",
        "status": "active",
        "activeVersion": 2,
        "isLocked": false,
        "createdAt": "2026-11-25T10:00:00Z"
      }
    ],
    "meta": { "total": 24, "page": 1, "limit": 20 }
  }
  ```

#### `POST /api/v1/workflows`
- **Description:** Create a new enterprise workflow draft.
- **Request Body:**
  ```json
  {
    "name": "Procurement Over $10k Approval",
    "description": "Multi-tier approval and ERP PO creation",
    "department": "procurement",
    "category": "approval",
    "tags": ["finance", "procurement", "erp"]
  }
  ```
- **Response `201 Created`:** Created workflow entity.

#### `GET /api/v1/workflows/:id`
- **Description:** Retrieve complete workflow entity with active version DAG definition.

#### `PUT /api/v1/workflows/:id`
- **Description:** Update workflow metadata (name, description, tags, SLA policy).

#### `DELETE /api/v1/workflows/:id`
- **Description:** Soft-delete or archive workflow. Rejects deletion if active executions exist.

---

### 2.2 EnterpriseWorkflowVersionController (`/api/v1/workflows/:id/versions`)

#### `GET /api/v1/workflows/:id/versions`
- **Description:** List immutable published and draft versions.

#### `POST /api/v1/workflows/:id/versions/publish`
- **Description:** Compile, validate, and publish a new immutable version.
- **Request Body:**
  ```json
  {
    "changeSummary": "Added CFO dual-approval step for discounts > 20%",
    "canvasViewport": { "x": 120, "y": 80, "zoom": 1.2 },
    "nodes": [
      {
        "nodeKey": "trigger_1",
        "nodeType": "trigger",
        "label": "Deal Won",
        "positionX": 100,
        "positionY": 200,
        "config": { "eventName": "crm.deal.won" }
      }
    ],
    "edges": [
      {
        "edgeKey": "e1",
        "sourceNodeKey": "trigger_1",
        "targetNodeKey": "action_1"
      }
    ]
  }
  ```
- **Response `201 Created`:** Returns published `EnterpriseWorkflowVersion` with computed `definitionHash`.

---

### 2.3 EnterpriseWorkflowExecutionController (`/api/v1/workflows/executions`)

#### `POST /api/v1/workflows/:id/execute`
- **Description:** Manually trigger a workflow run.
- **Request Body:**
  ```json
  {
    "idempotencyKey": "manual-run-20261125-01",
    "triggerPayload": { "dealId": "deal-9981", "amount": 65000 }
  }
  ```
- **Response `202 Accepted`:** Returns execution instance with `status: "running"`.

#### `GET /api/v1/workflows/executions/:executionId`
- **Description:** Get execution state, variable store, and granular step timelines.

#### `POST /api/v1/workflows/executions/:executionId/retry-step`
- **Description:** Replay a failed step without re-running earlier completed steps.
- **Request Body:** `{ "nodeKey": "action_erp_post" }`

#### `POST /api/v1/workflows/executions/:executionId/cancel`
- **Description:** Immediately cancel running execution and trigger compensation rollback.

---

### 2.4 EnterpriseWorkflowApprovalController (`/api/v1/workflows/approvals`)

#### `GET /api/v1/workflows/approvals/inbox`
- **Description:** Get pending approvals assigned to the current user's role.

#### `POST /api/v1/workflows/approvals/:requestId/decide`
- **Description:** Submit human approval or rejection. Enforces four-eyes check.
- **Request Body:**
  ```json
  {
    "decision": "approved",
    "comments": "Approved 18% enterprise discount based on 3-year upfront commitment."
  }
  ```
- **Response `200 OK`:** Emits cryptographic signature and resumes workflow execution.

---

### 2.5 EnterpriseWorkflowTriggerController (`/api/v1/workflows/triggers`)

#### `POST /api/v1/workflows/triggers/webhook/:token`
- **Description:** Public webhook trigger endpoint.
- **Headers:** `X-FlowReach-Signature: <hmac>`, `X-FlowReach-Timestamp: <epoch>`.
- **Response `202 Accepted`:** Enqueued execution payload.

---

### 2.6 EnterpriseWorkflowAiController (`/api/v1/workflows/ai`)

#### `POST /api/v1/workflows/ai/synthesize`
- **Description:** Generate structured DAG nodes and edges from natural language.
- **Request Body:**
  ```json
  {
    "prompt": "When a P1 support ticket is opened, page the duty engineer on PagerDuty, post to Slack #incident-room, and request Support Director approval before escalating to engineering.",
    "department": "support"
  }
  ```
- **Response `200 OK`:** Complete validated DAG JSON ready for canvas rendering.

#### `GET /api/v1/workflows/:id/ai/insights`
- **Description:** Fetch AI-identified bottlenecks, redundant steps, and SLA predictions.

---

### 2.7 EnterpriseWorkflowConnectorController (`/api/v1/workflows/connectors`)

#### `GET /api/v1/workflows/connectors`
- **Description:** List configured integrations (Stripe, Salesforce, Slack, ERP).

#### `POST /api/v1/workflows/connectors`
- **Description:** Register or update third-party connector credentials with AES-256 encryption.

---

## 3. GLOBAL ERROR HANDLING & HTTP RESPONSES

| HTTP Code | Exception Type | Description |
|---|---|---|
| `400 Bad Request` | `BadRequestException` | Invalid DAG graph (cycle detected, orphan node, schema mismatch) |
| `401 Unauthorized`| `UnauthorizedException` | Missing or expired JWT token |
| `403 Forbidden` | `ForbiddenException` | Cross-tenant access attempt, four-eyes violation, or insufficient role |
| `404 Not Found` | `NotFoundException` | Workflow, execution, or node key does not exist in tenant |
| `409 Conflict` | `ConflictException` | Concurrency lock, version conflict, or duplicate idempotency key |
| `429 Too Many Req`| `ThrottlerException` | Tenant quota or rate limit exceeded |
