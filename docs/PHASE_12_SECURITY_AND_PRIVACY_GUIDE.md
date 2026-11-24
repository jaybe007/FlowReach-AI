# FlowReach AI – Phase 12 Security and Privacy Guide
## Multi-Tenant Isolation, Credential Protection, and Compliance Governance

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. Multi-Tenant Data Isolation in Open API

FlowReach AI enforces strict zero-trust tenant isolation across all programmatic interfaces:

1. **Authentication Scoping:** The `OpenApiAuthGuard` extracts and resolves the `organisationId` directly from the authenticated API key or OAuth token record in the database.
2. **Context Binding:** The resolved `organisationId` is attached to `request.tenantId` and `request.user.organisationId`.
3. **Database Query Scoping:** All service methods (`findMany`, `findFirst`, `create`, `update`, `delete`) explicitly filter by `where: { organisationId: tenantId }`. No tenant can access, view, or modify another tenant's records, even if an internal ID is guessed.

---

## 2. Zero Plaintext Credential Exposure

To protect tenant infrastructure and third-party SaaS tokens:

1. **API Keys:**
   - Raw key (`fr_live_...`) is generated using CSPRNG (`crypto.randomBytes(24)`).
   - Only the SHA-256 hash is saved to PostgreSQL (`keyHash`).
   - The raw key is returned to the user **exactly once** in the HTTP response of key creation. It is never logged and cannot be recovered from the database.
2. **OAuth Secrets:**
   - Client secrets (`fr_sec_...`) are similarly hashed using SHA-256.
   - Client secrets are never returned in listing APIs or logs.
3. **Third-Party Tokens (OAuth Tokens & Webhook Secrets):**
   - Encrypted with AES-256-GCM using an authenticated initialization vector and tag.
   - Decrypted only in memory during the execution of an outbound request.

---

## 3. Webhook SSRF Defense and Egress Controls

Outbound webhooks pose significant risk if an attacker attempts to probe cloud metadata services or internal cluster resources:

1. **Pre-flight DNS Inspection:** Hostnames are resolved to target IPs before socket initialization.
2. **Mandatory Public Routing:** Any target resolving to a private IPv4/IPv6 range, loopback, or cloud link-local address (`169.254.169.254`) is rejected immediately.
3. **Request Timeout:** Webhook requests timeout after 10 seconds to prevent resource exhaustion from slow-hanging destinations.

---

## 4. Compliance and Statutory Alignment (NDPA & GDPR)

The Phase 12 Integration ecosystem aligns with international privacy standards:
- **Data Minimization:** Webhook payloads and API scopes only transmit fields strictly necessary for the domain event or requested resource.
- **Audit Trails:** All API requests and webhook dispatches generate immutable audit records (`IntegrationApiUsage`, `IntegrationWebhookDelivery`, `IntegrationSyncLog`) detailing timestamp, source IP, tenant ID, and outcome.
- **Right to Erasure:** When a Data Subject Request (DSR) is processed for a lead or customer, data synchronization logs and outbox payloads containing PII are sanitized accordingly.
