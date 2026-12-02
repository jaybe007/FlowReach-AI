# FLOWREACH AI — PHASE 21 SECURITY ARCHITECTURE
## Zero-Trust Multi-Tenancy, Four-Eyes Governance, AST Sandboxing and Connector Cryptography

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 1 — Architecture Discovery, System Analysis & Technical Blueprint  
**Status:** DRAFT FOR APPROVAL  

---

## 1. ZERO-TRUST MULTI-TENANT ISOLATION

The Phase 21 Workflow Engine operates under a strict **Zero-Trust Multi-Tenant Architecture**. Workflows, versions, nodes, executions, triggers, approval requests, and audit logs are fundamentally locked to their parent `organisationId`.

```
[ Inbound HTTP / Webhook Request ]
              │
              ▼
    [ Strict TenantGuard ]
       - Validates JWT payload & verified membership in target organisation
       - Rejects unauthenticated or cross-tenant header tampering with 403 Forbidden
              │
              ▼
    [ Workflow Controller Layer ]
       - Binds `@CurrentTenant()` strictly from verified session
       - Prohibits client payload override of organisationId
              │
              ▼
    [ Service & Prisma Query Layer ]
       - 100% of queries enforce composite filter: `{ id, organisationId }`
       - Bulk operations strictly scoped to `organisationId`
       - Zero un-scoped queries across Models 276–295
              │
              ▼
    [ BullMQ Job Dispatch Layer ]
       - Every background job payload contains verified `organisationId`
       - Workers load context strictly scoped to that tenant
```

---

## 2. FOUR-EYES GOVERNANCE & APPROVAL INTEGRITY

Enterprise financial and operational compliance mandates that no single individual can initiate, configure, and approve high-impact actions without supervisory oversight.

### 2.1 Self-Approval Prevention
The `WorkflowApprovalBroker` strictly blocks self-approval:
```typescript
if (execution.workflow.createdById === approverUserId || execution.triggerPayload.actorUserId === approverUserId) {
  throw new ForbiddenException('Four-eyes governance violation: Workflow creator cannot approve their own workflow execution');
}
```
- **Dual-Signature Requirements:** High-value thresholds (e.g. wire transfers > $10,000, account deletion, mass email broadcast > 50,000 recipients) mandate two distinct approvers possessing executive roles (`director` and `cfo`).
- **Cryptographic Signatures:** Every approval decision generates an immutable cryptographic signature hash:
  $$\text{Signature} = \text{HMAC-SHA256}(\text{requestId} + \text{approverUserId} + \text{decision} + \text{timestamp}, \text{JWT\_SECRET})$$
  This signature is stored in `EnterpriseWorkflowApprovalDecision` and prevents post-hoc audit dispute.

---

## 3. ROLE-BASED ACCESS CONTROL (RBAC) MATRIX

Phase 21 defines five granular permission gates:

| Role | View Workflows & History | Draft & Edit Workflows | Publish New Versions | Execute Manually | Grant Approvals | Manage Connectors & Secrets |
|---|---|---|---|---|---|---|
| **Workflow Viewer** | Yes | No | No | No | No | No |
| **Workflow Operator** | Yes | No | No | Yes | No | No |
| **Process Architect** | Yes | Yes | Yes (Non-Prod) | Yes | No | No |
| **Department Approver**| Yes | No | No | No | Yes (Assigned Role) | No |
| **Workflow Admin / CISO**| Yes | Yes | Yes (Production) | Yes | Yes (Four-Eyes) | Yes |

---

## 4. AST-BASED CONDITION EVALUATION SANDBOX

Dynamic business logic and branching decisions are executed via an **Abstract Syntax Tree (AST) Evaluator** rather than JavaScript `eval()` or `new Function()`.
- **Sandbox Guarantees:**
  - Prototype pollution (`__proto__`, `constructor`, `prototype`) is strictly blocked.
  - Global objects (`window`, `process`, `require`, `fs`, `global`, `child_process`) are completely inaccessible.
  - Strict recursion and loop limits prevent Denial of Service (CPU starvation).
  - Maximum expression execution timeout: **5 milliseconds**.

---

## 5. INBOUND WEBHOOK SECURITY & HMAC VERIFICATION

For third-party systems triggering workflows via webhook:
1. **Unique Tenant Tokens:** Each trigger generates an unguessable 32-byte cryptographic token (`/api/v1/workflows/triggers/webhook/:token`).
2. **HMAC-SHA256 Signatures:** Webhook payloads must include an `X-FlowReach-Signature` header computed using the pre-shared secret stored in `EnterpriseWorkflowTrigger`.
3. **Timestamp Replay Protection:** Rejects payloads where the header timestamp deviates by > 300 seconds from server clock time.

---

## 6. CONNECTOR SECRET MANAGEMENT & STORAGE

Enterprise credentials for third-party integrations (Stripe keys, Salesforce OAuth tokens, ERP credentials) are encrypted at rest:
- **Cipher:** AES-256-GCM.
- **Storage:** Ciphertext stored in `EnterpriseWorkflowConnector.encryptedCredentials`; initialization vector stored in `EnterpriseWorkflowConnector.iv`.
- **Key Hierarchy:** Encryption master key sourced exclusively from enterprise environment vault; never hardcoded or logged.

---

## 7. IMMUTABLE AUDIT TRAIL ARCHITECTURE

Every lifecycle event across Phase 21 is logged to `EnterpriseWorkflowAuditLog`:
- **Logged Events:** Workflow creation, draft modification, version publishing, manual run trigger, execution pause, approval grant/rejection, SLA breach, compensation rollback.
- **Immutability:** Prisma schema and PostgreSQL database rules prohibit `UPDATE` or `DELETE` on the audit log table.
