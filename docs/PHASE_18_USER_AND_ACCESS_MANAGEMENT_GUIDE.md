# FlowReach AI — Phase 18: Global User & Access Management Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_USER_AND_ACCESS_MANAGEMENT_GUIDE.md`  

---

## 1. Overview

In a global enterprise SaaS platform, user identities frequently span multiple organisations, international subsidiaries, client accounts, or reseller portals. Phase 18 provides a **Unified Global User & Access Management Architecture** ensuring that each user has a single secure identity with context-dependent permissions.

---

## 2. Global Identity & Membership Topology

```
                         [Global User (User - Model 2)]
                         email: adebayo@apexholdings.com
                                       │
            ┌──────────────────────────┼──────────────────────────┐
            ▼                          ▼                          ▼
   [OrganisationMember]       [OrganisationMember]       [OrganisationMember]
 Org: Apex UK Corporate    Org: Apex Nigeria Ltd      Org: Apex US LLC
 Role: Group Officer       Role: Subsidiary Director  Role: Advisory Member
 Context: Inactive         Context: ACTIVE (Current)  Context: Inactive
```

---

## 3. Role Hierarchy & Permission Scopes

| Role Name | Authority Scope | Capabilities |
| :--- | :--- | :--- |
| **Platform Super Admin** | Global (Cloud Current Only) | Platform-wide oversight, cross-tenant triage, billing config, reseller approvals |
| **Enterprise Group Admin** | Enterprise Conglomerate Group | Consolidated reporting across all linked subsidiaries, group quota management |
| **Subsidiary Director** | Single Organisation / Tenant | Full tenant administrative rights, billing management, user invitation |
| **Unit / Branch Manager** | Organisation Unit (Department) | Localized pipeline management, task assignment, employee activity oversight |
| **Standard Employee** | Assigned Unit / Leads | Standard CRM, lead qualification, communication dispatch |
| **Agency / Reseller User** | Assigned Sub-Accounts Only | Scoped access to referred or white-label customer accounts |
| **External Consultant** | Temporary Time-Bound Access | Read-only or scoped audit privileges expiring automatically |

---

## 4. Enterprise Authentication & Security Controls

### 4.1 Enterprise Single Sign-On (SAML 2.0 / OIDC)
For enterprise holding companies and government clients:
- **Identity Providers:** Okta, Microsoft Entra ID (Azure AD), Google Workspace SAML, PingIdentity.
- **Just-In-Time (JIT) Provisioning:** Automatically enrolls employees upon successful SAML assertion.
- **Attribute Mapping:** Maps SAML groups to FlowReach AI roles and department units.

### 4.2 Multi-Factor Authentication (MFA)
- Zero-dependency RFC 6238 TOTP with SHA-256 backup recovery codes (inherited from Phase 11).
- Mandatory MFA policy configurable per enterprise group or organisation.

### 4.3 Instant Session Revocation (Kill Switch)
In the event of employee offboarding or suspected compromise:
- `POST /api/v1/auth/sessions/:id/revoke` immediately terminates all active Redis sessions, purges refresh tokens, and logs a high-severity security event.
