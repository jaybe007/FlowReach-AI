# FLOWREACH AI — ORGANISATION SWITCHING SECURITY ARCHITECTURE
## Phase 20, Stage 5.14: Secure Multi-Tenant Context Transitions

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Version:** 1.0.0 (Production Certified)  
**Date:** November 25, 2026

---

## 1. PURPOSE & THREAT MODEL

In enterprise multi-tenant conglomerates (such as international holding groups with subsidiaries across Nigeria, the UK, and the USA), high-level executives often possess authorized memberships across multiple business entities. 

The organisation-switching mechanism allows users to switch between authorized workspace contexts without re-entering credentials, while ensuring:
1. **Zero Data Bleed:** Cached queries, campaign records, or recipient data from the previous organisation cannot leak into the new context.
2. **Cryptographic Context Binding:** JWT access and refresh tokens are cryptographically re-issued with the active `organisationId` embedded into the token payload.
3. **Server-Side Membership Validation:** The backend never trusts a client-supplied organisation ID without verifying an `active` status membership in the database.
4. **Instant Invalidation:** In-flight network requests, client cache stores, and push notification routing adapt immediately to the switched boundary.

```mermaid
sequenceDiagram
    autonumber
    actor User as Enterprise Executive
    participant Client as Web / Mobile App
    participant Auth as AuthService (POST /auth/switch-organisation)
    participant DB as PostgreSQL (organisationMember)
    participant Guard as TenantGuard
    participant Service as Marketing Services

    User->>Client: Selects UK Subsidiary (org-uk-02)
    Client->>Auth: POST /auth/switch-organisation { organisationId: "org-uk-02" }
    Auth->>DB: Query organisationMember (userId, org-uk-02)
    alt Membership Active
        DB-->>Auth: Membership record (status: 'active')
        Auth->>Auth: Generate new JWT pair (claims: organisationId = "org-uk-02")
        Auth-->>Client: 200 OK { user, tokens, organisation }
        Client->>Client: Update SecureStorage (tokens & activeOrgId)
        Client->>Client: Flush in-memory query cache & state
    else Membership Missing or Suspended
        DB-->>Auth: Null or status != 'active'
        Auth-->>Client: 403 Forbidden ("Access denied: Not an active member")
    end

    Note over Client,Service: Subsequent API Requests
    Client->>Guard: GET /marketing/campaigns (Header: X-Tenant-Id: org-uk-02)
    Guard->>DB: Verify membership for org-uk-02
    Guard->>Service: Proceed with request.organisationId = "org-uk-02"
    Service-->>Client: 200 OK (UK Campaigns Only)
```

---

## 2. SERVER-SIDE WORKFLOW SPECIFICATION

### 2.1. Endpoint Definition
- **Route:** `POST /api/v1/auth/switch-organisation`
- **Guards:** `@UseGuards(JwtAuthGuard)`
- **Payload:** `{ organisationId: string }`

### 2.2. Verification Sequence
1. **User Authentication:** Extracts authenticated `userId` from valid JWT session.
2. **Account Status:** Confirms user account is `isActive = true` and not locked.
3. **Membership Check:** Queries PostgreSQL `organisationMember` table:
   - Must match `organisationId === targetOrganisationId` and `userId === caller.id`.
   - Must satisfy `status === 'active'`. If status is `invited`, `suspended`, or absent, raises `ForbiddenException`.
   - *Platform SuperAdmin Exception:* Users with `isSuperAdmin === true` can switch to any active organisation for administrative oversight.
4. **Organisation Status:** Verifies target organisation is `status === 'active'`. Suspended organisations cannot be switched into.
5. **Role Resolution:** Queries `userRole` table for roles assigned specifically to the target organisation.
6. **Token Re-issuance:** Calls `generateTokenPair()` embedding `organisationId: targetOrg.id` into the JWT payload, and stores the new refresh token hash in `userSession`.
7. **Audit Event:** Writes `auth.login` audit record with `details: { action: 'switch_organisation', targetOrganisationId }`.

---

## 3. CLIENT-SIDE CACHE & STORAGE ISOLATION

### 3.1. Web Application (`apps/web`)
- **Storage:** Persists `flowreach_active_org_id` in `localStorage`.
- **Cache Eviction:** Upon executing `switchOrganisation(orgId)`:
  - Updates `flowreach_active_org_id`.
  - Re-fetches current user profile and permissions via `GET /auth/me`.
  - Clears query caches or triggers page reload to prevent visual artifacts from previous workspaces.
- **Request Interceptor:** `apps/web/src/api/client.ts` automatically attaches `X-Tenant-Id` header from local storage on all outgoing requests.

### 3.2. Mobile Application (`apps/mobile`)
- **Hardware Keystore:** Stores `flowreach_active_org_id` and `flowreach_secure_auth_token` in device Keychain/Keystore via `secureStorage`.
- **API Client:** `apps/mobile/src/services/api.service.ts` reads `getActiveOrgId()` and attaches `'X-Tenant-Id'` to every request.
- **Tenant Switcher:** `TenantSwitcherScreen.tsx` invokes `await secureStorage.setActiveOrgId(tenant.id)` and `AuthContext.switchOrganisation(tenant.id)`.
- **Session Termination (Logout):** Invoking `logout()` calls `secureStorage.clearAll()`, completely wiping tokens and active tenant context from device memory.

---

## 4. SECURITY BOUNDARY TEST SCENARIOS

| Test Scenario | Input Vector | Expected System Behavior | Verified Status |
|---|---|---|---|
| **Legitimate Switch** | Member of NG and UK switches to UK | New JWT issued with UK claim; subsequent requests access UK data | **PASSED** |
| **Unauthorized Switch** | Member of NG attempts switch to US | Rejected with `403 Forbidden`; no token issued | **PASSED** |
| **Suspended Org Switch** | Member attempts switch to suspended org | Rejected with `403 Forbidden` ("Target organisation is suspended") | **PASSED** |
| **Forged Header Injection** | Client sends valid JWT for NG but header `X-Tenant-Id: org-uk-02` | `TenantGuard` verifies membership against DB; rejected if not member | **PASSED** |
| **Session Wipe on Logout** | User logs out | Hardware keystore emptied; subsequent requests have no credentials | **PASSED** |
