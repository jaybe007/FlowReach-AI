# FlowReach AI — Phase 18: Commercial Reseller & Partner Ecosystem Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_RESELLER_AND_PARTNER_GUIDE.md`  

---

## 1. Overview

The **Commercial Reseller & Partner Ecosystem** enables independent companies, system integrators, marketing agencies, and consultants worldwide to distribute FlowReach AI under formal partnership agreements.

Cloud Current International Limited oversees partner accreditation, tier advancement, customer assignment, and commercial terms.

---

## 2. Partner Categories & Tier Architecture

FlowReach AI supports six distinct partner categories, each with tailored commercial terms:

| Category | Description | Primary Compensation |
| :--- | :--- | :--- |
| **Referral Partner** | Recommends FlowReach AI via links/leads | One-time or 12-month recurring referral fee |
| **Affiliate Partner** | High-volume digital promoters & influencers | Percentage commission per conversion |
| **Sales Reseller** | Closes and manages contracts with end-customers | 20–30% recurring margin on subscription contracts |
| **White-Label Reseller** | Operates FlowReach AI under their own brand | Wholesale license discount, sets own retail prices |
| **Implementation Partner** | Provides enterprise consulting, training & setup | Implementation service fees + recurring share |
| **Technology Partner** | Builds marketplace integrations & add-ons | Integration co-marketing + revenue share |

### Partner Tier Progression

```
+---------------------------------------------------------------------------------+
| Partner Tier | Annual Revenue Target | Default Commission | Dedicated Support   |
+--------------+-----------------------+--------------------+---------------------+
| Bronze       | < $25,000 / year      | 20.0%              | Standard Partner    |
| Silver       | $25,000 – $100,000    | 22.5%              | Partner Slack/Email |
| Gold         | $100,000 – $250,000   | 25.0%              | Dedicated CSM       |
| Platinum     | > $250,000 / year     | 30.0%              | Executive Sponsor   |
+---------------------------------------------------------------------------------+
```

---

## 3. Partner Onboarding & Accreditation Workflow

1. **Application Submission:** Partner submits company details, country, expected volume, and business proposal (`POST /api/v1/global-saas/resellers/applications`).
2. **Compliance & Due Diligence:** Cloud Current International Limited reviews partner legitimacy, business registration, and regional alignment.
3. **Approval & Account Creation:** Admin approves application (`POST /api/v1/global-saas/resellers/applications/:id/review`), automatically provisioning a `ResellerAccount` (Model 224) and generating a unique referral code (`REF-XXXX-2026`).
4. **Partner Agreement Signing:** Contract agreement reference registered before first commercial payout.

---

## 4. Customer Attribution & Scope Isolation

- **Attribution Mapping (`ResellerCustomerAssignment`):** Links end-customer tenant ID to accredited reseller account.
- **Strict Scope Isolation:** Resellers can view and manage their assigned customers in the Reseller Portal, but have **zero access** to unrelated customer data or Cloud Current platform infrastructure.
