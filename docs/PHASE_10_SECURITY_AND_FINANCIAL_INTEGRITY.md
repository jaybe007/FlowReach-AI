# PHASE 10: SECURITY ARCHITECTURE, AUDIT LOGGING AND FINANCIAL INTEGRITY

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  

---

## 1. Zero Raw Cardholder Data Storage (PCI-DSS Compliance)

FlowReach AI strictly adheres to PCI-DSS Level 1 compliance:
- **No Card Numbers:** No primary account numbers (PAN), credit card digits, or security codes (CVV/CVC) ever enter FlowReach AI servers or databases.
- **Tokenized Authorizations:** Customer checkout interactions take place in PCI-DSS certified gateway environments (Stripe Checkout and Paystack Hosted Elements). FlowReach AI stores only reusable authorization tokens and transaction references.

---

## 2. Server-Side Privilege Separation & Defense-in-Depth

```mermaid
graph LR
    Req[Incoming HTTP Request] --> JWT[JwtAuthGuard: Validates Access Token]
    JWT --> Roles[Role & SuperAdminGuard]
    Roles --> Tenant[TenantGuard: Verifies Organisation Context]
    Tenant --> Entitlement[EntitlementGuard: Feature Licensing & Quotas]
    Entitlement --> Controller[Module Controller Execution]
```

- Any attempt to access `/platform-admin/*` without `user.isSuperAdmin = true` results in an immediate `403 Forbidden` logged to the security audit trail.
- Any attempt to access `/billing/*` without organization membership results in a `401 Unauthorized` or `403 Forbidden`.

---

## 3. Cryptographic Signature Validation

All incoming webhook dispatches from Paystack and Stripe are subjected to constant-time cryptographic hash verification:
- **Paystack:** HMAC-SHA512 calculated with `PAYSTACK_SECRET_KEY`.
- **Stripe:** HMAC-SHA256 calculated with `STRIPE_WEBHOOK_SECRET` across the signed timestamp payload.
- Requests failing signature verification are rejected with HTTP 400 and logged to security alerts.

---

## 4. Immutable Audit Records

Financial events cannot be modified or deleted:
- `SaasSubscriptionHistory` records every transition with timestamp, user ID, previous status, new status, and prorated adjustment.
- `SaasInvoice` numbers are sequentially unique and cannot be deleted once issued.
- `SaasPayment` records retain raw gateway verification payloads for audit review.
