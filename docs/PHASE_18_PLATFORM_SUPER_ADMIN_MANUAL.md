# FlowReach AI — Phase 18: Platform Super Admin Manual
## Central Platform Administration for Cloud Current International Limited

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_PLATFORM_SUPER_ADMIN_MANUAL.md`  

---

## 1. Purpose & Scope

The **Platform Super Admin Command Centre** is the master operational console operated exclusively by authorised executives, operations leaders, and infrastructure engineers at **Cloud Current International Limited**.

It provides global visibility and governance across all customer tenants, enterprise groups, white-label agencies, reseller partners, and platform revenue channels.

---

## 2. Core Administrative Modules

### 2.1 Global Tenant & Conglomerate Directory
- View, search, filter, and inspect all 1,200+ customer organisations worldwide.
- Inspect enterprise holding hierarchies and child subsidiary linkages.
- Instant Emergency Freeze / Suspension (`status: 'suspended'`) for delinquent or abusive tenants.

### 2.2 Commercial Partner & Reseller Triage
- Review pending reseller applications (`POST /api/v1/global-saas/resellers/applications/:id/review`).
- Assign partner tiers (Bronze, Silver, Gold, Platinum) and customize commission rates.
- Authorize monthly reseller commission payouts and review tax withholding statements.

### 2.3 White-Label Governance
- Review and approve white-label account agreements and domain quotas.
- Inspect custom domain DNS verification states and SSL issuance status.
- Revoke or reassign custom domains in the event of customer domain abandonment.

### 2.4 Multi-Currency Financial & Pricing Oversight
- Monitor Monthly Recurring Revenue (MRR) and Annual Recurring Revenue (ARR) across all 10 currencies.
- Adjust regional price lists without restarting backend containers.
- Update exchange rate feeds and configure regional payment gateways.

---

## 3. Strict Administrative Guardrails

> [!CAUTION]
> Platform Super Administrators have extensive operational controls, but are bound by strict security guardrails:
> - **Zero Plaintext Customer Secrets:** Super Admins cannot view customer passwords, encrypted OAuth tokens, API secrets, or credit card PANs.
> - **Mandatory Session Audit Logging:** Every administrative action (account suspension, commission approval, pricing change) is cryptographically signed and recorded in `GlobalAuditRecord` with the Super Admin's User ID, timestamp, and IP address.
> - **Mandatory Multi-Factor Authentication:** Super Admin accounts require hardware or TOTP MFA with 15-minute idle session timeouts.
