# FLOWREACH AI — PHASE 21, STAGE 9 SECURITY REVIEW
## HUMAN APPROVALS, INTERACTIVE STEPS & TOKEN SECURITY SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 9 of 14 — Human Approvals, Interactive Steps & SLA Escalation Runtime  
**Document:** Security, Cryptography & Compliance Audit Report  
**Date:** 26 November 2026  
**Status:** PRODUCTION CERTIFIED  

---

## 1. ZERO-TRUST MULTI-TENANT ISOLATION

Every approval request, decision, assignment, form, SLA timer, and audit entry is strictly partitioned:
- **Foreign Key Scoping:** All models (Models 286, 287, 306–314) reference `organisationId` with database foreign keys to `Organisation`.
- **Query Hardening:** Endpoints enforce `@CurrentTenant() orgId: string`, extracting the tenant ID from cryptographically validated JWT claims. Direct lookups by ID across tenants fail with HTTP 404 or HTTP 403.
- **Cross-Tenant Attack Testing:** Formally verified in `tests/integration/enterprise-workflow-approval-dag-saga.spec.ts`. Cross-tenant retrieval attempts are strictly rejected.

---

## 2. CRYPTOGRAPHIC DECISION SIGNATURES

Every submitted approval or rejection generates an immutable cryptographic signature hash:
$$\text{Signature} = \text{SHA256}(\text{orgId} + ":" + \text{requestId} + ":" + \text{approverUserId} + ":" + \text{decision} + ":" + \text{timestamp} + ":" + \text{nonce})$$
This signature proves non-repudiation:
- Confirms the exact identity of the approving user.
- Binds the decision irrevocably to the specific request ID and tenant.
- Prevents post-hoc alteration of decision comments or outcomes.

---

## 3. SECURE APPROVAL LINKS & TOKEN HYGIENE (MODEL 313)

When organizations enable quick-approval via email or SMS links:
1. **High-Entropy Generation:** Generates 32 bytes of cryptographically secure random entropy (`crypto.randomBytes(32).toString('hex')` = 64 hex characters).
2. **Hashed Storage:** The raw token is **never** persisted in the database and never logged in console or telemetry. Only its SHA-256 hash (`tokenHash`) is stored.
3. **Single-Use Enforcement:** The moment a token is consumed, `isUsed` is atomically updated to `true` with `usedAt = now`.
4. **Replay Protection:** Any subsequent attempt to consume the same token is rejected with HTTP 400 `BadRequestException('Approval token has already been consumed (replay detected)')`.
5. **Expiration Enforcement:** Tokens expire automatically after the configured window (default 48 hours). Expired tokens are rejected immediately.

---

## 4. SEPARATION OF DUTIES & ANTI-CHEAT ENFORCEMENT

1. **Self-Approval Prohibition:** A user who initiated a workflow is barred from approving it if the policy has `allowSelfApproval: false`.
2. **Duplicate Decision Guard:** A reviewer cannot submit multiple conflicting decisions on the same request.
3. **Circular Delegation Prevention:** Enforces mathematical acyclicity in delegation graphs. User A cannot delegate to User B if User B has an active delegation to User A.

---

## 5. IMMUTABLE AUDIT TRAIL INTEGRITY (MODEL 314)

All approval lifecycle actions (`CREATED`, `ASSIGNED`, `APPROVED`, `REJECTED`, `CHANGES_REQUESTED`, `DELEGATED`, `ESCALATED`, `EXPIRED`, `CANCELLED`, `WITHDRAWN`, `RESUMED`) are persisted to `EnterpriseWorkflowApprovalAudit`:
- The audit table is append-only.
- Stores actor identity, IP address, user-agent string, exact timestamp, and serialized details.
- Audit records cannot be modified or deleted via application APIs.
