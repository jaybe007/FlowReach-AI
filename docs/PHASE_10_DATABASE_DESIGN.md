# PHASE 10: DATABASE DESIGN AND ENTITY RELATIONSHIP MODEL

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  

---

## 1. Entity-Relationship Overview

Models 111 through 124 in `apps/api/prisma/schema.prisma` represent the monetization and billing schema:

```mermaid
erDiagram
    Organisation ||--o{ SaasSubscription : "subscribes"
    Organisation ||--o{ SaasEntitlement : "holds"
    Organisation ||--o{ SaasUsageLedger : "meters"
    Organisation ||--o{ SaasUsageSummary : "summarizes"
    Organisation ||--o{ SaasInvoice : "receives"
    Organisation ||--o{ SaasPayment : "pays"
    Organisation ||--o{ SaasCouponRedemption : "redeems"

    SaasPlan ||--o{ SaasSubscription : "defines"
    
    SaasSubscription ||--o{ SaasSubscriptionHistory : "logs"
    SaasSubscription ||--o{ SaasInvoice : "bills"
    SaasSubscription ||--o{ SaasPayment : "funds"
    SaasSubscription ||--o{ SaasEntitlement : "grants"

    SaasInvoice ||--o{ SaasInvoiceItem : "contains"
    SaasInvoice ||--o{ SaasPayment : "settles"

    SaasCoupon ||--o{ SaasCouponRedemption : "tracks"
```

---

## 2. Model Catalog (Models 111–124)

1. **`SaasPlan` (111):** Subscription plan catalog (code, pricing tiers, limits, features, trial days, support level).
2. **`SaasSubscription` (112):** Active and historical tenant subscriptions (status, cycle, price, period dates, provider token).
3. **`SaasSubscriptionHistory` (113):** Immutable transition audit log (upgrades, downgrades, renewals, prorated credits).
4. **`SaasEntitlement` (114):** Granular feature access flags, limits, and administrative overrides per tenant.
5. **`SaasUsageLedger` (115):** Idempotent real-time resource consumption event log.
6. **`SaasUsageSummary` (116):** Monthly rolled-up consumption totals, included allowances, overage charges, and alert status flags.
7. **`SaasInvoice` (117):** Official sequential tax invoices, discount subtotals, tax rates, balances due, and paid status.
8. **`SaasInvoiceItem` (118):** Line items itemizing base subscription fees, prorations, add-ons, and metered overages.
9. **`SaasPayment` (119):** Transaction records capturing gateway references, amounts, payment channels, and verification dates.
10. **`SaasPaymentWebhookEvent` (120):** Cryptographically verified, deduplicated webhook ingestion ledger.
11. **`SaasCoupon` (121):** Promotional campaign discounts, validity windows, and redemption limits.
12. **`SaasCouponRedemption` (122):** Organization-specific redemption records enforcing one-time use.
13. **`SaasTaxConfiguration` (123):** International tax rates (VAT/GST/Sales tax) and tax registration credentials.
14. **`SaasOperatingCost` (124):** Monthly measured vendor expenditures (OpenAI tokens, AWS, Resend, WhatsApp) for unit margin analysis.
