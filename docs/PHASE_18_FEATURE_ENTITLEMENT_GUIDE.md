# FlowReach AI — Phase 18: Enterprise Feature Entitlement Engine Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_FEATURE_ENTITLEMENT_GUIDE.md`  

---

## 1. Executive Summary

Enterprise SaaS monetization requires flexible, multi-tiered feature gatekeeping that can enable or restrict capabilities based on subscription tier, enterprise group agreements, reseller partnerships, or white-label contracts.

Phase 18 introduces the **Enterprise Feature Entitlement Engine (`EnterpriseEntitlementService`)**.

---

## 2. Server-Side Enforcement Principle

> [!IMPORTANT]
> **No Frontend-Only Security:**
> Hiding a button, link, or tab in the React or mobile frontend is a UI convenience, not a security boundary.
> The Enterprise Entitlement Engine enforces feature access **server-side** in NestJS guards and service methods. Any unentitled API request is rejected with HTTP 403 Forbidden before database queries execute.

---

## 3. Entitlement Evaluation Hierarchy

When an API endpoint or capability is accessed, entitlements are evaluated in order of precedence:

```
[1. Enterprise Group Privilege]  Does tenant belong to an active Conglomerate Group?
            │                      (If YES: Inherit full enterprise feature suite)
            ▼
[2. White-Label Privilege]       Does tenant hold active White-Label status?
            │                      (If YES: Grant Custom Domains & Brand Styling)
            ▼
[3. Subscription Plan Quota]     Evaluate SaasPlan feature limits & seat allocations
            │
            ▼
[4. Fair-Use & Billing Status]   Verify tenant is not delinquent or suspended
```

---

## 4. Key Governed Feature Flags & Quotas

| Feature Key | Starter | Professional | Business | Enterprise Conglomerate |
| :--- | :---: | :---: | :---: | :---: |
| `crm_basic` | Yes | Yes | Yes | Yes |
| `telegram_bot` | Yes | Yes | Yes | Yes |
| `ai_agents` | No | Yes | Yes | Yes |
| `api_access` | No | Yes | Yes | Yes |
| `custom_domains` | No | No | Yes | Yes |
| `multi_currency` | No | No | Yes | Yes |
| `white_label_branding` | No | No | No | Yes |
| `unlimited_subsidiaries` | No | No | No | Yes |
| `predictive_analytics` | No | No | No | Yes |
| **Max User Seats** | 3 | 10 | 25 | 100+ |
| **Monthly AI Tokens** | 25,000 | 100,000 | 500,000 | 2,000,000+ |

---

## 5. Programmatic Guard Usage

In NestJS controllers and services:

```typescript
// Example: Server-side enforcement in a controller
@Post('custom-domains')
@UseGuards(JwtAuthGuard)
async registerDomain(@Body() body: any) {
  // Enforces feature gate server-side
  await this.entitlementService.enforceFeatureGate(body.organisationId, 'custom_domains');
  
  return this.domainService.registerDomain(body.organisationId, body.domainName);
}
```
