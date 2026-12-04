---
doc_id: FR-DOC-HC-0005
title: "Plans, Invoices, Native VAT/GST & Enterprise Licences"
category: "billing-licensing"
audience: ["ORG_OWNER", "FINANCE_ADMIN", "ORG_ADMIN"]
product_version: "2.22.0"
feature_status: "B"
last_verified: "2026-12-04"
keywords: ["pricing", "billing", "invoices", "pdf", "paystack", "stripe", "flutterwave", "tax", "vat", "gst", "licensing", "ed25519"]
related_routes: ["/pricing", "/billing", "/self-service", "/licensing"]
---

# Plans, Invoices, Native VAT/GST & Enterprise Licences

> **Document Reference:** `FR-DOC-HC-0005` | **Product Version:** `2.22.0` | **Status:** `Engines Verified (B) / Portal Prefix Caveat (C)`

## Comparing Plans & Quotas
Visit **Billing & Monetisation** -> **Plans & Pricing** (`/pricing`) to compare the 5 tiers (`Free Starter` \$0, `Starter Pro` \$49/mo, `Professional` \$149/mo, `Business Scale` \$399/mo, `Enterprise Sovereign` \$999/mo; ~20% savings on annual plans).

## Billing Portal, Tax & Enterprise Licensing
- **Invoices & Payments (`/billing`):** Review subscription status, billing contacts, vector PDF invoices (`pdfkit`), credit notes, and Paystack/Stripe/Flutterwave payment history.
- **Native Tax Compliance:** FlowReach AI's `MANUAL_ENGINE` calculates global VAT/GST, reverse charges, and exemptions with zero-float `BigInt` precision. *(External Avalara, Stripe Tax, TaxJar, Vertex, and VIES APIs are not yet implemented.)*
- **Enterprise Licensing (`/licensing`):** Inspect Ed25519-signed licences and manage deployment seats.
- **Route Tip:** Open `/self-service` directly rather than Sidebar `/portal` (`LIM-WEB-02`); note `/self-service` and `/billing/overview` await `LIM-API-01` controller prefix cleanup.

**Full Guide:** [Customer User Manual — Billing & Licensing](../../02-customer-guides/CUSTOMER_USER_MANUAL.md#11-billing-commercial-self-service--enterprise-licensing)
