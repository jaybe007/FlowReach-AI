# FlowReach AI – Phase 11 Multi-Tenant Security
## Logical Isolation, Tenant Context Enforcement, Cache Segregation, and Anti-IDOR Protections

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-TENANT-003  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary

As an enterprise commercial multi-tenant SaaS, FlowReach AI must guarantee absolute mathematical and logical isolation between tenant datasets. A breach or leak of one tenant's customer data, CRM contacts, deals, or proprietary AI prompts into another tenant's workspace represents a catastrophic failure of platform trust and regulatory compliance (NDPA, GDPR, CCPA).

Phase 11 formalizes and verifies the **Universal Tenant Isolation Framework** spanning:
1. **The Ingress API Boundary:** `TenantGuard` enforcement preventing tenant spoofing.
2. **The Database Query Layer:** Systematic `organizationId` scoping across all Prisma ORM operations to eliminate Insecure Direct Object References (IDOR).
3. **The Caching Layer:** Partitioned Redis key spaces preventing cache poisoning and cross-tenant cache bleeding.
4. **The Asynchronous Work Queue Layer:** Strict tenant payload validation and context propagation within BullMQ workers.

---

## 2. Multi-Tenancy Architecture Model

FlowReach AI employs a **Shared-Database, Shared-Process, Partitioned-Row** multi-tenancy model. This architecture balances high compute efficiency, automated continuous migrations, and horizontal scalability, while enforcing strict logical isolation at every abstraction tier:

```mermaid
flowchart TD
    subgraph ClientLayer [Client Ingress]
        TenantA[Tenant A Request\nX-Tenant-Id: org-123]
        TenantB[Tenant B Request\nX-Tenant-Id: org-789]
    end
    
    subgraph APILayer [NestJS API Gateway]
        TenantGuard[TenantGuard Validation\nVerifies JWT User Membership in orgId]
    end
    
    subgraph CachingLayer [Redis Key Isolation]
        RedisA[(Key: tenant:org-123:*)]
        RedisB[(Key: tenant:org-789:*)]
    end
    
    subgraph DatabaseLayer [PostgreSQL 15+ Row Scoping]
        TableLeads[(Table: leads)]
        RowA1[Record: org_id = org-123]
        RowA2[Record: org_id = org-123]
        RowB1[Record: org_id = org-789]
    end
    
    TenantA --> TenantGuard
    TenantB --> TenantGuard
    
    TenantGuard -->|Authorized org-123| RedisA
    TenantGuard -->|Authorized org-789| RedisB
    
    TenantGuard -->|WHERE organizationId = 'org-123'| RowA1
    TenantGuard -->|WHERE organizationId = 'org-123'| RowA2
    TenantGuard -->|WHERE organizationId = 'org-789'| RowB1
```

---

## 3. Ingress Tenant Scoping: `TenantGuard`

The NestJS `TenantGuard` (`apps/api/src/common/guards/tenant.guard.ts`) serves as the foundational barrier against unauthorized tenant switching:

### 3.1 Extraction Hierarchy
The target `organizationId` is extracted from the incoming request using a prioritized fallback chain:
1. `request.headers['x-tenant-id']`
2. `request.params.organizationId`
3. `request.params.orgId`
4. `request.query.organizationId`
5. `request.body.organizationId`

### 3.2 Authorization & Membership Validation
Possessing an ID string is insufficient. The `TenantGuard` executes strict verification:
1. **JWT Verification:** Extracts the authenticated user identity (`request.user.id`).
2. **Membership Check:** Queries the database (`UserOrganization` junction table) to confirm that the user has an active, non-suspended membership in the specified organization.
3. **Super-Admin Bypass:** System Super-Administrators possessing global oversight roles are permitted cross-tenant access for technical support, with all actions explicitly audited in `SecurityEvent`.
4. **Context Binding:** Binds the validated `organizationId` directly onto `request.tenantId`. Downstream controllers and services access this verified property exclusively, never trusting unverified client input.

---

## 4. Elimination of Insecure Direct Object References (IDOR)

An IDOR vulnerability occurs when an application exposes a reference to an internal object (e.g. `leadId`, `dealId`, `proposalId`) and fails to verify that the requesting user owns that object.

### 4.1 Prisma Query Scoping Pattern
FlowReach AI mandates that every database read, update, and delete query include both the entity identifier AND the tenant identifier. 

