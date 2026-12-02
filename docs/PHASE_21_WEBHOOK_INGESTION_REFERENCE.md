# FlowReach AI — Phase 21 Webhook Ingestion Reference
## Inbound Public Webhooks, Timing-Safe HMAC-SHA256 Verification & Security Architecture

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Service:** `EnterpriseWorkflowWebhookService`  
**Endpoint:** `POST /api/v1/enterprise-workflows/triggers/webhook/:token`  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** Stage 4 of 14 — Trigger & Event Engine Subsystem  
**Version:** 1.0.0  
**Timestamp:** 2026-11-25T15:15:00+01:00  

---

## 1. Executive Summary

The Inbound Webhook Ingestion engine allows external third-party platforms (e.g. Stripe, GitHub, Shopify, Salesforce, HubSpot, custom ERPs) to trigger FlowReach AI enterprise workflows asynchronously.

To support external SaaS dispatches while maintaining zero-trust enterprise security:
1. **Public Ingestion URI:** The endpoint is unauthenticated by conventional JWT bearer tokens.
2. **High-Entropy Token Lookup:** Triggers are addressed by high-entropy UUID tokens (`whk_<48 hex chars>`) indexed directly in PostgreSQL.
3. **Cryptographic HMAC-SHA256 Verification:** Incoming payloads must be signed using the workflow trigger's unique shared secret (`whsec_<64 hex chars>`).
4. **Timing-Safe Buffer Comparison:** Verification uses `crypto.timingSafeEqual` to prevent side-channel timing attacks.

---

## 2. Inbound Webhook Endpoint Specification

### 2.1. Request Endpoint
```http
POST /api/v1/enterprise-workflows/triggers/webhook/:token HTTP/1.1
Host: api.flowreach.ai
Content-Type: application/json
X-FlowReach-Signature: sha256=d5b94f...6e
```

### 2.2. Supported Signature Headers
The ingestion gateway accepts signatures in any of the following standard headers:
- `X-FlowReach-Signature: sha256=<hex-digest>`
- `X-Hub-Signature-256: sha256=<hex-digest>`
- Raw hex digest in either header.

### 2.3. Signature Verification Algorithm
```typescript
const cleanSignature = signatureHeader.startsWith('sha256=')
  ? signatureHeader.slice(7)
  : signatureHeader;

const expectedSignature = crypto
  .createHmac('sha256', secret)
  .update(rawPayloadBuffer)
  .digest('hex');

const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
const actualBuffer = Buffer.from(cleanSignature, 'utf8');

if (expectedBuffer.length !== actualBuffer.length) {
  return false;
}

return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
```

---

## 3. Webhook Ingestion Response Codes

| Status Code | Reason | Description |
| :--- | :--- | :--- |
| `200 OK` | `dispatched` | Webhook verified, parent workflow active; execution record created. |
| `200 OK` | `debounced` | Webhook verified; coalesced into active sliding-window debounce buffer. |
| `401 Unauthorized` | `Invalid signature` | Signature missing or mismatching HMAC-SHA256 digest of payload. |
| `404 Not Found` | `Token invalid` | Webhook token not found or revoked in database. |
| `400 Bad Request` | `Trigger inactive` | Trigger is disabled (`isActive: false`). |
| `400 Bad Request` | `Workflow not active`| Parent workflow is in `draft`, `paused`, or `archived` status. |

---

## 4. Example Payload & Integration Sample

### Node.js Sender Example
```typescript
import * as crypto from 'crypto';
import axios from 'axios';

const token = 'whk_5f78c93a10be492a83e01bc894b917c093a8d11c0984a921';
const secret = 'whsec_984f82a901bc74e92a8b9417c82a10be394b917c093a8d11c0984a92178491c2';
const payload = {
  event: 'payment.succeeded',
  customer: { email: 'client@enterprise.com', tier: 'enterprise' },
  amount: 75000,
};

const rawBody = JSON.stringify(payload);
const signature = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

await axios.post(`https://api.flowreach.ai/api/v1/enterprise-workflows/triggers/webhook/${token}`, payload, {
  headers: {
    'Content-Type': 'application/json',
    'X-FlowReach-Signature': `sha256=${signature}`,
  },
});
```

---

## 5. Security & Isolation Matrix

- **Tenant Isolation:** The webhook token is linked 1:1 with an `EnterpriseWorkflowTrigger` record that carries mandatory `organisationId`. Executions spawned from the webhook are strictly stamped with that organisation ID.
- **Anti-Replay & Idempotency:** Senders can include an `idempotencyKey` inside the webhook payload, preventing duplicate runs if their webhook delivery service retries unacknowledged requests.
- **Secret Protection:** Webhook secrets are never exposed in graph endpoints or visual builder responses, adhering to the zero-leakage security posture.
