# FLOWREACH AI — PHASE 21, STAGE 12 API INTEGRATION AUDIT
## ENTERPRISE MOBILE WORKFLOW APPLICATION — BACKEND REST INTEGRATION & CONTRACT AUDIT

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 12 of 14 — Enterprise Mobile Workflow Application & Cross-Platform Orchestration  
**Date:** 27 November 2026  
**Status:** ENDPOINTS AUDITED & COMPATIBILITY VERIFIED  

---

## 1. ENDPOINT MAPPING MATRIX

The mobile application connects directly to existing Phase 21 NestJS backend controllers via `apps/mobile/src/services/api.service.ts`:

| Mobile Feature | HTTP Method & Endpoint | Controller | Backend Model / Service |
|---|---|---|---|
| **Mobile Dashboard Metrics** | `GET /api/v1/enterprise-workflows/stats` | `EnterpriseWorkflowController` | Models 276, 283, 286 (`getStats`) |
| **Workflow Catalog & Search** | `GET /api/v1/enterprise-workflows` | `EnterpriseWorkflowController` | Model 276 (`findAll`) |
| **Workflow Details** | `GET /api/v1/enterprise-workflows/:id` | `EnterpriseWorkflowController` | Model 276 (`findById`) |
| **Workflow Draft Creation** | `POST /api/v1/enterprise-workflows` | `EnterpriseWorkflowController` | Model 276 (`create`) |
| **Workflow Graph Viewer** | `GET /api/v1/enterprise-workflows/:id/graph` | `EnterpriseWorkflowController` | Models 277, 278 (`getGraph`) |
| **Execution List** | `GET /api/v1/enterprise-workflows/executions` | `EnterpriseWorkflowExecutionController` | Model 283 (`listExecutions`) |
| **Execution Details & Trace**| `GET /api/v1/enterprise-workflows/executions/:id` | `EnterpriseWorkflowExecutionController` | Model 283 (`getExecution`) |
| **Execution Step Runs & Logs**| `GET /api/v1/enterprise-workflows/executions/:id/steps` | `EnterpriseWorkflowExecutionController` | Model 284 (`getStepHistory`) |
| **Execution Pause** | `POST /api/v1/enterprise-workflows/executions/:id/pause` | `EnterpriseWorkflowExecutionController` | `EnterpriseWorkflowStateMachineService` |
| **Execution Resume** | `POST /api/v1/enterprise-workflows/executions/:id/resume` | `EnterpriseWorkflowExecutionController` | `EnterpriseWorkflowStateMachineService` |
| **Execution Cancel** | `POST /api/v1/enterprise-workflows/executions/:id/cancel` | `EnterpriseWorkflowExecutionController` | `EnterpriseWorkflowStateMachineService` |
| **Execution Retry** | `POST /api/v1/enterprise-workflows/executions/:id/retry` | `EnterpriseWorkflowExecutionController` | `EnterpriseWorkflowRecoveryService` |
| **Queue Depth Metrics** | `GET /api/v1/enterprise-workflows/executions/metrics/queues`| `EnterpriseWorkflowExecutionController` | `EnterpriseWorkflowQueueService` |
| **Approvals Inbox** | `GET /api/v1/enterprise-workflows/approvals/inbox` | `EnterpriseWorkflowApprovalController` | Models 286, 306 (`listPendingInbox`) |
| **Approval Request Detail** | `GET /api/v1/enterprise-workflows/approvals/requests/:id` | `EnterpriseWorkflowApprovalController` | Models 286, 307, 309 |
| **Submit Approval Decision**| `POST /api/v1/enterprise-workflows/approvals/requests/:id/decisions` | `EnterpriseWorkflowApprovalController` | Model 287 (`submitDecision`) |
| **AI Session & Synthesis** | `POST /api/v1/enterprise-workflows/ai/sessions` | `EnterpriseWorkflowAiController` | Models 315, 318 (`EnterpriseWorkflowAiSynthesisService`) |
| **Failure Diagnostics** | `POST /api/v1/enterprise-workflows/ai/sessions/:id/diagnose` | `EnterpriseWorkflowAiController` | Model 322 (`EnterpriseWorkflowAiRepairService`) |
| **Push Token Registration** | `POST /api/v1/mobile/push/token` | Mobile Push Controller | Device token registry |

---

## 2. CLIENT REQUEST CONSTRUCTS & SECURITY HEADERS

Every HTTP request originating from the mobile application automatically includes:
```http
GET /api/v1/enterprise-workflows/stats HTTP/1.1
Host: api.flowreach.ai
Content-Type: application/json
Accept: application/json
X-Client-Platform: mobile
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
X-Tenant-Id: org-enterprise-corp
```

If the server returns HTTP 401 Unauthorized, the mobile API client automatically wipes the expired token from secure storage and emits an authentication expiration event, redirecting the user to `LoginScreen`.

---

## 3. OFFLINE DATA NORMALIZATION & CACHE CONTRACTS

When device connectivity drops, the mobile client reads from cached records stored in `secureStorage`:
- Cached Dashboard: `{"totalWorkflows": ..., "activeWorkflows": ..., "cachedAt": ...}`
- Cached Catalog: `{"items": [...], "cachedAt": ...}`
- Offline Banner: The app displays a non-blocking `OfflineBanner` at the top of the viewport: `"You are currently offline. Viewing cached data. Reconnect to submit decisions."`
