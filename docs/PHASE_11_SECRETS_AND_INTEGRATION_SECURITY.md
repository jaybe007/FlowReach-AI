# FlowReach AI – Phase 11 Secrets and Integration Security
## Secrets Management, Webhook Cryptographic Verification, and Third-Party Credential Protection

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-SECRETS-007  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary

FlowReach AI relies on mission-critical integrations with global third-party providers:
- **AI Providers:** OpenAI API.
- **Messaging & Communication:** Resend (Email Deliverability), Meta WhatsApp Cloud API, Telegram Bot API.
- **Payment & Invoicing:** Stripe, Paystack.
- **Infrastructure:** AWS (RDS, ElastiCache, S3, SES, KMS).

Securing the credentials, API keys, webhook signing secrets, and tokens that govern these external relationships is paramount. Phase 11 details the **Secrets & Integration Security Standard**, ensuring zero secret exposure, cryptographic webhook verification with replay protection, and automated credential rotation.

---

## 2. Secrets Management Architecture

FlowReach AI strictly prohibits the storage of API keys, database credentials, encryption secrets, or private keys in source control, container images, or application codebases.

```mermaid
flowchart TD
    AWSSecrets[AWS Secrets Manager / SSM Parameter Store\nEncrypted via AWS KMS AES-256] -->|IAM Role / Instance Profile| ECS[AWS ECS Fargate Task / NestJS API]
    ECS --> Memory[In-Memory Environment Variables\nProcess Runtime Only]
    
    subgraph Forbidden [Prohibited Practices]
        Git[Git Repositories]
        Hardcode[Hardcoded String Literals]
        EnvFiles[.env committed to version control]
    end
    
    Forbidden -.->|Blocked by Git Pre-commit Hooks & CI Scanners| Blocked[(Access Denied)]
```

### 2.1 Storage & Injection Standards
1. **Production & Staging:** Injected at container runtime via AWS ECS Task Definitions referencing **AWS Secrets Manager** ARNs. Tasks assume IAM roles with least-privilege KMS decryption policies.
2. **Local Development:** Maintained in local uncommitted `.env` files matching `.env.example`.
3. **Repository Pre-Commit Scanners:** Automated git hooks (e.g., `git-secrets`, Gitleaks) scan staged diffs for high-entropy strings, AWS access keys (`AKIA...`), and private key headers.

---

## 3. Webhook Cryptographic Verification Architecture

Incoming webhooks represent unauthenticated public endpoints vulnerable to spoofed payloads, financial tampering, and replay attacks. FlowReach AI verifies every incoming webhook using cryptographic signatures:

```mermaid
sequenceDiagram
    autonumber
    participant Provider as Webhook Source (Stripe / Paystack / Meta)
    participant Edge as FlowReach Ingress ALB
    participant WebhookCtrl as Webhook Controller
    participant Crypto as Cryptographic Verifier
    participant Cache as Redis (Replay Cache)
    participant Queue as BullMQ Worker
    
    Provider->>Edge: POST /webhooks/:provider (Raw Payload + Header Signature)
    Edge->>WebhookCtrl: Deliver HTTP Request
    WebhookCtrl->>Crypto: Compute HMAC(rawBody, signingSecret)
    Crypto-->>WebhookCtrl: Resulting Digest
    WebhookCtrl->>WebhookCtrl: Constant-Time Comparison (timingSafeEqual)
    alt Signature Invalid
        WebhookCtrl-->>Provider: HTTP 400 Bad Request (Signature Mismatch)
    end
    
    WebhookCtrl->>Cache: Check event_id in Redis (TTL: 86400s)
    alt Event ID Already Processed
        WebhookCtrl-->>Provider: HTTP 200 OK (Duplicate Ignored - Anti-Replay)
    end
    
    WebhookCtrl->>Cache: SET event_id EX 86400
    WebhookCtrl->>Queue: Push Verified Event to Work Queue
    WebhookCtrl-->>Provider: HTTP 200 OK (Accepted)
```

### 3.1 Provider-Specific Cryptographic Specifications

| Provider | Signature Header | Cryptographic Algorithm | Verification Strategy |
| :--- | :--- | :--- | :--- |
| **Paystack** | `x-paystack-signature` | HMAC-SHA512 | `crypto.createHmac('sha512', secret).update(rawBody).digest('hex')` |
| **Stripe** | `stripe-signature` | HMAC-SHA256 | Validates timestamp $t$ and HMAC signature $v1$ against raw body. Tolerance: 300s. |
| **Meta WhatsApp** | `x-hub-signature-256` | HMAC-SHA256 | `crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex')` prefixed with `sha256=` |
| **Resend** | `svix-signature` | HMAC-SHA256 | Svix standard using `svix-id`, `svix-timestamp`, and `svix-signature` over payload. |

### 3.2 Timing Attack Defense
All signature comparisons employ Node.js `crypto.timingSafeEqual()` rather than standard string equality (`===`). This eliminates side-channel timing attacks where an attacker deduces the signature byte-by-byte by observing microseconds in comparison latency.

### 3.3 Replay Attack Mitigation
Every webhook verification checks:
1. **Timestamp Freshness:** Webhooks with timestamps older than 300 seconds (5 minutes) are rejected immediately.
2. **Event Idempotency:** The provider's unique event ID (e.g. `evt_...`) is cached in Redis with a 24-hour Time-to-Live (TTL). Duplicate event IDs received within 24 hours are acknowledged with HTTP 200 to satisfy the provider but discarded without reprocessing.

---

## 4. Tenant Third-Party Token Security

When tenants connect custom integrations (e.g. Telegram Bot tokens, custom WhatsApp business numbers, SMTP credentials):

1. **Storage Encryption:** Tenant integration secrets are encrypted before persistence in PostgreSQL using AES-256-GCM with tenant-unique derivation keys.
2. **Decryption Scope:** Decryption occurs strictly in memory at the moment of outbound API call dispatch and is immediately garbage-collected.
3. **Masked Presentation:** In web dashboard views, credentials are automatically masked (e.g., `sk_live_••••••••••••••••3aF9`). Raw tokens are never returned to the frontend after initial submission.

---

## 5. Credential Rotation Protocols

| Credential Type | Rotation Frequency | Rotation Procedure | Impact on Availability |
| :--- | :--- | :--- | :--- |
| **Database Master Passwords** | 90 Days | AWS Secrets Manager automated multi-user rotation. | Zero downtime. Dual-user handover. |
| **JWT Signing Secrets** | 180 Days | Dual-key verification (accepts active + previous key for 7 days during rollover). | Zero downtime. Seamless session continuation. |
| **TLS Certificates** | 365 Days | Automated issuance and renewal via AWS Certificate Manager (ACM). | Zero downtime. Automated edge rollover. |
| **Third-Party API Keys** | As Needed / Annual | Regenerate in vendor portal, update AWS Secrets Manager, rolling ECS task restart. | Zero downtime. |
