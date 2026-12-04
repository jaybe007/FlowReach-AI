---
doc_id: FR-DOC-HC-0001
title: "Getting Started, Sign-In, TOTP MFA & Workspace Setup"
category: "getting-started"
audience: ["ORG_OWNER", "ORG_ADMIN", "FINANCE_ADMIN", "MANAGER", "SALES_REP", "STAFF"]
product_version: "2.22.0"
feature_status: "A"
last_verified: "2026-12-04"
keywords: ["login", "register", "mfa", "totp", "onboarding", "workspace", "organisation", "password"]
related_routes: ["/login", "/register", "/verify-email", "/onboarding", "/dashboard", "/settings/profile", "/security"]
---

# Getting Started, Sign-In, TOTP MFA & Workspace Setup

> **Document Reference:** `FR-DOC-HC-0001` | **Product Version:** `2.22.0` | **Status:** `Verified (A)`

## Creating Your Account & First Workspace
1. Open `/login` and select **Create organisation account** (`/register`).
2. Enter your name, work email, password (8+ characters), and organisation name, then click **Initialize Organisation Account**.
3. Open the verification email link (`/verify-email?token=...`) and sign in at `/login`.

## Enrolling TOTP Multi-Factor Authentication
1. Navigate to **Security & Governance** -> **Enterprise Security Center** (`/security`) -> **MFA & Sessions**.
2. Scan the TOTP secret into your authenticator app, confirm a 6-digit code, and store your **8 single-use recovery codes** offline.

## Switching Organisations
Use the workspace selector in the top-left of `TopNavbar` to switch active organisations (`X-Tenant-Id`) or click **Create New Organisation** (`/onboarding`).

**Full Guide:** [Customer Onboarding Guide](../../02-customer-guides/CUSTOMER_ONBOARDING_GUIDE.md)
