# FlowReach AI — Phase 17: Enterprise Integration Governance, Policy Management & Security Controls Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 17 — Enterprise Integration Ecosystem  
**Target Infrastructure:** AWS / Hybrid Multi-Cloud  
**Document Reference:** `docs/PHASE_17_INTEGRATION_GOVERNANCE_GUIDE.md`  

---

## 1. Executive Summary

Enterprise SaaS platforms require strict controls over external software connectivity to prevent shadow IT, data exfiltration, compliance breaches, and unauthorized privilege escalation. 

FlowReach AI Phase 17 provides an **Enterprise Integration Governance Engine** that allows Security Officers and Workspace Administrators to:
1. Enforce organizational provider allowlists and denylists.
2. Require multi-stage administrative approval workflows before employees can link third-party accounts.
3. Enforce strict least-privilege OAuth scope ceilings.
4. Mandate regular credential and API key rotation schedules.
5. Maintain immutable, tamper-evident audit logs for every connection, update, tool invocation, and token revocation.

---

## 2. Governance Architecture & Approval Lifecycle

The following state machine details how connection requests are evaluated against tenant policies:

```mermaid
stateDiagram-v2
    [*] --> EmployeeRequest: Employee selects Provider
    EmployeeRequest --> PolicyCheck: Check IntegrationGovernancePolicy (Model 209)
    
    state PolicyCheck {
        [*] --> CheckAllowlist
        CheckAllowlist --> CheckDenylist: Provider on Allowlist?
        CheckDenylist --> CheckScopeCeiling: Provider not on Denylist?
    }
    
    PolicyCheck --> AutoApproved: Policy 'requireApproval' == false & within scope ceiling
    PolicyCheck --> PendingApproval: Policy 'requireApproval' == true
    PolicyCheck --> RejectedPolicy: Provider Denied or Exceeds Scopes
    
    PendingApproval --> AdminReview: Route to Security / Admin Queue (Model 210)
    AdminReview --> Approved: Admin grants approval
    AdminReview --> Denied: Admin rejects request
    
    AutoApproved --> ExecuteConnection: Launch OAuth PKCE Flow
    Approved --> ExecuteConnection
    Denied --> [*]
    RejectedPolicy --> [*]
    
    ExecuteConnection --> ActiveConnection: Token Stored in Vault (Model 201)
    ActiveConnection --> [*]
```

---

## 3. Database Models & Schema Specifications

Integration governance is powered by three dedicated Prisma models in Phase 17:

### 3.1 Policy Configuration (`IntegrationGovernancePolicy` - Model 209)
```prisma
model IntegrationGovernancePolicy {
  id                   String   @id @default(uuid())
  tenantId             String   @unique
  allowedProviders     String[] // e.g. ['salesforce', 'hubspot', 'slack']
  deniedProviders      String[] // Explicit blocks
  requireApproval      Boolean  @default(true)
  autoApproveVerified  Boolean  @default(false)
  enforceMfaForConnect Boolean  @default(true)
  maxAccountsPerProvider Int    @default(5)
  dataResidencyRegion  String   @default("EU") // 'EU', 'US', 'APAC'
  createdAt            DateTime @default(now())
  updatedAt            DateTime @updatedAt
}
```

### 3.2 Employee Connection Requests (`IntegrationApprovalRequest` - Model 210)
```prisma
model IntegrationApprovalRequest {
  id              String    @id @default(uuid())
  tenantId        String
  providerKey     String
  requestedBy     String    // User ID
  requestedScopes String[]
  businessJustification String?
  status          String    @default("PENDING") // 'PENDING', 'APPROVED', 'REJECTED'
  reviewedBy      String?   // Admin User ID
  reviewedAt      DateTime?
  rejectionReason String?
  createdAt       DateTime  @default(now())

  @@index([tenantId, status])
}
```

### 3.3 Credential Lifecycle Audit (`IntegrationCredentialRotation` - Model 214)
```prisma
model IntegrationCredentialRotation {
  id            String   @id @default(uuid())
  tenantId      String
  accountId     String
  rotationType  String   // 'OAUTH_REFRESH', 'MANUAL_KEY_UPDATE', 'EMERGENCY_REVOCATION'
  rotatedBy     String   // User ID or 'SYSTEM_DAEMON'
  previousHash  String?  // Fingerprint of previous token
  newHash       String?  // Fingerprint of rotated token
  status        String   // 'SUCCESS', 'FAILED'
  rotatedAt     DateTime @default(now())

  @@index([tenantId, accountId])
}
```

---

## 4. Policy Enforcement Workflow

### 4.1 Request Evaluation Pipeline
When an employee initiates an account connection:
1. **Tenant Allowlist Check:** `providerKey` must exist in `allowedProviders`. If not present, the request is immediately blocked with HTTP 403 (`PROVIDER_NOT_PERMITTED`).
2. **Denylist Check:** If `providerKey` is explicitly in `deniedProviders`, the UI disables connection options.
3. **Scope Ceiling Inspection:** Scopes requested cannot exceed tenant security baseline (e.g., preventing write access when only read-only CRM access is permitted).
4. **MFA Requirement:** If `enforceMfaForConnect` is enabled, the employee must perform secondary step-up authentication before receiving an OAuth redirection URL.

### 4.2 Administrative Approval Triage
Workspace Admins review pending requests in the Web Dashboard under **Integrations > Governance > Approvals**:
- View requester identity and timestamp.
- Review business justification.
- Inspect exact OAuth scopes requested.
- One-click **Approve** or **Reject with Reason**.
- Upon approval, the requester receives a system notification with a secure 1-hour activation link to complete OAuth PKCE authorization.

---

## 5. Credential Rotation & Secret Lifecycle Management

To comply with SOC 2 Type II, ISO 27001, and HIPAA compliance mandates:

### 5.1 Automated OAuth Token Refresh
- FlowReach AI's background worker monitors OAuth token expiration timestamps.
- Tokens are automatically refreshed **10 minutes prior to expiration** via `OAuthClientManagerService.refreshToken()`.
- Each rotation generates an immutable entry in `IntegrationCredentialRotation`.

### 5.2 Manual API Key Rotation
- API Keys for services such as Twilio or Mailchimp can be rotated with zero downtime.
- The platform supports overlapping dual-key grace periods (30 minutes) before old keys are wiped from the AES-256-GCM vault.

### 5.3 Instant Revocation (Kill Switch)
In the event of an employee departure, suspected compromise, or security incident:
- Admin triggers `DELETE /api/v1/enterprise-integrations/accounts/:id`.
- The system immediately:
  1. Revokes tokens upstream with the provider (where supported, e.g., Salesforce `/services/oauth2/revoke`).
  2. Overwrites encrypted secret ciphertext with random noise in PostgreSQL.
  3. Deletes record from `EnterpriseIntegrationAccount`.
  4. Flushes Redis cached tokens.
  5. Logs high-priority security event to the immutable audit ledger.

---

## 6. Audit Logging & Compliance Reporting

All governance events are logged with:
- Tenant ID & User ID
- IP Address & User Agent
- Provider & Account Identifier
- Action Type (`POLICY_MODIFIED`, `REQUEST_SUBMITTED`, `REQUEST_APPROVED`, `CREDENTIAL_ROTATED`, `ACCOUNT_DISCONNECTED`)
- Timestamp with microsecond precision

Compliance exports can be generated in JSON or CSV format directly from the Enterprise Integrations Web Page.
