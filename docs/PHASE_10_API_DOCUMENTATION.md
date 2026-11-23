# PHASE 10: REST API SPECIFICATION AND ENDPOINT CATALOG

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  

---

## 1. Customer Organisation Billing Endpoints (`/billing`)

All endpoints in this group require a valid Bearer JWT and an active tenant session (`JwtAuthGuard`, `TenantGuard`).

| Method | Endpoint | Description | Request Body | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/billing/plans` | List public active subscription plans | None (Public) | Array of `SaasPlan` |
| `GET` | `/billing/subscription` | Current organization subscription details | None | `SaasSubscription` object with plan |
| `POST` | `/billing/subscription` | Subscribe to plan / start trial | `SubscribeDto` | `{ subscription, invoice }` |
| `POST` | `/billing/subscription/preview` | Preview plan proration, taxes & discounts | `BillingPreviewDto` | Price breakdown preview object |
| `POST` | `/billing/subscription/change-plan` | Upgrade/downgrade subscription | `ChangePlanDto` | Updated sub & proration invoice |
| `POST` | `/billing/subscription/cancel` | Cancel subscription | `CancelSubscriptionDto` | Updated subscription record |
| `GET` | `/billing/entitlements` | Feature access permissions & custom overrides | None | Entitlements status object |
| `GET` | `/billing/usage` | Real-time metered resource consumption | Query `?period=YYYY-MM` | Array of `ISaasUsageSummary` |
| `POST` | `/billing/usage/record` | Record usage consumption event | `RecordUsageDto` | `SaasUsageLedger` entry |
| `GET` | `/billing/invoices` | List organization invoices | Query `?page=1&limit=20` | Paginated invoices |
| `GET` | `/billing/invoices/:id` | Get invoice details | None | Invoice details with items |
| `GET` | `/billing/invoices/:id/html` | Render printable HTML invoice / PDF | None | Rendered HTML document |
| `POST` | `/billing/checkout` | Initialize gateway payment session | `InitializePaymentDto` | `{ authorizationUrl, reference }` |
| `POST` | `/billing/verify-payment` | Verify payment callback | `VerifyPaymentDto` | Updated `SaasPayment` object |
| `POST` | `/billing/coupons/validate` | Validate promo code | `ApplyCouponDto` | Discount calculation summary |

---

## 2. Super-Administrator Platform Endpoints (`/platform-admin`)

All endpoints in this group require `JwtAuthGuard` and `SuperAdminGuard` (`User.isSuperAdmin = true`).

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/platform-admin/plans` | List all internal & public subscription plans |
| `POST` | `/platform-admin/plans` | Create new SaaS pricing plan |
| `PATCH` | `/platform-admin/plans/:id` | Update plan pricing, limits, or features |
| `POST` | `/platform-admin/plans/seed` | Reseed default plans if missing |
| `POST` | `/platform-admin/entitlements/override` | Grant custom VIP feature or quota override |
| `GET` | `/platform-admin/coupons` | List all promo coupon codes |
| `POST` | `/platform-admin/coupons` | Create promotional coupon code |
| `GET` | `/platform-admin/taxes` | List international tax rate rules |
| `POST` | `/platform-admin/taxes` | Create tax rule for jurisdiction |
| `GET` | `/platform-admin/operating-costs` | List infrastructure & AI provider costs |
| `POST` | `/platform-admin/operating-costs` | Record vendor operating cost |
| `GET` | `/platform-admin/analytics/revenue` | Executive SaaS BI (MRR, ARR, Margins, Churn) |
| `GET` | `/platform-admin/invoices` | Platform-wide invoice audit ledger |
| `GET` | `/platform-admin/payments` | Platform-wide transactions ledger |

---

## 3. Public Payment Webhooks (`/webhooks/payments`)

| Method | Endpoint | Verification | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/webhooks/payments/paystack` | Header `x-paystack-signature` (HMAC-SHA512) | Ingests Paystack charge success/failure |
| `POST` | `/webhooks/payments/stripe` | Header `stripe-signature` (HMAC-SHA256) | Ingests Stripe checkout/intent events |
