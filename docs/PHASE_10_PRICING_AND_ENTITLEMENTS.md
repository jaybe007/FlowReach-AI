# PHASE 10: PRICING TIERS, FEATURE LICENSING AND ENTITLEMENT ENGINE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  

---

## 1. Commercial Pricing Tier Matrix

FlowReach AI offers 5 subscription tiers, fully editable via the Super Admin Console:

| Tier | Code | Monthly Price | Annual Price (20% off) | Included Users | Searches/mo | Leads/mo | AI Tokens/mo | Emails/mo | WhatsApp/mo | Key Feature Entitlements |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Free Starter** | `free` | \$0.00 | \$0.00 | 1 | 50 | 25 | 25,000 | 100 | 0 | Core Discovery, Basic CRM |
| **Starter Pro** | `starter` | \$49.00 | \$470.00 | 3 | 500 | 250 | 250,000 | 1,500 | 0 | Discovery, CRM, Telegram Bot, Sales Pipeline |
| **Professional** | `pro` | \$149.00 | \$1,430.00 | 10 | 2,500 | 1,500 | 1,500,000 | 10,000 | 2,000 | AI Agents, Workflows, WhatsApp, Proposals, Quotes, API |
| **Business Scale** | `business` | \$399.00 | \$3,830.00 | 25 | 10,000 | 6,000 | 5,000,000 | 50,000 | 10,000 | Executive BI Analytics, Custom Branding, Audit Logs |
| **Enterprise Sovereign** | `enterprise` | \$999.00 | \$9,590.00 | 100+ | 50,000+ | 30,000+ | 25,000,000+ | 250,000+ | 50,000+ | SSO SAML, Dedicated CSM, 99.9% Uptime SLA Guarantee |

---

## 2. Server-Side Entitlement Guard Engine

Feature access is strictly evaluated on the server before request execution. Endpoints are decorated with `@RequireFeature()` and evaluated by `EntitlementGuard`:

```typescript
@Get('whatsapp/templates')
@RequireFeature('multichannel_whatsapp')
@UseGuards(JwtAuthGuard, TenantGuard, EntitlementGuard)
async getTemplates() { ... }
```

### Evaluation Hierarchy:
1. **Platform Super Administrator Check:** Users with `isSuperAdmin = true` bypass all entitlement checks.
2. **Explicit Organization Override:** If an entry exists in `saas_entitlements` with `isOverride = true` and `expiresAt > now`, the override flag takes precedence.
3. **Active Subscription Plan:** The organization's current active subscription plan features array is evaluated.
4. **Fallback:** If no subscription exists, the default `free` plan features are verified. If unauthorized, an immediate `403 Forbidden` response is returned with an upgrade prompt.
