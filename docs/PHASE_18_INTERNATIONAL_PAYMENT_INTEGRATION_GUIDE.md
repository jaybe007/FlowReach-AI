# FlowReach AI — Phase 18: International Payment Gateway Integration Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_INTERNATIONAL_PAYMENT_INTEGRATION_GUIDE.md`  

---

## 1. Overview

FlowReach AI accepts payments globally by integrating localized payment providers suited to regional customer preferences, local banking networks, and statutory compliance requirements.

Phase 18 introduces **Smart Regional Payment Provider Routing (`RegionalPaymentProvider` - Model 232)**.

---

## 2. Gateway Provider Matrix by Region

| Region / Market | Primary Provider | Supported Currencies | Local Payment Methods Supported |
| :--- | :--- | :--- | :--- |
| **Nigeria & West Africa** | **Paystack / Flutterwave** | NGN, GHS, USD | Debit/Credit Card, Bank Transfer, USSD, NIBSS Instant Pay |
| **Kenya & East Africa** | **Flutterwave / Paystack** | KES, USD | M-Pesa Mobile Money, Card, Bank Transfer |
| **South Africa** | **Paystack / Adyen** | ZAR, USD | Ozow Instant EFT, Visa/Mastercard |
| **UK & European Union** | **Stripe / Adyen** | GBP, EUR | SEPA Direct Debit, Bacs, iDEAL, Apple Pay, Google Pay |
| **North America** | **Stripe / PayPal** | USD, CAD | ACH Direct Debit, Credit Card, Apple Pay |
| **Middle East (UAE)** | **Stripe / Adyen** | AED, USD | Local Cards, Apple Pay, Wire Transfer |

---

## 3. Smart Gateway Selection Algorithm

When an invoice or checkout session is initiated:
1. **Jurisdiction Matching:** The system queries `RegionalPaymentProvider` matching `countryCode` and `currency`.
2. **Payment Method Filtering:** Filters providers that support the customer's selected method (e.g. Bank Transfer vs Card).
3. **Priority Ordering:** The highest priority enabled provider (`priority: 1`) is selected.
4. **Fallback Routing:** If the primary provider experiences transient downtime (HTTP 5xx / timeout), transactions automatically failover to secondary configured providers (`isFallback: true`).

---

## 4. Webhook Security & Fraud Prevention

- **HMAC Signatures:** All payment webhooks require cryptographic signature verification (Stripe `Stripe-Signature`, Paystack `x-paystack-signature`, Flutterwave `verif-hash`).
- **Never Rely on Frontend Confirmation:** Subscriptions and feature entitlements are unlocked **only** upon cryptographic receipt and verification of server-to-server payment webhooks.
- **Idempotency Defense:** Webhook event IDs are deduplicated in Redis/PostgreSQL to prevent double-crediting.
