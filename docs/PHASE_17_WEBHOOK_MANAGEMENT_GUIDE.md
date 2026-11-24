# Phase 17: Universal Webhook Management Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Inbound & Outbound Webhook Services  
**Database Tables:** `inbound_webhook_receipts`, `integration_webhook_endpoints`, `integration_webhook_deliveries`  

---

## 1. Webhook Architecture Overview

FlowReach AI provides a bi-directional webhook gateway:
1. **Inbound Webhook Receiver:** Ingests events from external providers (e.g. Shopify `orders/create`, Stripe `invoice.payment_succeeded`, HubSpot `contact.creation`).
2. **Outbound Webhook Dispatcher:** Broadcasts internal FlowReach AI events (`lead.created`, `opportunity.won`, `task.completed`) to subscriber endpoints.

---

## 2. Inbound Cryptographic Verification Gateway

To prevent spoofed payloads, every inbound webhook must pass signature verification:

| Provider | Signature Header | Verification Algorithm |
| :--- | :--- | :--- |
| **Shopify** | `X-Shopify-Hmac-Sha256` | HMAC-SHA256 base64 digest of raw body |
| **Stripe** | `stripe-signature` | Timestamped HMAC-SHA256 (`t=...,v1=...`) |
| **Slack** | `X-Slack-Signature` | Versioned HMAC-SHA256 (`v0=...`) with request timestamp |
| **HubSpot** | `X-HubSpot-Signature-v3` | SHA-256 hash of URL + method + body + timestamp |
| **Meta WhatsApp**| `X-Hub-Signature-256` | SHA-256 HMAC of raw body |
| **Generic** | `X-Signature` | Standard HMAC-SHA256 hex digest |

### Replay Attack Prevention
The inbound service calculates a SHA-256 hash of the raw payload. If a duplicate hash is received within 24 hours for the same provider, the payload is safely discarded and logged as a duplicate.

---

## 3. Outbound Webhook Delivery & SSRF Protection

1. **Cryptographic Signing:** Outbound dispatches include an `X-FlowReach-Signature` header calculated with HMAC-SHA256 using the subscriber's endpoint secret.
2. **Pre-Flight DNS SSRF Defense:** The endpoint URL is resolved before connection. Requests resolving to RFC 1918 private subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), loopback (`127.0.0.1`), link-local, or cloud metadata endpoints (`169.254.169.254`) are blocked before socket connection.
3. **Resilient Retry Queue:** Deliveries execute through BullMQ with exponential backoff (up to 5 retry attempts). Endpoints with 10 consecutive failures are automatically paused.
