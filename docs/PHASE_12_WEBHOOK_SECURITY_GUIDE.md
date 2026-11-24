# FlowReach AI – Phase 12 Webhook Security Guide
## HMAC-SHA256 Payload Signatures, Anti-Replay Windows, and SSRF Protection

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. Webhook Security Architecture

External consumers must verify every inbound webhook to ensure:
1. **Authenticity:** The request originated genuinely from FlowReach AI.
2. **Integrity:** The payload was not intercepted or altered in transit.
3. **Anti-Replay:** The request is not an old captured transmission replayed by an attacker.

FlowReach AI achieves this by transmitting:
- `X-FlowReach-Signature`: Hex-encoded HMAC-SHA256 digest of `{timestamp}.{payload}`.
- `X-FlowReach-Timestamp`: Unix timestamp (seconds) when the dispatch was initiated.
- `X-FlowReach-Event`: The event topic string (e.g. `lead.created`).
- `X-FlowReach-Delivery-Id`: Unique UUID for the delivery attempt.

---

## 2. Verifying Webhook Signatures

### Verification Algorithm
1. Extract the `X-FlowReach-Signature` and `X-FlowReach-Timestamp` headers.
2. Check timestamp freshness: Reject if `|currentTime - timestamp| > 300 seconds` (5 minutes).
3. Prepare the signed string: Concatenate `${timestamp}.${rawBody}`.
4. Compute HMAC-SHA256 using your endpoint's secret key (`whsec_...`).
5. Perform a constant-time comparison (e.g. `crypto.timingSafeEqual`) between the computed signature and the received header.

### 2.1 Node.js / TypeScript Example
```typescript
import * as crypto from 'crypto';
import { Request, Response } from 'express';

export function verifyFlowReachWebhook(req: Request, res: Response, signingSecret: string) {
  const signature = req.headers['x-flowreach-signature'] as string;
  const timestamp = parseInt(req.headers['x-flowreach-timestamp'] as string, 10);
  const rawBody = req.body; // Ensure this is the raw unparsed UTF-8 string/Buffer

  if (!signature || !timestamp) {
    return res.status(401).send('Missing webhook signature headers.');
  }

  // 1. Anti-replay verification: reject older than 5 minutes
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > 300) {
    return res.status(401).send('Webhook timestamp outside allowed tolerance window.');
  }

  // 2. Compute expected HMAC
  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedSignature = crypto
    .createHmac('sha256', signingSecret)
    .update(signedPayload)
    .digest('hex');

  // 3. Constant-time comparison
  const sigBuffer = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expectedSignature, 'hex');

  if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
    return res.status(401).send('Invalid webhook HMAC signature.');
  }

  // Signature valid - proceed with business logic
  return res.status(200).send('Webhook received and verified.');
}
```

### 2.2 Python Example
```python
import hmac
import hashlib
import time

def verify_webhook(raw_payload: str, signature: str, timestamp_str: str, secret: str) -> bool:
    try:
        timestamp = int(timestamp_str)
    except ValueError:
        return False

    # Check 5-minute replay tolerance
    if abs(time.time() - timestamp) > 300:
        return False

    signed_data = f"{timestamp}.{raw_payload}".encode('utf-8')
    computed_signature = hmac.new(
        secret.encode('utf-8'),
        signed_data,
        hashlib.sha256
    ).hexdigest()

    return hmac.compare_digest(computed_signature, signature)
```

---

## 3. Server-Side Request Forgery (SSRF) Protection

When users or admins register outbound webhook destinations, FlowReach AI enforces strict destination rules:

1. **Protocol Restriction:** Only `https://` (and `http://` in local development) is permitted. Schemes such as `file://`, `gopher://`, or `ftp://` are rejected.
2. **Synchronous DNS Pre-Check:** The destination hostname is resolved to all IP addresses before registration and before every dispatch attempt.
3. **Blacklisted IP Ranges:**
   - `127.0.0.0/8` (Loopback)
   - `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` (Private RFC 1918)
   - `169.254.169.254` and `169.254.0.0/16` (AWS & Cloud Instance Metadata)
   - `::1` (IPv6 Loopback)
   - `fc00::/7` (IPv6 Unique Local)
   - `fe80::/10` (IPv6 Link-Local)
