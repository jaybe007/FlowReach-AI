# FlowReach AI — Phase 18: Global Subscription & Pricing Management Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_GLOBAL_SUBSCRIPTION_AND_PRICING_GUIDE.md`  

---

## 1. Overview

FlowReach AI supports a commercial SaaS catalog serving single entrepreneurs, fast-growing SMBs, international enterprises, conglomerates, and white-label agencies.

Phase 18 introduces **Dynamic Regional Price Lists (`RegionalPriceList` - Model 231)**, allowing platform administrators to adjust pricing, feature packages, and billing intervals without redeploying code.

---

## 2. Global Subscription Plan Catalog

| Plan Tier | Target Customer | Included Seats | Monthly Quota (AI Tokens) | Key Features |
| :--- | :--- | :---: | :---: | :--- |
| **Starter** | Small businesses & solo sales reps | 3 Seats | 25,000 tokens | CRM, Email outreach, Telegram Bot |
| **Professional** | Growing sales teams | 10 Seats | 100,000 tokens | AI Agents, Open API, Integrations Hub |
| **Business** | Scaling companies | 25 Seats | 500,000 tokens | Custom Domains, Multi-Currency Billing, 1 Subsidiary |
| **Enterprise** | Large corporate enterprises | 100 Seats | 2,000,000 tokens | Unlimited Subsidiaries, Predictive Analytics, SSO |
| **Agency / White-Label** | Marketing & CRM Agencies | 50 Sub-Tenants | 5,000,000 tokens | White-label branding, custom CSS, isolated client portals |
| **Custom Enterprise** | Global Conglomerates | Custom | Dedicated Quota | Multi-year contracts, dedicated database shards, SLA |

---

## 3. Dynamic Regional Price Lists (`RegionalPriceList`)

Pricing varies by geographic purchasing power and local currency conventions:

```prisma
model RegionalPriceList {
  id                    String    @id @default(uuid())
  planId                String    @map("plan_id")
  currencyCode          String    @map("currency_code")
  countryCode           String?   @map("country_code")
  monthlyPrice          Decimal   @db.Decimal(10, 2) @map("monthly_price")
  annualPrice           Decimal   @db.Decimal(10, 2) @map("annual_price")
  setupFee              Decimal   @default(0.0) @db.Decimal(10, 2) @map("setup_fee")
  isActive              Boolean   @default(true) @map("is_active")
}
```

### Price Resolution Priority
1. **Country Specific Override:** Match `planId + currencyCode + countryCode` (e.g. `PROFESSIONAL + NGN + NG` $\rightarrow$ ₦225,000/mo).
2. **Currency General List:** Match `planId + currencyCode + null` (e.g. `PROFESSIONAL + GBP + null` $\rightarrow$ £119/mo).
3. **Global Base USD:** Match `planId + USD + null` (e.g. `PROFESSIONAL + USD + null` $\rightarrow$ \$149/mo).

---

## 4. Lifecycle & Contract Management

- **Billing Intervals:** Monthly (1 month), Annual (12 months with 2 months free discount), Multi-Year (24–36 month contracts).
- **Automated Proration:** Upgrades and downgrades calculate pro-rata credit for unused days using exact timestamps.
- **Grace Period & Dunning:** Failed payments enter a 7-day retry grace period before feature suspension occurs.
