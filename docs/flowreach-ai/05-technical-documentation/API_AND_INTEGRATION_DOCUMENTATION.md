# FlowReach AI — API and Integration Documentation

> **Document Reference:** `FR-DOC-TEC-003` | **Version:** `1.0.0-stage6` | **Status:** `Draft — Stage 6 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Audience:** Integration Developers, Partner Engineers, Customer IT Architects  
> **Canonical Source:** `docs/flowreach-ai/05-technical-documentation/API_AND_INTEGRATION_DOCUMENTATION.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [REST API Standards, Envelopes, Rate Limits & Swagger Explorer](#2-rest-api-standards-envelopes-rate-limits--swagger-explorer)
3. [Critical Active Routing Notice (`LIM-API-01` Double-Prefix Inventory)](#3-critical-active-routing-notice-lim-api-01-double-prefix-inventory)
4. [Authentication Methods (Tenant JWT, Scoped API Keys & OAuth 2.0 PKCE)](#4-authentication-methods-tenant-jwt-scoped-api-keys--oauth-20-pkce)
5. [Open API v1 Resource Endpoints](#5-open-api-v1-resource-endpoints)
6. [Outbound & Inbound Webhook Security & Signature Verification](#6-outbound--inbound-webhook-security--signature-verification)
7. [Third-Party Connector & Provider Reference Matrix](#7-third-party-connector--provider-reference-matrix)
8. [Integration Error Codes & Developer Troubleshooting](#8-integration-error-codes--developer-troubleshooting)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-TEC-003` |
| Publication Track | `05-technical-documentation/` (Stage 6 Deliverable 3 of 3) |
| Live Spec Explorer | `http://<api-host>:3000/api/docs` (OpenAPI 3.0 Swagger UI) |
| Source Baseline | [`INTEGRATION_INVENTORY.md`](../INTEGRATION_INVENTORY.md), [`MODULE_INVENTORY.md`](../MODULE_INVENTORY.md) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage6` | 2026-12-04 | API & Integrations Audit | Initial Stage 6 API & Integration Developer Guide with verified Swagger capture, auth examples, HMAC verification snippet, and `LIM-API-01` prefix mapping. |

---

## 2. REST API Standards, Envelopes, Rate Limits & Swagger Explorer

- **Base URL:** `http://localhost:3000/api/v1` (local) / `https://<your-domain>/api/v1` (VPS/cloud), configured via `app.setGlobalPrefix('api/v1')` (`apps/api/src/main.ts:26`).
- **Interactive OpenAPI 3.0 Docs:** Available at `/api/docs` (`75` Swagger tag groups, built-in **Authorize** Bearer token dialog).
- **Standard Response Envelope (`TransformInterceptor`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "data": { "...": "..." },
    "timestamp": "2026-12-04T07:13:39.406Z"
  }
  ```
- **Validation & Rate Limiting:** Strict DTO validation rejects unknown properties (`forbidNonWhitelisted: true`, HTTP `400`). Default global throttle is **`100` requests per `60` seconds** (`ThrottlerModule`, HTTP `429`).

![FlowReach AI Swagger OpenAPI 3.0 Explorer](../08-screenshots-and-media/swagger-api-docs-local.png)
*Figure 1 — Authentic capture of the live NestJS Swagger UI (`/api/docs`) showing `FlowReach AI Enterprise API 1.0.0 (OAS 3.0)` and Health/Audit endpoints.*

---

## 3. Critical Active Routing Notice (`LIM-API-01` Double-Prefix Inventory)

Because `apps/api/src/main.ts:26` sets `app.setGlobalPrefix('api/v1')`, any NestJS controller that also includes `'api/v1...'` or `'api/...'` inside `@Controller(...)` currently mounts with a doubled prefix in live runtime and Swagger:

- **`25` Controllers Mounted at `/api/v1/api/v1/...`:**
  - **Open API & Integration Hub:** `OpenApiV1Controller` (`/api/v1/api/v1/{leads,opportunities,customers,tickets}`), `EnterpriseIntegrationHubController` (`/api/v1/api/v1/integrations`)
  - **Phase 21 Enterprise Workflows (6):** `ai`, `approvals`, `decision-tables`, `rules`, `simulation`, and `marketplace` secondary path
  - **Phase 22 Commercialisation (17):** `admin/collections`, `collections/notifications`, `admin/compliance-audit`, `admin/billing`, `billing` (`CustomerBillingController`), `portal`, `admin/contracts`, `contracts`, `admin/licensing`, `licensing`, `admin/payments`, `payments`, `payments/webhooks`, `admin/revenue-intelligence`, `admin/console`, `admin/tax`, `tax`.
- **`4` Legacy Integration Controllers Mounted at `/api/v1/api/...`:** `DeveloperPortalController` (`/api/v1/api/developers`), `IntegrationMarketplaceController` (`/api/v1/api/integrations/marketplace`), `IntegrationSyncController` (`/api/v1/api/integrations/sync`), and `WebhookManagementController` (`/api/v1/api/integrations/webhooks`).
- **Developer Guidance:** Always inspect `/api/docs` for the active mounted path before hardcoding external webhook or API consumer URLs, and note that normalising `CustomerBillingController` requires resolving the `GET /billing/invoices` overlap with Phase 10 `BillingController`.

---

## 4. Authentication Methods (Tenant JWT, Scoped API Keys & OAuth 2.0 PKCE)

### Method A — Tenant Workspace JWT (Web / Mobile / Internal Clients)
1. Authenticate via `POST /api/v1/auth/login` with `{ email, password }` -> returns `accessToken` (`15m`) and rotating `refreshToken` (`7d`).
2. Pass headers on every authenticated request:
   ```http
   Authorization: Bearer <accessToken>
   X-Tenant-Id: <activeOrganisationId>
   ```
3. Rotate tokens via `POST /api/v1/auth/refresh` and switch tenants via `POST /api/v1/auth/switch-organisation`.

### Method B — Scoped API Keys (`OpenApiAuthGuard` + `RequireScopesGuard`)
- Created in **Developer Portal** (`/developers`) with prefix `fr_live_*`; only the SHA-256 hash is stored in `IntegrationApiKey`.
- Supply as `Authorization: Bearer fr_live_<key>` (or `X-API-Key: fr_live_<key>`). Enforces exact `@RequireScopes(...)` permissions (`leads:read`, `leads:write`, `opportunities:read`, `opportunities:write`, `customers:read`, `tickets:read`, `tickets:write`).

### Method C — RFC 6749 OAuth 2.0 Server with PKCE (`S256`)
- Mounted cleanly at **`/api/v1/oauth/*`** (`OAuthServerController`): supports authorisation codes, PKCE `code_challenge` / `code_verifier`, refresh token rotation, and token introspection issuing `fr_tok_*` Bearer tokens.

---

## 5. Open API v1 Resource Endpoints

Exposed by `OpenApiV1Controller` (currently mounted at `/api/v1/api/v1/...` under `LIM-API-01`; envelopes responses with `{ success: true, data, meta: { version: 'v1', timestamp, pagination } }`):

| Method & Resource | Required Scope | Description |
| :--- | :--- | :--- |
| `GET` `/leads`, `GET` `/leads/:id` | `leads:read` | Paginated tenant leads list & single lead lookup |
| `POST` `/leads`, `PATCH` `/leads/:id` | `leads:write` | Create or update CRM lead records |
| `GET` `/opportunities`, `POST` `/opportunities` | `opportunities:read`, `opportunities:write` | List & create sales opportunities |
| `GET` `/customers` | `customers:read` | List tenant customer accounts |
| `GET` `/tickets`, `POST` `/tickets` | `tickets:read`, `tickets:write` | List & create customer support tickets |

---

## 6. Outbound & Inbound Webhook Security & Signature Verification

### Outbound Webhooks (`WebhookManagementService`)
- Destination URLs pass DNS-resolving SSRF validation (`validateDestinationUrl` blocks `localhost`, private RFC 1918 IPv4, IPv6 loopback/ULA, and cloud metadata `169.254.169.254`).
- Payloads include an HMAC-SHA256 signature in the `X-FlowReach-Signature` header.

**Receiver Verification Example (Node.js):**
```javascript
const crypto = require('crypto');

function verifyFlowReachWebhook(rawBody, signatureHeader, signingSecret) {
  const expected = crypto
    .createHmac('sha256', signingSecret)
    .update(rawBody, 'utf8')
    .digest('hex');
  const received = String(signatureHeader || '').replace(/^sha256=/, '');
  if (expected.length !== received.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}
```

### Inbound Provider Webhook Signature Verification
- **Paystack:** HMAC-SHA512 (`x-paystack-signature`) in `PaymentSecurityService` & `PaystackAdapter`.
- **Stripe:** Timestamped HMAC-SHA256 (`Stripe-Signature`) with replay protection in `PaymentSecurityService` & `StripeAdapter`.
- **Flutterwave:** Timing-safe `verif-hash` check in `PaymentSecurityService`.
- **Meta WhatsApp Cloud API:** HMAC-SHA256 (`X-Hub-Signature-256`) in `WhatsappChannelAdapter`.
- **Universal Inbound Gateway (`IntegrationsModule`):** Supports Shopify, Stripe, Slack v0, HubSpot, and Meta WhatsApp signature verification with SHA-256 replay receipts (`InboundWebhookReceipt`).

---

## 7. Third-Party Connector & Provider Reference Matrix

![FlowReach AI Enterprise Integration Hub](../08-screenshots-and-media/web-integrations-hub.png)
*Figure 2 — Authentic live capture of Enterprise Integration Hub (`/integrations`) displaying the 9 integration management tabs (`Hub Overview`, `Marketplace`, `Connected Accounts`, `Data Synchronisation`, `AI Assistant`, `AI Agent Actions`, `Webhooks Gateway`, `Developer Portal`, `Governance & Usage`).*

| Integration / Provider | Transport Status | Verified Live Operations | Current Caveat / Fallback |
| :--- | :---: | :--- | :--- |
| **HubSpot** | **Real HTTP (`B`)** | Connection test, inbound contact sync, `create_contact` | Outbound sync stubbed (`{ recordsProcessed: 1 }`) |
| **Slack** | **Real HTTP (`B`)** | `auth.test`, webhook & `chat.postMessage` | — |
| **Google Workspace** | **Real HTTP (`B`)** | `userinfo`, `create_calendar_event` | — |
| **Custom API (`custom_api` workflow adapter)** | **Real HTTP (`B`)** | General HTTP `fetch` w/ SSRF CIDR/hostname blocklist | — |
| **Google Places v1 & OpenStreetMap** | **Real HTTP (`B`)** | Business search & place details | Falls back to OSM / mock when key missing |
| **Telegram Bot API** | **Real HTTP (`B`)** | Direct `api.telegram.org` `fetch` + AES-256-GCM token vault | Mock mode for `mock_`/`test_` tokens |
| **Meta WhatsApp Cloud API v20** | **Real HTTP (`B`)** | Graph API messaging + HMAC webhook + 24h window | Simulated (`wamid.simulated.*`) when unconfigured |
| **SMTP Email (`nodemailer`)** | **Real SMTP (`B`)** | Transactional & outreach mail (`List-Unsubscribe`) | Console log / `sim-mail-*` when `EMAIL_PROVIDER=development` |
| **Paystack, Stripe, Flutterwave** | **Real HTTP (`B`)** | Init, verify, transactions, refunds, health, webhooks | Sandbox mock when keys missing or `sk_test_mock` |
| **Salesforce, Shopify, Twilio** | **Hybrid (`C`)** | Auth test + partial reads/SMS (`Salesforce` create_lead, `Twilio` SMS) | Fall back to mock records/simulated status on error; `Shopify` action is simulated |
| **Jira, Mailchimp, QuickBooks** | **Simulated (`C`)** | Auth ping only | `syncData()` and `executeAction()` return synthetic stubs |
| **Airtable, Resend, Vonage, PayPal, Adyen, Stripe Tax, Avalara, TaxJar, Vertex, VIES** | **Not Implemented (`F/D`)** | None | Enum/config placeholders or absent from codebase |

---

## 8. Integration Error Codes & Developer Troubleshooting

| HTTP Code | Common Meaning | Recommended Fix |
| :---: | :--- | :--- |
| `400` | Unknown JSON field rejected by `ValidationPipe` (`forbidNonWhitelisted`) | Remove undocumented properties and match Swagger DTO schema. |
| `401` | Expired 15m JWT, invalid `fr_live_*` key, or revoked OAuth token | Refresh JWT via `/api/v1/auth/refresh` or regenerate API key. |
| `403` | Tenant membership inactive, missing `PermissionCode`, or missing OAuth scope | Verify `X-Tenant-Id`, user role in `/settings/roles`, or API key scopes. |
| `404` | Endpoint hit without accounting for `LIM-API-01` double prefix | Verify active route path in `http://<api-host>/api/docs`. |
| `429` | Global rate limit exceeded (`100 req / 60s`) | Implement exponential backoff and batch requests where supported. |
| `500` | Fail-closed encryption key missing (`CONNECTOR_ENCRYPTION_KEY`, `PAYMENT_ENCRYPTION_KEY`, etc.) | Configure valid 32-byte keys in runtime environment. |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
