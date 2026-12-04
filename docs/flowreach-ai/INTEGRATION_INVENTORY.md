# FlowReach AI — Integration Inventory

> **Document Reference:** `FR-DOC-S1-008` | **Version:** `1.0.0-stage1` | **Status:** `Draft — Stage 1 Foundation Baseline`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Rule:** Only integrations verified directly in source code are listed as live-capable; adapter presence never implies certified production connectivity.  
> **Last Updated:** 2026-12-03

---

## Table of Contents

1. [Integration Reality Classification](#1-integration-reality-classification)
2. [Integration Hub Connectors (`IntegrationsModule` — 10 Connectors)](#2-integration-hub-connectors-integrationsmodule--10-connectors)
3. [AI LLM Providers & Channel Gateways](#3-ai-llm-providers--channel-gateways)
4. [Payment Gateways & Global Tax Providers](#4-payment-gateways--global-tax-providers)
5. [Open API v1, OAuth 2.0 + PKCE & Webhook Delivery Engine](#5-open-api-v1-oauth-20--pkce--webhook-delivery-engine)
6. [Unimplemented / Placeholder Integrations Frequently Mentioned in Docs](#6-unimplemented--placeholder-integrations-frequently-mentioned-in-docs)

---

## 1. Integration Reality Classification

- **Real HTTP Implemented (`B`):** Makes live `fetch` / `nodemailer` calls when real credentials/secrets are configured; falls back gracefully or errors cleanly otherwise.
- **Hybrid HTTP + Simulation Fallback (`C`):** Tests/reads real HTTP for some operations while falling back to synthetic mock payloads or simulated stubs on other methods.
- **Simulated Stub Only (`C`/`F`):** Database configuration / registry interface exists, but sync/action/dispatch methods return synthetic values without making outbound HTTP requests.
- **Constants Only / Not Implemented (`F`):** Referenced in enum constants, Swagger strings, or older documentation with no implementation in source code.

---

## 2. Integration Hub Connectors (`IntegrationsModule` — 10 Connectors)

Registered in `ConnectorRegistryService` (`apps/api/src/modules/integrations/services/connector-registry.service.ts:33-42`). **All stored connector credentials are encrypted fail-closed with AES-256-GCM (`CONNECTOR_ENCRYPTION_KEY` or `ENCRYPTION_KEY`).**

| Connector Key | Source File | `testConnection()` | `syncData()` | `executeAction()` | Honest Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **HubSpot** | `hubspot.connector.ts` | Real `fetch` `/crm/v3/objects/contacts?limit=1` (no mock shortcut) | Real `fetch` (`inbound`); outbound returns `{ recordsProcessed: 1 }` stub | Real `POST /contacts` for `create_contact`; error otherwise | **B** (Inbound + `create_contact`) / **C** (Outbound sync) |
| **Slack** | `slack.connector.ts` | Real `fetch` `slack.com/api/auth.test` (or accepts `webhookUrl` directly) | N/A | Real `fetch` to `webhookUrl` or `slack.com/api/chat.postMessage` | **B** |
| **Google Workspace** | `google-workspace.connector.ts` | Real `fetch` `googleapis.com/oauth2/v3/userinfo` | N/A | Real `POST /calendar/v3/calendars/primary/events` (`create_calendar_event`) | **B** |
| **Generic Webhook** | `generic-webhook.connector.ts` | Checks `webhookUrl` presence only | N/A | Real `POST` w/ HMAC-SHA256 `X-FlowReach-Signature` *(does not invoke SSRF validator directly)* | **B / C** |
| **Salesforce** | `salesforce.connector.ts` | Real `fetch` `/services/oauth2/userinfo`; `mock_`/`test_` shortcut | Real SOQL `fetch` (`inbound`); **falls back to 5 mock records** on error/outbound | Real `create_lead` HTTP; **falls back to `simulated_success`** on error/other actions | **C** |
| **Shopify** | `shopify.connector.ts` | Real `fetch` `/admin/api/2024-01/shop.json`; `mock_`/`test_` shortcut | Real `fetch` orders/customers; **falls back to 12 mock records** if `!res.ok` | **100% simulated stub** (zero HTTP call) | **C** |
| **Twilio** | `twilio.connector.ts` | Real `fetch` `Accounts/{sid}.json`; `AC_mock`/`AC_test` shortcut | Stub (`0` records) | Real `Messages.json` `POST` for `send_sms`; **falls back to `dispatched_simulated`** on `!res.ok` | **C** |
| **Jira** | `jira.connector.ts` | Real `fetch` Jira REST v3; `mock_`/`test_` shortcut | **100% simulated stub** (`8` records) | **100% simulated stub** (`FLOW-1042`) | **C** |
| **Mailchimp** | `mailchimp.connector.ts` | Real `fetch` `/3.0/ping`; `mock_`/`test_` shortcut | **100% simulated stub** (`20` records) | **100% simulated stub** (`mc_hash_sub_01`) | **C** |
| **QuickBooks** | `quickbooks.connector.ts` | Real `fetch` `/v3/company/{realmId}/companyinfo`; `mock_`/`test_` shortcut | **100% simulated stub** (`15` records) | **100% simulated stub** (`QB-INV-8890`) | **C** |

*(Note: `EnterpriseWorkflowConnectorService.testConnector()` in Phase 21 checks only whether decrypted credential JSON is non-empty — it performs no live ping.)*

---

## 3. AI LLM Providers & Channel Gateways

| Integration | Env Vars / Secrets Required | Source Location | Real Network Transport | Fallback / Caveat | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **OpenAI Chat Completions** | `OPENAI_API_KEY`, `OPENAI_MODEL` | Native `fetch` in 9 AI services (`SearchInterpreter`, `AiAssistant`, `Scoring`, `CommunicationReply`, `SalesOutreachAgent`, `DealStrategyAgent`, `SalesProposal`, `TelegramAiAssistant`, `WorkflowAiProvider`) | `https://api.openai.com/v1/chat/completions` | Silently falls back to deterministic rules/templates when key missing or HTTP fails; **7 other AI classes store `openAiApiKey` without calling it** | **B / C** |
| **Google Gemini & Anthropic Claude** | `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` | `enterprise-workflow-ai-provider.service.ts` | Native `fetch` (Gemini & Anthropic endpoints) | Used **only** in Phase 21 Workflow AI; falls back to mock synthesis | **B** |
| **Google Places Platform (v1)** | `GOOGLE_PLACES_API_KEY` | `providers/adapters/google-places.adapter.ts` | `places.googleapis.com/v1/places:searchText` & `/{id}` | Falls back to OpenStreetMap Nominatim -> Mock provider | **B** |
| **OpenStreetMap Nominatim** | None | `providers/adapters/openstreetmap.adapter.ts` | `nominatim.openstreetmap.org` | Free fallback discovery provider | **B** |
| **Telegram Bot API** | Bot Token (`TELEGRAM_CRYPTO_KEY` encrypts at rest) | `telegram/services/telegram-api.service.ts` | `api.telegram.org/bot{token}/{method}` | Mock payloads returned for `mock_`/`test_` tokens or `NODE_ENV=test` | **B** |
| **Meta WhatsApp Cloud API** | `META_WA_PHONE_NUMBER_ID`, `META_WA_ACCESS_TOKEN`, App Secret | `communication/adapters/whatsapp.adapter.ts` | `graph.facebook.com/v20.0/{id}/messages` + HMAC `X-Hub-Signature-256` | Enforces 24h window + templates; `wamid.simulated.*` if unconfigured | **B** |
| **SMTP Email** | `EMAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | `email/email.service.ts` & `communication/adapters/email.adapter.ts` | `nodemailer` SMTP (with `List-Unsubscribe` in outreach) | Logs message to console / `sim-mail-*` when SMTP disabled; **Marketing `MultichannelDispatcherService` does not call SMTP/WhatsApp yet (returns fake IDs)** | **B** (Auth/Dunning/Comms) / **C** (Marketing P20) |
| **Custom HTTP Action (Workflows)** | Optional auth secret (`WORKFLOW_CREDENTIAL_KEY`) | `enterprise-workflows/adapters/custom-api-domain.adapter.ts` | Real `fetch()` with SSRF CIDR/hostname blocklist | Only fully HTTP-real domain adapter of 8 workflow adapters | **B** |
| **Expo Push / APNs / FCM** | `EXPO_ACCESS_TOKEN`, APNs `.p8`, FCM JSON (unused) | `mobile/services/mobile-push.service.ts` | **None** (`sendToProvider` logs and returns synthetic `200_OK`) | Native push libraries missing in `apps/mobile` | **C / E** |

---

## 4. Payment Gateways & Global Tax Providers

### Payment Gateways
| Provider | Adapter Class | Real HTTP Operations | Signature / Security | Status |
| :--- | :--- | :--- | :--- | :---: |
| **Paystack** | `PaystackAdapter` (`billing`) & `PaystackPaymentProvider` (`payment-engine`) | `api.paystack.co` initialize, verify, transactions, refunds, health | HMAC-SHA512 webhook verification; fail-closed `PAYMENT_ENCRYPTION_KEY`; mock mode for `sk_test_mock` | **B** |
| **Stripe** | `StripeAdapter` (`billing`) & `StripePaymentProvider` (`payment-engine`) | `api.stripe.com/v1` checkout sessions, payment intents, search, transactions, refunds, `/balance` | Timestamped HMAC-SHA256 `Stripe-Signature` replay defense; mock mode for `sk_test_mock` | **B** |
| **Flutterwave** | `FlutterwavePaymentProvider` (`payment-engine`) | `api.flutterwave.com/v3` initialize, verify, transactions, refunds, health | Timing-safe `verif-hash` signature verification | **B** |
| **PayPal / Adyen** | *None* | *None* (only enum strings in `global-multi-tenant.constants.ts`) | Not implemented | **F** |

### Tax Providers & Validation
| Provider | Implementation Reality | Status |
| :--- | :--- | :---: |
| `MANUAL_ENGINE` | Full `BigInt` scaled-decimal calculation (`TaxCalculationService`), B2B reverse charge, exemptions, SHA-256 snapshots | **B** |
| `STRIPE_TAX`, `AVALARA`, `TAXJAR`, `VERTEX` | Encrypted DB configuration rows (`TAX_PROVIDER_ENCRYPTION_KEY`) + circuit-breaker resilience skeleton; **zero HTTP calculation adapters implemented** | **D / F** |
| `VIES` / External VAT ID Verification | Only `SyntaxFormatVerificationAdapter` (`BUILTIN_SYNTAX_VALIDATOR`) exists, returning `authoritativeExternalCheckPerformed: false`; **zero VIES/HMRC/FIRS HTTP clients exist** | **F** |

---

## 5. Open API v1, OAuth 2.0 + PKCE & Webhook Delivery Engine

- **Open API v1 (`OpenApiV1Controller`):** Secured by `OpenApiAuthGuard` + `RequireScopesGuard` supporting `fr_live_*` SHA-256 API keys and `fr_tok_*` OAuth tokens. **Important Prefix Defect:** `@Controller('api/v1')` combined with global `setGlobalPrefix('api/v1')` mounts resources at **`/api/v1/api/v1/leads`**, `/api/v1/api/v1/opportunities`, `/api/v1/api/v1/customers`, and `/api/v1/api/v1/tickets`. Similarly, legacy integration controllers mount at `/api/v1/api/integrations/*` and `/api/v1/api/developers/*`.
- **OAuth 2.0 Server (`OAuthServerController` at `/api/v1/oauth/*`):** Supports authorization codes, RFC 7636 PKCE (`S256`), refresh token rotation, and introspection (`IntegrationOAuthClient`, `IntegrationOAuthToken`).
- **Outbound Webhooks (`WebhookManagementService`):** Validates destination URLs with DNS SSRF filtering (`validateDestinationUrl`), signs payloads with HMAC-SHA256 (`X-FlowReach-Signature`), and logs deliveries/outbox events. *(Uses legacy SHA-256 `ENCRYPTION_KEY` fallback rather than fail-closed utility.)*

---

## 6. Unimplemented / Placeholder Integrations Frequently Mentioned in Docs

1. **Airtable (`09_AIRTABLE_AND_THIRD_PARTY_INTEGRATIONS.md`):** Planned in Phase 0/architecture specs; **no Airtable connector, module, or controller exists** in the repository (**F**).
2. **Resend Email (`platform-admin.controller.ts` Swagger string & vendor register):** Not implemented; runtime email transport uses `nodemailer` SMTP only (**F**).
3. **Vonage / A2P 10DLC SMS (`PHASE_20_KNOWN_LIMITATIONS.md`):** Only `Twilio` connector exists (with SMS fallback simulation on `!res.ok`); Vonage is not implemented (**F**).
4. **PayPal, Adyen, Avalara, TaxJar, Vertex, Stripe Tax, EU VIES:** Configuration strings/placeholders only (**F / D**).

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
