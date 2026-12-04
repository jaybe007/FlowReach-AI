# FlowReach AI — Troubleshooting and FAQ Guide

> **Document Reference:** `FR-DOC-SUP-003` | **Version:** `1.0.0-stage7` | **Status:** `Draft — Stage 7 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Audience:** All Customers, Organisation Admins, Support Agents, Self-Hosted Operators  
> **Canonical Source:** `docs/flowreach-ai/06-training-and-support/TROUBLESHOOTING_AND_FAQ_GUIDE.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Authentication, MFA & Workspace Access FAQ](#2-authentication-mfa--workspace-access-faq)
3. [Roles, Permissions & Navigation FAQ](#3-roles-permissions--navigation-faq)
4. [Discovery, CRM, Telegram & Outreach FAQ](#4-discovery-crm-telegram--outreach-faq)
5. [AI Assistants & Enterprise Workflow Studio FAQ](#5-ai-assistants--enterprise-workflow-studio-faq)
6. [Billing, Commercial Portal, Tax & Licensing FAQ](#6-billing-commercial-portal-tax--licensing-faq)
7. [Integrations, Open API & Webhooks FAQ](#7-integrations-open-api--webhooks-faq)
8. [Mobile, PWA & Local/Self-Hosted Operations FAQ](#8-mobile-pwa--localself-hosted-operations-faq)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-SUP-003` |
| Publication Track | `06-training-and-support/` (Stage 7 Deliverable 3 of 4) |
| Source Limitations | [`KNOWN_LIMITATIONS.md`](../KNOWN_LIMITATIONS.md) (`FR-DOC-S1-010`) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage7` | 2026-12-04 | Support & QA Engineering | Initial Stage 7 Troubleshooting & FAQ Guide aligned with live workspace behaviour and verified limitations. |

---

## 2. Authentication, MFA & Workspace Access FAQ

- **Q: Why was my account locked after entering the wrong password?**  
  **A:** FlowReach AI enforces brute-force protection (`BruteForceProtectionService` / `AuthService`): **5 consecutive failed login attempts** automatically lock the account for **15 minutes** and log a security alert. Wait 15 minutes or reset your password via `/forgot-password`.

- **Q: Why was I signed out after ~15–20 minutes of inactivity?**  
  **A:** Access JWTs default to a **15-minute expiry** (`JWT_ACCESS_EXPIRATION="15m"`). On `401 Unauthorized`, the web client clears local auth storage and returns cleanly to `/login`. Save workflow drafts regularly before stepping away.

- **Q: My 6-digit TOTP MFA code keeps failing. What should I check?**  
  **A:** FlowReach AI validates RFC 6238 TOTP codes with a ±30-second drift window. Enable automatic network time sync on your phone, or sign in using one of the **8 single-use recovery codes** saved during MFA enrolment.

- **Q: I registered an account locally/in staging, but no verification email arrived.**  
  **A:** Check whether `EMAIL_PROVIDER` in `.env` is set to `development` (which logs verification links to the NestJS API console rather than sending via SMTP). Switch to `EMAIL_PROVIDER=smtp` pointing to local MailHog (`localhost:1025`, UI `http://localhost:8025/`) or a real SMTP server.

---

## 3. Roles, Permissions & Navigation FAQ

- **Q: Why can a `SALES_REP` or `STAFF` user see Platform Admin and Administration links in the left Sidebar?**  
  **A:** In the current UI build (`LIM-SEC-01`), `Sidebar.tsx` renders all 15 sections unconditionally while **backend API guards (`PermissionsGuard`, `TenantGuard`, `SuperAdminGuard`) enforce strict server-side access control**. Clicking an unauthorized admin page returns HTTP `403 Forbidden` safely without exposing data.

- **Q: We need a "Marketing Manager", "HR Manager", "Support Agent", or "Workflow Designer" role, but only 7 system roles appear.**  
  **A:** FlowReach AI seeds 7 canonical `RoleCode` roles (`SUPER_ADMIN`, `ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN`, `MANAGER`, `SALES_REP`, `STAFF`). To add department-specific roles, open **Administration** -> **Roles & Permissions** (`/settings/roles`) as `ORG_OWNER`/`ORG_ADMIN` and click **Create Custom Role** to bundle the exact `PermissionCode` checkboxes needed.

- **Q: Where do I find Enterprise Support Helpdesk (`/support`) or Global Multi-Tenant Settings (`/global-saas`)?**  
  **A:** Both pages are active in `App.tsx` but omitted from `Sidebar.tsx` (`LIM-WEB-03`). Navigate directly to `/support` or `/global-saas` in your browser address bar.

- **Q: Why do two KPI cards on `/dashboard` say `"Unlocks in Phase 2"`?**  
  **A:** Those two summary badges are legacy Phase 1 onboarding labels; both **Discovery Studio** (`/discovery`) and **Telegram Connect** (`/settings/telegram`) are active in the left Sidebar immediately.

---

## 4. Discovery, CRM, Telegram & Outreach FAQ

- **Q: Why does Discovery Studio return OpenStreetMap or sample records instead of Google Places data?**  
  **A:** Live Google Places Platform (v1) queries require `GOOGLE_PLACES_API_KEY` in your backend `.env`. Without it, `ProvidersService` gracefully falls back to OpenStreetMap Nominatim and then mock fallback data.

- **Q: Why did my Phase 20 Marketing (`/marketing`) campaign return a `msg_*` ID without actually emailing recipients?**  
  **A:** Phase 20's `MultichannelDispatcherService` currently simulates outbound sends (`LIM-INT-01`). For live SMTP Email or Meta WhatsApp Cloud API (`v20.0`) outreach today, configure credentials in `/communication/channels` and send via **Multichannel Engagement** -> **Outreach Campaigns** (`/campaigns`).

---

## 5. AI Assistants & Enterprise Workflow Studio FAQ

- **Q: Does FlowReach AI require an OpenAI API key to run?**  
  **A:** No. All 9 live LLM-calling services (`SearchInterpreter`, CRM `AiAssistant`, `Scoring`, `CommunicationReply`, `SalesOutreach`, `DealStrategy`, `SalesProposal`, `TelegramAiAssistant`, and `EnterpriseWorkflowAiProvider`) fall back smoothly to deterministic rules/templates when `OPENAI_API_KEY` (or `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` for workflows) is absent.

- **Q: Why does submitting a prompt in AI Workflow Studio (`/workflows/ai-studio`) return `401` or `404`?**  
  **A:** `apps/web/src/api/workflow-ai.api.ts` currently uses raw `fetch` without attaching `Authorization` / `X-Tenant-Id` headers (`LIM-WEB-01`), and `EnterpriseWorkflowAiController` is affected by `LIM-API-01`. Build and validate DAGs directly in **Visual Designer** (`/workflows/designer`) until patched.

- **Q: Why didn't my scheduled cron workflow run automatically overnight?**  
  **A:** `EnterpriseWorkflowScheduleService` parses 5-field cron expressions accurately, **but no active `@Cron` daemon or BullMQ worker loop is currently wired** (`LIM-WRK-01`/`02`). Trigger workflow runs manually or via inbound webhook calls in the current release.

- **Q: Why did a Finance/Sales/HR action node in my workflow return a synthetic ID like `inv_*` or `ticket_*`?**  
  **A:** `6` of `7` internal workflow domain adapters are currently simulated scaffolds (`LIM-INT-01`). Use **Custom API HTTP** (`custom_api`) nodes for live SSRF-protected outbound HTTP requests.

- **Q: Why was my Custom API or Webhook destination rejected?**  
  **A:** FlowReach AI's SSRF guards (`validateDestinationUrl`, `isRestrictedHost`) block `localhost`, RFC 1918 private IPs (`10.x`, `172.16–31.x`, `192.168.x`), IPv6 loopback/ULA, and cloud metadata (`169.254.169.254`). Point actions and webhooks only to public HTTPS URLs.

---

## 6. Billing, Commercial Portal, Tax & Licensing FAQ

- **Q: Why does clicking `Self-Service Portal` in the Sidebar show a public token page instead of my commercial portal?**  
  **A:** `/portal` is matched first by the public Phase 8 `CustomerPortalPage` (`App.tsx:277`, `LIM-WEB-02`). Navigate directly to `/self-service` for the Phase 22 Commercial Self-Service Portal.

- **Q: Why do `/self-service`, `/admin/console`, and `/billing/overview` show `Cannot GET /api/v1/...` 404 errors?**  
  **A:** `25` NestJS controllers declare `@Controller('api/v1/...')` on top of global `setGlobalPrefix('api/v1')` (`LIM-API-01`), mounting their routes at `/api/v1/api/v1/...`. Track Engineering's prefix normalisation pass and inspect active paths in Swagger (`/api/docs`).

- **Q: Can we enable Avalara, Stripe Tax, TaxJar, Vertex, PayPal, or Adyen today?**  
  **A:** Not yet (`LIM-FIN-01`). Native `MANUAL_ENGINE` (`BigInt` global VAT/GST, exemptions, reverse charge) and **Paystack, Stripe, and Flutterwave** payment adapters are implemented; external tax APIs, EU VIES, PayPal, and Adyen are currently placeholders/constants only.

---

## 7. Integrations, Open API & Webhooks FAQ

- **Q: Which connectors execute real third-party API calls today?**  
  **A:** `HubSpot` (inbound + `create_contact`), `Slack`, `Google Workspace` (Calendar), `Telegram`, `Meta WhatsApp v20`, `SMTP Email`, `Google Places`, `OpenStreetMap`, `Paystack`, `Stripe`, `Flutterwave`, and `Custom API HTTP`. `Salesforce`, `Shopify`, and `Twilio` mix real HTTP with fallback mocks; `Jira`, `Mailchimp`, and `QuickBooks` sync/actions are simulated stubs; `Airtable` and `Resend` are not implemented.

- **Q: Why does my API key request to `GET /api/v1/leads` return `404`?**  
  **A:** `OpenApiV1Controller` declares `@Controller('api/v1')` under global prefix `api/v1` (`LIM-API-01`), currently mounting at `/api/v1/api/v1/leads`. Always confirm mounted paths in `/api/docs`.

---

## 8. Mobile, PWA & Local/Self-Hosted Operations FAQ

- **Q: Where can I download the iOS or Android app?**  
  **A:** `apps/mobile` is an early Expo prototype shell lacking native store packages, persistent Keychain/Keystore wiring, and APNs/FCM push delivery (`MOBILE_CAPABILITY_REGISTER.md`). Use FlowReach AI in your mobile browser and install it as a PWA (**Add to Home Screen**).

- **Q: On Windows with WSL 2 Docker Engine, why did PostgreSQL/Redis disconnect after I closed Ubuntu?**  
  **A:** WSL 2 automatically stops Ubuntu ~10 seconds after the last Linux terminal closes. Keep one Ubuntu terminal open while developing, or configure `vmIdleTimeout=-1` under `[wsl2]` in `%USERPROFILE%\.wslconfig`.

- **Q: Why does `npm run test:e2e --workspace=apps/api` fail with `Cannot use import statement outside a module` in `fontkit`?**  
  **A:** `apps/api/test/jest-e2e.json` does not yet include an ESM `transformIgnorePatterns` or module mapper for `pdfkit` -> `fontkit`. All unit and integration suites (`npm test`: `204` suites / `1,192` tests) pass cleanly.

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
