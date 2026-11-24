# FlowReach AI – Phase 12 API Authentication Guide
## Scoped Developer API Keys, Cryptographic Hashing, and Tenant Isolation

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. Authentication Modes Overview

FlowReach AI supports two primary programmatic authentication mechanisms:
1. **Scoped Developer API Keys (`fr_live_...`):** Best suited for backend daemons, server-to-server microservices, and private automation scripts.
2. **OAuth 2.0 Bearer Tokens (`fr_tok_...`):** Best suited for third-party SaaS integrations, multi-tenant partner apps, and user-delegated integrations.

---

## 2. API Key Specification & Format

FlowReach AI API keys are formatted as follows:
```
fr_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```
- **Prefix:** `fr_live_` (identifies key environment and classification).
- **Public Key Prefix:** The first 14 characters (`fr_live_xxxxxx`) are stored in plaintext in the database to allow easy identification in UI and logs.
- **Secret Portion:** Remaining cryptographically secure random bytes generated via `crypto.randomBytes(24)`.
- **Storage:** Only the one-way **SHA-256** hash of the full key string is stored in the database (`keyHash`).

---

## 3. Passing Authentication Headers

All API calls must present the key in the standard `Authorization` HTTP header:

```http
GET /api/v1/leads HTTP/1.1
Host: api.flowreach.ai
Authorization: Bearer fr_live_9f8e7d6c5b4a3a2b1c0d9e8f1234567890abcdef
Content-Type: application/json
```

Requests lacking an `Authorization` header or presenting an invalid format return HTTP 401 Unauthorized:
```json
{
  "statusCode": 401,
  "message": "Invalid API key format.",
  "error": "Unauthorized"
}
```

---

## 4. Fine-Grained Scopes

API keys adhere to the principle of least privilege. Available scopes include:

| Scope | Resource Description |
| :--- | :--- |
| `leads:read` | Read leads, contact entries, and lead scores. |
| `leads:write` | Create, update, or archive leads. |
| `contacts:read` | Retrieve individual lead contact persons and email addresses. |
| `contacts:write` | Add or modify contacts. |
| `opportunities:read` | Read sales pipeline opportunities, values, and probabilities. |
| `opportunities:write`| Create or advance opportunity deal stages. |
| `campaigns:read` | Inspect sales outreach campaigns. |
| `campaigns:write` | Launch or pause multichannel campaigns. |
| `messages:send` | Trigger transactional or outreach messages via Telegram/WhatsApp/Email. |
| `customers:read` | Access customer profiles, MRR figures, and health metrics. |
| `customers:write` | Update customer accounts. |
| `tickets:read` | View customer support tickets and resolution notes. |
| `tickets:write` | Create or update customer support tickets. |
| `webhooks:manage` | Register, update, rotate, or delete outbound webhook endpoints. |
| `integrations:manage` | Configure third-party connectors and field mappings. |

---

## 5. Security Best Practices

1. **Never Commit Keys to Git:** Store keys in environment variables or cloud secret managers (AWS Secrets Manager, HashiCorp Vault).
2. **Restrict Scopes:** Create separate keys for separate integrations with minimal required scopes (e.g. read-only for analytics ingestion).
3. **Rotate Periodically:** Define expiration dates when generating keys and rotate keys every 90 days.
4. **Immediate Revocation:** If a key is inadvertently exposed or leaked, revoke it immediately via the Developer Portal (`/developers`) to invalidate access in real time.
