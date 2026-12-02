# FLOWREACH AI — PHASE 21, STAGE 7
## BUSINESS RULES MANAGEMENT SYSTEM (BRMS) USER & DEVELOPER GUIDE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 7 of 14 — Advanced AST Rules, Complex Decision Engine & Business Rules Management  
**Status:** Official Operational Guide  

---

## 1. OVERVIEW & BRMS CONCEPTS

The FlowReach AI Business Rules Management System (BRMS) allows teams to define, test, publish, monitor, and roll back business decision logic independently of workflow DAG definitions or application code.

### Core Entities:
- **`EnterpriseWorkflowRule` (Model 296)**: The root rule asset identifying category, priority, organisation scoping, rule key, and operational status (`DRAFT`, `PUBLISHED`, `ARCHIVED`, `DISABLED`).
- **`EnterpriseWorkflowRuleVersion` (Model 297)**: An immutable version instance capturing the exact expression, compiled AST, action configuration (outcome, branch, returnValues), condition type, and author changelog.
- **`EnterpriseWorkflowRuleTestScenario` (Model 300)**: A regression test asset binding an input context to expected assertions to prevent regressions during rule evolution.

---

## 2. RULE LIFECYCLE MANAGEMENT

```
   [ Create Rule ]
          │
          ▼
   ┌──────────────┐      Publish
   │    DRAFT     │ ────────────────► ┌────────────────┐
   │ (Version 1)  │                   │   PUBLISHED    │
   └──────────────┘                   │  (Immutable)   │
          ▲                           └───────┬────────┘
          │                                   │
          │ Update Expression                 │ Rollback
          │                                   ▼
   ┌──────────────┐                   ┌────────────────┐
   │    DRAFT     │                   │   PUBLISHED    │
   │ (Version 2)  │                   │  (Version 3)   │
   └──────────────┘                   └────────────────┘
```

### 2.1 Creating a Rule
When a rule is created via `POST /api/enterprise-workflows/rules`:
1. The rule key is checked for uniqueness within the caller's `organisationId`.
2. The expression is parsed and validated by `AstExpressionParser` (depth and complexity checked).
3. The root rule is persisted with `currentVersion = 1` and `status = DRAFT`.
4. Version 1 is persisted as `DRAFT` with compiled AST.
5. An audit log entry (`rule.created`) is recorded.

### 2.2 Updating a Rule
- If the latest version is in `DRAFT` status: updating the expression or action config modifies the draft version in place.
- If the latest version is already `PUBLISHED`: updating the expression automatically increments `currentVersion` (e.g. from 1 to 2) and creates a new `DRAFT` version without affecting currently executing workflows.

### 2.3 Publishing a Rule
When `POST /api/enterprise-workflows/rules/:id/publish` is called:
1. The draft version status is transitioned to `PUBLISHED` with `publishedAt` timestamp and `publishedBy` user attribution.
2. The root rule `status` is transitioned to `PUBLISHED`.
3. In-memory AST caches for the rule are invalidated.
4. An audit log entry (`rule.published`) is created.

### 2.4 Version Rollback
To roll back a problematic production rule:
1. Call `POST /api/enterprise-workflows/rules/:id/rollback` with `{ targetVersion: 1, reason: "Regression in v2 discount logic" }`.
2. The BRMS fetches the exact expression and AST from version 1.
3. It creates a brand-new published version (e.g. Version 3) with the verified definition from Version 1.
4. Full changelog attribution and audit logging (`rule.rollback`) are preserved.

---

## 3. RULE CATEGORIES & GROUPING

Rules can be categorized for organization-wide governance:
- `VALIDATION`: Input integrity and contract validation.
- `ROUTING`: Decision routing across workflow branches or departments.
- `SCORING`: Credit, lead, risk, or reputation calculations.
- `TRANSFORMATION`: Data enrichment and restructuring.
- `COMPLIANCE`: Regulatory, GDPR, KYC, and AML enforcement.
- `CUSTOM`: Organization-specific business logic.

---

## 4. API SPECIFICATION & EXAMPLES

### 4.1 Create Rule
```http
POST /api/enterprise-workflows/rules
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "ruleKey": "vip_credit_approval",
  "name": "VIP Credit Approval Policy",
  "category": "ROUTING",
  "priority": 100,
  "expression": "customer.tier === 'enterprise' AND creditScore >= 750",
  "actionConfig": {
    "outcome": "VIP_FAST_TRACK",
    "branch": "auto_approve",
    "returnValues": {
      "creditLimit": 500000,
      "reviewRequired": false
    }
  }
}
```

### 4.2 Evaluate Rule
```http
POST /api/enterprise-workflows/rules/vip_credit_approval/evaluate
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "context": {
    "customer": { "tier": "enterprise" },
    "creditScore": 810
  }
}
```

**Response:**
```json
{
  "ruleId": "rule_1795693386570_fuxmp",
  "ruleKey": "vip_credit_approval",
  "version": 1,
  "matched": true,
  "outcome": "VIP_FAST_TRACK",
  "branch": "auto_approve",
  "returnValues": {
    "creditLimit": 500000,
    "reviewRequired": false
  },
  "durationMs": 4,
  "explanation": "Rule \"VIP Credit Approval Policy\" condition evaluated to TRUE (true)"
}
```
