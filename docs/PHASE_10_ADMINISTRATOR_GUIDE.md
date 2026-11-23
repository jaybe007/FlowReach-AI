# PHASE 10: PLATFORM SUPER-ADMINISTRATOR OPERATIONS GUIDE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Target Audience:** Platform Owners & Super Administrators  

---

## 1. Accessing the Platform Admin Console

1. Log in with an account having `isSuperAdmin = true`.
2. Navigate to `/platform-admin` or click **"Platform Revenue Admin"** under Billing &amp; Monetisation in the sidebar.

---

## 2. Managing Subscription Plans & Dynamic Pricing

1. Switch to the **Subscription Plans Manager** tab.
2. To update tier pricing, click **"Edit Pricing &amp; Limits"** on the target card.
3. Configure:
   - Monthly Price & Annual Price (automatically reflects 20% savings badge)
   - Included quotas (Users, Searches, Leads, AI Tokens, Emails, WhatsApp)
   - Trial duration days (0 for Free, 14 for standard tiers)
   - Active & Public toggles.
4. Changes take effect immediately without server restarts.

---

## 3. Granting VIP Entitlement Overrides

To grant specialized access or higher limits to strategic customer organizations:
1. Open the **Entitlement Overrides** tab.
2. Enter the organization's unique ID.
3. Select the feature key (e.g. `executive_bi`, `autonomous_agents`, `api_access`).
4. Set optional expiry dates and override reasons.
5. Click **"Apply Super-Admin Override"**. The tenant gains immediate server-side clearance.

---

## 4. Monitoring Revenue & Vendor Unit Economics

- **MRR & ARR:** Track normalized recurring revenue growth.
- **Gross Margin %:** Verify that revenue covers direct API costs (OpenAI GPT-4o, AWS compute, Resend email dispatches, Meta WhatsApp charges).
- **Churn Rate:** Ensure monthly cancellations stay below the 2.5% SLA threshold.
