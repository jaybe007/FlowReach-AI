# FLOWREACH AI — PHASE 21, STAGE 10 API REFERENCE
## AI WORKFLOW INTELLIGENCE & ORCHESTRATION REST API SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 10 of 14 — AI Workflow Intelligence, Synthesis & Natural-Language Orchestration  
**Document:** REST API Developer & Integration Reference  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. ENDPOINTS SUMMARY

All endpoints are hosted under `/api/v1/enterprise-workflows/ai` and require JWT authentication and active organization tenancy headers:

### AI Session & Synthesis Endpoints:
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/sessions` | Create AI session & interpret initial natural-language prompt |
| `GET` | `/sessions/:id` | Retrieve AI session status, requirements, and syntheses |
| `POST` | `/sessions/:id/interpret` | Re-interpret refined prompt for active session |
| `GET` | `/sessions/:id/clarifications` | Retrieve pending clarification questions |
| `POST` | `/sessions/:id/clarifications/:questionId/answer` | Submit user response to clarification question |
| `POST` | `/sessions/:id/synthesize` | Synthesize structured DAG conforming to node registry |
| `POST` | `/sessions/:id/syntheses/:synthesisId/apply` | Apply validated synthesis to editable draft version |

### Workflow Optimization Endpoints:
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/workflows/:workflowId/optimize` | Generate non-destructive optimization proposals |
| `GET` | `/workflows/:workflowId/optimizations` | List optimization recommendations for workflow |
| `POST` | `/workflows/:workflowId/optimizations/:id/apply` | Apply authorized optimization to draft version |

### Simulation, Explanation & Diagnostics Endpoints:
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/workflows/:workflowId/simulate` | Execute sandboxed dry-run simulation & predictive analytics |
| `POST` | `/workflows/:workflowId/explain` | Contextual Q&A and plain-language graph explanation |
| `POST` | `/executions/:executionId/diagnose` | Diagnose failed execution & generate repair proposal |
| `POST` | `/repair-proposals/:id/apply` | Apply authorized repair configuration patch |
| `GET` | `/repair-proposals` | List repair proposals for organization/workflow |
| `GET` | `/usage` | Retrieve AI token consumption, latency, and cost ledger |

---

## 2. DETAILED ENDPOINT SCHEMAS

### 2.1 `POST /api/v1/enterprise-workflows/ai/sessions`
Initializes a multi-turn AI generation session and parses the initial prompt.

**Request Body:**
```json
{
  "initialPrompt": "Whenever a new customer submits a quotation request, assign the request to a sales representative, notify the sales manager, wait for the representative to contact the customer, and escalate the request if no response is recorded within 24 hours.",
  "provider": "openai",
  "title": "Quotation Lead Fast-Track Sequence"
}
```

**Success Response (HTTP 201 Created):**
```json
{
  "session": {
    "id": "sess-4091a08c-9b1e-4cfa-85c1",
    "organisationId": "org-corp-001",
    "title": "Quotation Lead Fast-Track Sequence",
    "status": "SYNTHESIZED",
    "provider": "openai",
    "model": "gpt-4o-mini",
    "createdAt": "2026-11-26T15:00:00.000Z"
  },
  "requirements": {
    "id": "req-8b2c419a-9e12-4f32",
    "businessObjective": "Automated quotation lead triage, representative assignment, and manager escalation",
    "isComplete": true,
    "confidenceScore": 0.95
  },
  "analysis": {
    "isComplete": true,
    "missingItems": [],
    "ambiguities": [],
    "clarificationQuestions": []
  },
  "synthesis": {
    "id": "syn-7c12f001-9a44-42b1",
    "workflowName": "Quotation Lead Fast-Track Sequence",
    "isValid": true,
    "definitionHash": "def_hash_6_5_8f91a",
    "nodes": [ ... ],
    "edges": [ ... ]
  }
}
```

---

### 2.2 `POST /api/v1/enterprise-workflows/ai/workflows/:workflowId/optimize`
Generates non-destructive optimization proposals for an existing workflow.

**Success Response (HTTP 200 OK):**
```json
[
  {
    "id": "opt-11a9f001",
    "workflowId": "wf-101",
    "versionNumber": 1,
    "optimizationType": "PARALLELIZATION",
    "title": "Execute 'Enrich Profile' and 'Send Slack Alert' concurrently in parallel fork",
    "affectedNodeKeys": ["act_crm_enrich", "act_ops_notify"],
    "reason": "Actions operate on independent domain adapters without shared state.",
    "expectedBenefit": "Reduces execution latency by up to 45%.",
    "confidenceScore": 0.92,
    "status": "PENDING"
  }
]
```

---

### 2.3 `POST /api/v1/enterprise-workflows/ai/workflows/:workflowId/simulate`
Runs a sandboxed dry-run simulation of a workflow without triggering external side effects.

**Request Body:**
```json
{
  "scenarioName": "High Value Deal Simulation",
  "inputPayload": {
    "amount": 2500,
    "contactStatus": "CONTACTED"
  }
}
```

**Success Response (HTTP 200 OK):**
```json
{
  "scenarioName": "High Value Deal Simulation",
  "simulatedPath": [
    { "nodeKey": "trig_1", "nodeType": "trigger", "status": "EXECUTED", "durationMs": 10 },
    { "nodeKey": "act_crm", "nodeType": "action", "status": "EXECUTED", "durationMs": 120 },
    { "nodeKey": "cond_tier", "nodeType": "condition", "status": "EXECUTED", "decisionBranch": "true_branch", "durationMs": 15 },
    { "nodeKey": "appr_manager", "nodeType": "approval", "status": "SIMULATED_WAIT", "durationMs": 14400000, "isBottleneck": true },
    { "nodeKey": "end_done", "nodeType": "end", "status": "EXECUTED", "durationMs": 5 }
  ],
  "estimatedDurationMs": 14400150,
  "identifiedBottlenecks": ["appr_manager"],
  "slaBreachRiskPct": 15.0,
  "branchEvaluationTrace": [
    { "conditionKey": "cond_tier", "expression": "amount > 1000", "evaluatedTo": true, "selectedBranch": "true_branch" }
  ],
  "compensationSimulated": false,
  "status": "COMPLETED"
}
```

---

### 2.4 `POST /api/v1/enterprise-workflows/ai/executions/:executionId/diagnose`
Analyzes a failed execution and generates an authorized repair proposal.

**Success Response (HTTP 200 OK):**
```json
{
  "id": "rep-492a-810f",
  "workflowId": "wf-101",
  "executionId": "exec-fail-001",
  "failedNodeKey": "act_pay",
  "errorCategory": "RATE_LIMIT",
  "rootCauseAnalysis": "Downstream integration throttled requests for node 'act_pay' (HTTP 429).",
  "suggestedCorrection": "Increase retry backoff delay from 2s to 10s and cap concurrency.",
  "patchConfig": {
    "nodeKey": "act_pay",
    "retryPolicy": { "maxAttempts": 5, "backoff": "exponential", "initialIntervalMs": 10000 }
  },
  "requiresApproval": true,
  "status": "PROPOSED"
}
```

---

### 2.5 `GET /api/v1/enterprise-workflows/ai/usage`
Retrieves organization AI token consumption and estimated cloud costs.

**Success Response (HTTP 200 OK):**
```json
{
  "records": [ ... ],
  "summary": {
    "totalCalls": 24,
    "totalTokens": 4920,
    "totalCostUsd": 0.002952
  }
}
```