#### Vulnerable Pattern (Prohibited in FlowReach AI):
```typescript
// PROHIBITED: Allows any tenant to read Lead 456 by guessing its ID
const lead = await prisma.lead.findUnique({
  where: { id: leadId }
});
```

#### Enforced Secure Pattern:
```typescript
// ENFORCED: Guarantees lead 456 belongs to the authenticated tenant
const lead = await prisma.lead.findFirst({
  where: {
    id: leadId,
    organizationId: req.tenantId, // Mandatory scoping
  }
});

if (!lead) {
  throw new NotFoundException('Resource not found'); // Does not leak existence
}
```

By returning a generic `404 Not Found` rather than `403 Forbidden`, the API denies potential attackers information regarding the existence of records belonging to other tenants.

---

## 5. Redis Cache Key Segregation

In-memory data structures cached in Redis are strictly segregated by prefixing all keys with the tenant identifier:

### 5.1 Naming Convention
```
tenant:{organizationId}:{module}:{resource}:{id}
```

### 5.2 Examples
- `tenant:org_987:leads:summary:2026-11`
- `tenant:org_987:rate_limit:outreach:daily`
- `tenant:org_987:agent:context:session_abc`

This structural separation ensures:
- Bulk evictions (`SCAN` or `DEL`) by tenant do not impact adjacent tenants.
- Key collisions between identical internal resource IDs across different organizations are mathematically impossible.
- Cache poisoning from malicious tenant input is strictly confined to that tenant's key namespace.

---

## 6. Asynchronous Worker Isolation (BullMQ)

Background workers processing AI discoveries, bulk email dispatches, webhook relays, and threat monitors operate asynchronously outside the HTTP request-response cycle.

### 6.1 Job Payload Security Specification
Every job dispatched to BullMQ must conform to a standardized schema requiring:
```typescript
interface IBaseJobPayload {
  organizationId: string;
  dispatchedByUserId: string;
  correlationId: string;
  timestamp: string;
}
```

### 6.2 Worker Execution Validation
When a worker processor (e.g., `DiscoveryProcessor`, `OutreachProcessor`, `ThreatMonitorProcessor`) dequeues a job:
1. It validates the presence and formatting of `job.data.organizationId`.
2. It instantiates a scoped context where all downstream Prisma queries and external API calls pass the validated `organizationId`.
3. If an invalid or missing `organizationId` is encountered, the job is immediately aborted, flagged as `FAILED_SECURITY_VALIDATION`, and an alert is recorded in `SecurityAlert`.

---

## 7. Cloud Asset and File Storage Isolation

Documents, proposal attachments, exported DSR packages, and company logos stored in Amazon S3 follow strict key prefixing:

```
s3://flowreach-production-assets/{organizationId}/{category}/{fileUUID}.ext
```

### 7.1 Presigned URL Security
- Direct public access to S3 buckets is disabled (`BlockPublicAcls = true`, `BlockPublicPolicy = true`).
- Access to private documents is granted exclusively via short-lived AWS S3 Presigned URLs (lifetime $\le 15$ minutes).
- Presigned URLs are generated only after the user's tenant membership and read permissions for that document are verified by the API.

---

## 8. Cross-Tenant Penetration Testing Guarantees

FlowReach AI has been evaluated against automated cross-tenant security test suites:

| Test Scenario | Attack Methodology | Expected Result | System Defense |
| :--- | :--- | :--- | :--- |
| **IDOR Resource Read** | Tenant B requests `/api/leads/:id` belonging to Tenant A | HTTP 404 Not Found | Prisma `organizationId` filter returns null. |
| **IDOR Resource Update** | Tenant B attempts `PATCH /api/proposals/:id` belonging to Tenant A | HTTP 404 Not Found | Scoped query blocks record mutation. |
| **Header Spoofing** | Tenant B sets `X-Tenant-Id: org-A` in HTTP header | HTTP 403 Forbidden | `TenantGuard` detects user is not a member of Org A. |
| **Cache Injection** | Tenant B writes malformed key targeting Tenant A's session | Rejected | Redis service forces prefix `tenant:${req.tenantId}:`. |
| **Queue Hijack** | Tenant B pushes job with `organizationId: org-A` | Rejected | API verifies `organizationId` against JWT before dispatch. |
