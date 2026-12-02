# FLOWREACH AI — ENTERPRISE MULTI-TENANT SECURITY ARCHITECTURE
## Phase 20, Stage 5.14: Multi-Tenant Hardening & Isolation Architecture

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Version:** 1.0.0 (Production Hardened)  
**Date:** November 25, 2026  
**Status:** **AUDITED, HARDENED & PRODUCTION CERTIFIED**

---

## 1. ARCHITECTURAL OVERVIEW & DEFENSE-IN-DEPTH

FlowReach AI employs a multi-layered defense-in-depth architecture to guarantee strict physical, logical, and cryptographic isolation across thousands of independent enterprise tenants, international holding subsidiaries, and white-label partners.

```mermaid
flowchart TD
    Client["Client Request (Web / Mobile)"] --> L1["Layer 1: Network & Protocol Ingress\nBearer JWT + X-Tenant-Id"]
    L1 --> L2["Layer 2: Authentication Guard (JwtAuthGuard)\nValidates Signature, Expiration, Subject"]
    L2 --> L3["Layer 3: Tenant Boundary Guard (TenantGuard)\nValidates Active DB Membership in Target Org"]
    L3 --> L4["Layer 4: Controller Binding (@CurrentTenant)\nInjects Verified organisationId (Never Trusts Raw Client Input)"]
    L4 --> L5["Layer 5: Service Layer Business Logic\nAll Queries include where: { id, organisationId }"]
    L5 --> L6["Layer 6: Prisma ORM & Database Layer\nComposite Foreign Keys & Scoped Indexes"]
    L6 --> L7["Layer 7: Audit Logging\nTamper-Evident Records with Org and Actor Metadata"]
```

---

## 2. THE SEVEN SECURITY LAYERS OF FLOWREACH AI

### Layer 1: Client Protocol Ingress & Mobile Hardware Binding
- **JWT Bearer Token:** Every authorized request presents an `Authorization: Bearer <token>` signed with `HMAC-SHA256` or `RSA-SHA256`.
- **`X-Tenant-Id` Header:** Clients explicitly specify their active workspace context via the `X-Tenant-Id` HTTP header.
- **Hardware Secure Keystore:** The React Native mobile application stores tokens and tenant keys in iOS Keychain and Android Keystore (`SecureStore`), isolated per device with automatic session wipe on logout or remote wipe.

### Layer 2: Authentication Guard (`JwtAuthGuard` & `JwtStrategy`)
- Validates token cryptographic integrity, revocation state against `UserSession` in PostgreSQL/Redis, and account active status.
- Extracts `sub` (User ID), user identity claims, and active organisation membership claims.
- Decouples global authentication identity from tenant-scoped operational roles.

### Layer 3: Tenant Context Guard (`TenantGuard`)
- Resolves the requested tenant identifier from headers (`x-tenant-id`), route params (`:organisationId`, `:orgId`), request body, or fallback user default.
- **Strict Verification Rule:** Never trusts client-supplied organization IDs. Queries PostgreSQL `organisationMember` table:
  ```typescript
  const membership = await prisma.organisationMember.findUnique({
    where: {
      organisationId_userId: {
        organisationId: targetOrgId,
        userId: user.id,
      },
    },
  });
  if (!membership || membership.status !== 'active') {
    throw new ForbiddenException('Access denied: You do not have active membership in this organisation');
  }
  ```
- Rejects requests when no active organisation context can be resolved.
- Attaches validated `request.organisationId = targetOrgId` to the HTTP request object.

### Layer 4: Parameter Binding (`@CurrentTenant()`)
- Injects `request.organisationId` (validated by `TenantGuard`) into controller handlers.
- If unvalidated or absent, immediately raises `ForbiddenException('Tenant context not established')`.
- Prevents controllers or service classes from ever processing unverified tenant identifiers.

### Layer 5: Service Layer Logical Isolation
- Every single read, write, update, pause, resume, cancel, or delete operation in the service layer enforces tenant scoping:
  ```typescript
  // Mandatory Pattern for Resource Retrieval and Mutating Operations
  const resource = await prisma.marketingCampaign.findFirst({
    where: { id: resourceId, organisationId },
  });
  if (!resource) {
    throw new NotFoundException(`Resource with ID "${resourceId}" not found`);
  }
  ```
- Attacker attempting to manipulate another organisation's resource receives a `404 Not Found`, denying existence and preventing resource enumeration attacks.

### Layer 6: Prisma Schema & Relational Integrity
- All tenant-owned tables (Models 256–275 and previous phases) feature mandatory foreign keys to `organisations.id` with `ON DELETE CASCADE`.
- Composite indexing on `[organisationId, status]` and `[organisationId, createdAt]` ensures performant, scoped query execution paths.

### Layer 7: Tamper-Evident Audit Logging
- Every tenant switch, failed cross-tenant attempt, campaign mutation, budget expenditure, and supervisor approval logs an event to `audit_logs` capturing `organisationId`, `userId`, `action`, IP address, and client user-agent.

---

## 3. SUMMARY OF HARDENINGS APPLIED IN STAGE 5.14

| Component | Pre-Hardening Vulnerability | Hardened Implementation |
|---|---|---|
| **`TenantGuard`** | Returned `true` if `targetOrgId` was missing, allowing un-scoped requests to proceed. | Throws `ForbiddenException` if no organization context is resolved. Verifies active DB membership for all non-superadmin actors. |
| **`@CurrentTenant()`** | Fell back to unverified client headers if guard wasn't triggered. | Enforces validated `request.organisationId` and throws `ForbiddenException` if context is null. |
| **`MarketingJourneyService`** | `pauseJourney` updated directly via `where: { id }` without checking `organisationId`. | Added verified tenant check (`findFirst({ where: { id: journeyId, organisationId } })`) prior to status update. |
| **`MarketingExperimentService`** | `concludeExperiment` and `calculateExperimentResults` used `findUnique({ where: { id } })`. | Scoped both methods to `where: { id: experimentId, organisationId }`. |
| **`MarketingEventTrackingService`** | `listCampaignEvents` queried only by `campaignId` without verifying ownership. | Added tenant ownership verification before returning delivery event streams. |
| **`MultichannelDispatcherService`** | Template lookup queried globally by `templateId`. | Verified template belongs to `organisationId`. |
| **`AuthService`** | Missing dedicated organisation switching endpoint. | Implemented `switchOrganisation` validating active membership and issuing a new JWT token pair bound to the target organisation. |

---

## 4. MULTI-TENANT TEST ORGANISATIONS SPECIFICATION

The test matrix implements three distinct, isolated international enterprise subsidiaries under Apex Holdings Global:

```
                          Apex Holdings Global (Holding Co.)
                                        │
           ┌────────────────────────────┼────────────────────────────┐
           ▼                            ▼                            ▼
  FlowReach West Africa Ltd    Apex Corporate UK Sub         Apex North America LLC
     ID: org-ng-01               ID: org-uk-02                ID: org-us-03
     Country: Nigeria (NG)       Country: United Kingdom (GB) Country: United States (US)
     Currency: NGN               Currency: GBP                Currency: USD
     User: usr_ng_admin          User: usr_uk_director        User: usr_us_manager
```

Cross-tenant tests guarantee that data, campaigns, budgets, and audiences created in `org-ng-01` are completely invisible and unmodifiable by users authenticated in `org-uk-02` or `org-us-03`.
