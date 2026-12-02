# FLOWREACH AI — PHASE 21, STAGE 9 API REFERENCE
## HUMAN APPROVALS, INTERACTIVE FORMS & SLA REST API SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 9 of 14 — Human Approvals, Interactive Steps & SLA Escalation Runtime  
**Document:** REST API Developer & Integration Reference  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. ENDPOINTS SUMMARY

All endpoints are hosted under `/api/v1/enterprise-workflows/approvals` and require JWT authentication and active organization tenancy headers:

### User & Reviewer Endpoints:
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/requests` | Create approval request |
| `GET` | `/inbox` | List pending approvals for authenticated user |
| `GET` | `/requests` | List approval requests with query filters |
| `GET` | `/requests/:id` | Retrieve approval request details by ID |
| `POST` | `/requests/:id/decide` | Submit approval decision (`approved`, `rejected`, etc.) |
| `POST` | `/requests/:id/cancel` | Cancel approval request |
| `POST` | `/requests/:id/withdraw` | Withdraw request by requester |
| `POST` | `/requests/:id/tokens` | Generate secure quick-approval token |
| `POST` | `/tokens/consume` | Validate and consume single-use approval token |
| `POST` | `/requests/:id/forms/:formId/response` | Submit interactive form response |
| `GET` | `/requests/:id/escalations` | List escalation history for request |

### Administrative & Configuration Endpoints:
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/policies` | Create consensus approval policy |
| `GET` | `/policies` | List active approval policies |
| `POST` | `/delegations` | Create authority delegation rule |
| `GET` | `/delegations` | List active delegation rules |
| `POST` | `/forms` | Create interactive form definition |
| `GET` | `/forms` | List interactive form definitions |
| `POST` | `/sla/check` | Trigger SLA breach and warning inspection |

---

## 2. API REQUEST & RESPONSE SPECIFICATIONS

### 2.1 Submit Approval Decision
```http
POST /api/v1/enterprise-workflows/approvals/requests/req_987/decide
Authorization: Bearer <JWT>
X-Tenant-ID: org_alpha
Content-Type: application/json

{
  "decision": "approved",
  "comments": "Reviewed budget allocation; expense confirmed.",
  "formResponse": {
    "approvedBudget": 15000,
    "costCenter": "CC-401"
  }
}
```

#### Response (HTTP 200 OK):
```json
{
  "request": {
    "id": "req_987",
    "status": "approved",
    "chainLevel": 1,
    "resolvedAt": "2026-11-26T14:20:00.000Z",
    "resolutionDetails": {
      "resolvedBy": "usr_mgr_42",
      "consensusOutcome": "approved",
      "totalApprovals": 1
    }
  },
  "decision": {
    "id": "dec_123",
    "decision": "approved",
    "signatureHash": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
    "decidedAt": "2026-11-26T14:20:00.000Z"
  },
  "consensus": {
    "isResolved": true,
    "outcome": "approved",
    "approvalCount": 1,
    "rejectionCount": 0
  }
}
```

### 2.2 Create Approval Policy
```http
POST /api/v1/enterprise-workflows/approvals/policies
Authorization: Bearer <JWT>
X-Tenant-ID: org_alpha
Content-Type: application/json

{
  "name": "Finance Four-Eyes Policy",
  "outcomeRule": "ALL_APPROVE",
  "minimumApprovalCount": 2,
  "allowSelfApproval": false,
  "allowDelegation": true
}
```

#### Response (HTTP 201 Created):
```json
{
  "id": "pol_501",
  "organisationId": "org_alpha",
  "name": "Finance Four-Eyes Policy",
  "outcomeRule": "ALL_APPROVE",
  "minimumApprovalCount": 2,
  "allowSelfApproval": false,
  "allowDelegation": true,
  "isActive": true
}
```

### 2.3 Create Authority Delegation
```http
POST /api/v1/enterprise-workflows/approvals/delegations
Authorization: Bearer <JWT>
X-Tenant-ID: org_alpha
Content-Type: application/json

{
  "delegateeUserId": "usr_deputy_director",
  "startDate": "2026-12-01T00:00:00.000Z",
  "endDate": "2026-12-15T23:59:59.000Z",
  "scope": "ALL",
  "reason": "Annual leave proxy coverage"
}
```

#### Response (HTTP 201 Created):
```json
{
  "id": "dlg_701",
  "organisationId": "org_alpha",
  "delegatorUserId": "usr_director_01",
  "delegateeUserId": "usr_deputy_director",
  "startDate": "2026-12-01T00:00:00.000Z",
  "endDate": "2026-12-15T23:59:59.000Z",
  "isActive": true
}
```
