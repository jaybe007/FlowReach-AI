# FLOWREACH AI — PHASE 21, STAGE 11 SECURITY REVIEW
## ENTERPRISE WORKFLOW STUDIO — APPLICATION SECURITY & GOVERNANCE AUDIT

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 11 of 14 — Enterprise Workflow Studio — Advanced Web Application & Visual Orchestration Interface  
**Date:** 27 November 2026  
**Status:** SECURITY CLEARANCE CERTIFIED  

---

## 1. ZERO-TRUST MULTI-TENANT ISOLATION

The Enterprise Workflow Studio operates in a zero-trust multi-tenant architecture. Every HTTP request dispatched from `apps/web/src/api/client.ts` automatically attaches:
1. `Authorization: Bearer <JWT>` — Cryptographically verified against tenant public keys.
2. `X-Tenant-Id: <organisationId>` — Explicit tenant demarcation header.

### 1.1 Server-Side Enforcement Guards
- Every controller in `apps/api/src/modules/enterprise-workflows/controllers` is guarded by:
  ```typescript
  @UseGuards(JwtAuthGuard, TenantGuard)
  ```
- All database queries filter strictly on `where: { organisationId: tenant.organisationId }`.
- Even if a malicious actor modifies the URL to access another organization's workflow ID (`/workflows/designer/wf-foreign-tenant`), the backend returns HTTP 404 `Not Found`, preventing horizontal privilege escalation.

---

## 2. CREDENTIAL PROTECTION & ZERO PLAINTEXT EXPOSURE

### 2.1 AES-256-GCM Vaulted Storage
- Connector credentials (Stripe API keys, Salesforce OAuth refresh tokens, PostgreSQL connection strings) are encrypted at rest using AES-256-GCM with distinct initialization vectors (IVs) and authentication tags.
- The frontend UI displays only sanitized metadata:
  ```typescript
  export interface IConfiguredConnector {
    id: string;
    name: string;
    type: string;
    status: 'ACTIVE' | 'ERROR' | 'INACTIVE';
    lastTestedAt?: string;
  }
  ```
- **Zero Plaintext Guarantee:** Secrets, raw passwords, and private tokens are never returned over the network to the browser. Workflow action nodes reference encrypted vault keys via abstract aliases (e.g. `connectorId: "conn_stripe_01"`).

---

## 3. HUMAN AUTHORIZATION GATE FOR WORKFLOW MUTATIONS

### 3.1 Draft-Only Persistence
- Neither the visual canvas, nor AI synthesis, nor optimization proposals can overwrite or execute on published workflow versions.
- All mutations are restricted to **Draft** versions (`isPublished: false`).
- Publishing a version requires:
  1. Complete deterministic cycle & reachability validation (`isValid: true`).
  2. Authenticated user confirmation.
  3. Atomic promotion via `POST /api/v1/enterprise-workflows/:id/versions/:versionId/publish`.

---

## 4. INPUT SANITIZATION & CONSOLE LOG REDACTION

1. **XSS Defense:** Node names, descriptions, and JSON configuration text are safely escaped by React DOM rendering, preventing script injection.
2. **Execution Console Scrubbing:** Step run logs and error messages scrub any string matching `Bearer [A-Za-z0-9\-._~+/]+=*`, API keys, or credit card numbers before displaying in the execution monitor.
