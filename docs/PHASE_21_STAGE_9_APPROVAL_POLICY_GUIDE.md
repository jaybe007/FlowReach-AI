# FLOWREACH AI — PHASE 21, STAGE 9 POLICY GUIDE
## APPROVAL POLICIES, CONSENSUS RULES & DELEGATION SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 9 of 14 — Human Approvals, Interactive Steps & SLA Escalation Runtime  
**Document:** Approval Policy & Delegation Configuration Guide  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. APPROVAL POLICY CONFIGURATION SCHEMA (MODEL 307)

Approval policies govern consensus requirements, fallback approvers, and compliance boundaries:

```typescript
export interface IApprovalPolicy {
  id: string;
  organisationId: string;
  name: string;
  description?: string;
  outcomeRule: 'ALL_APPROVE' | 'ANY_APPROVE' | 'MAJORITY_APPROVE' | 'MINIMUM_APPROVAL_COUNT' | 'FIRST_RESPONSE' | 'CUSTOM_POLICY';
  minimumApprovalCount: number;
  majorityThresholdPct: number;
  allowSelfApproval: boolean;
  allowDelegation: boolean;
  fallbackApproverRole?: string;
  fallbackApproverUserId?: string;
  config: Record<string, any>;
  isActive: boolean;
}
```

---

## 2. CONSENSUS RULES & EVALUATION MATRIX

### 2.1 Unanimous Approval (`ALL_APPROVE`)
- **Use Case:** High-risk legal agreements, production schema migrations, SOX compliance approvals.
- **Rule:** Every assigned approver must submit `approved`.
- **Veto Power:** Any single `rejected` decision immediately resolves the request to `REJECTED`.

### 2.2 First Available Responder (`ANY_APPROVE` / `FIRST_RESPONSE`)
- **Use Case:** Customer support discount approvals, lead triage, urgent operational dispatch.
- **Rule:** The first approver to respond determines the outcome immediately.

### 2.3 Democratic Quorum (`MAJORITY_APPROVE`)
- **Use Case:** Board resolutions, multi-department budget allocations.
- **Rule:** When the percentage of approvals reaches $\ge \text{majorityThresholdPct}$ (default 50%), the request resolves to `APPROVED`.

### 2.4 Quorum Count (`MINIMUM_APPROVAL_COUNT`)
- **Use Case:** Committee sign-offs (e.g. at least 2 of 5 managers must approve).
- **Rule:** Resolves to `APPROVED` once the cumulative count of approvals reaches the minimum threshold.

---

## 3. SEPARATION OF DUTIES & ANTI-CHEAT RESTRICTIONS

To comply with enterprise financial integrity standards (such as Sarbanes-Oxley 404):
1. **Self-Approval Prohibition:**
   - If `allowSelfApproval: false` on the policy, a user who initiated the workflow execution (`requestingUserId`) is strictly blocked from approving their own request.
   - The engine throws HTTP 403 `ForbiddenException('Self-approval is strictly prohibited by policy for this request')`.
2. **Duplicate Decision Prevention:**
   - A user who has already submitted a decision on a request cannot submit another decision on the same request.
   - Throws HTTP 400 `BadRequestException('User has already submitted a decision for request')`.

---

## 4. APPROVAL DELEGATION & CIRCULAR PREVENTION (MODEL 308)

During planned absences or executive travel, authority can be delegated to proxy users:

```typescript
export interface IApprovalDelegation {
  delegatorUserId: string;
  delegateeUserId?: string;
  delegateeRole?: string;
  scope: 'ALL' | 'WORKFLOW_SPECIFIC' | 'THRESHOLD_LIMITED';
  workflowId?: string;
  maxAmount?: number;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
}
```

### Delegation Rules:
1. **Temporal Bounds:** Start date must be strictly before end date.
2. **Self-Delegation Guard:** A user cannot delegate authority to themselves.
3. **Circular Delegation Guard:** If User A has delegated authority to User B, User B is prohibited from delegating back to User A while A's delegation remains active.
4. **Spend Limits:** Delegations can enforce a `maxAmount` ceiling; approvals exceeding this value bypass the delegatee and route to executive fallback.
