# FlowReach AI – Phase 11 Security Architecture
## Defense-in-Depth, Zero-Trust Architecture, and Threat Modeling

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-ARCH-001  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Architecture Overview

FlowReach AI employs an enterprise **Defense-in-Depth and Zero-Trust Security Architecture** engineered to protect multi-tenant commercial operations across global jurisdictions. In accordance with zero-trust principles ("Never Trust, Always Verify"), every incoming request, inter-service transmission, AI agent invocation, and database transaction undergoes rigorous cryptographic verification, authorization enforcement, and contextual tenant isolation.

The platform architecture bridges the modular monolith NestJS backend, asynchronous worker cluster (BullMQ/Redis), React Vite frontend, and cloud-hosted data stores (PostgreSQL with Prisma ORM).

```mermaid
flowchart TD
    User([External Client / Web Browser / API]) -->|TLS 1.3 / HTTPS| CloudFront[AWS CloudFront / WAF / Shield]
    CloudFront -->|Strict Origin Header| ALB[Application Load Balancer]
    ALB -->|Private VPC Subnet| NestAPI[NestJS API Gateway & Services]
    
    subgraph Boundary [Security Interception & Enforcement Perimeter]
        NestAPI --> SecHeaders[SecurityHeadersInterceptor\nHSTS Preload, CSP, DENY]
        SecHeaders --> RateLimit[ThrottlerGuard & BruteForceProtection]
        RateLimit --> AuthN[AuthGuard & MFA Verification\nRFC 6238 TOTP]
        AuthN --> Tenant[TenantGuard\nX-Tenant-Id & Context Validation]
        Tenant --> RBAC[RolesGuard & PermissionMatrix]
    end
    
    RBAC --> Logic[Domain Modules & Autonomous Agents]
    
    subgraph DataPlane [Cryptographic & Data Isolation Plane]
        Logic -->|AES-256-GCM / Row Tenant Scoping| Postgres[(PostgreSQL 15+ Data Store)]
        Logic -->|Tenant Prefixed Keys| RedisCache[(Redis In-Memory Store)]
        Logic -->|Payload Validation| BullQueue[(BullMQ Work Queue)]
    end
    
    subgraph ThreatSecOps [SecOps & Governance Plane]
        Logic -->|Audit Logging| SecEvent[SecurityEvent Service]
        BullQueue -->|Threat Analysis| ThreatProc[SecurityThreatMonitorProcessor]
        ThreatProc -->|Alert Generation| SecAlert[SecurityAlert & Incident Console]
        Logic -->|Approval Scoping| AiGov[AI Model Registry & Tool Guard]
    end
```

---

## 2. Zero-Trust Core Tenets

FlowReach AI enforces seven fundamental zero-trust architectural tenets:

1. **Explicit Identity Verification:** Every interaction requires fresh authentication. Expired JWTs, unverified MFA states, or revoked sessions trigger immediate termination.
2. **Context-Driven Least Privilege Access:** Access to organization resources requires explicit tenant-level membership. Global system administration privileges are strictly isolated from tenant spaces.
3. **Continuous Anomaly and Threat Assumption:** The platform operates under the assumption of breach. All high-risk mutations, authentication failures, and data exports trigger immutable security ledger entries.
4. **Strict Isolation of Data Planes:** Tenants share logical compute but possess non-intersecting data boundaries. Database queries mandate tenant filtering at the query construction layer.
5. **Deterministic AI Agent Guardrails:** Autonomous agents possess restricted tool definitions. AI models cannot execute privileged actions (e.g., balance refunds, large broadcasts) without explicit human confirmation.
6. **Immutable Audit Provenance:** All security events are written to append-only tables (`security_events`) with cryptographically verifiable timestamps and contextual metadata.
7. **Complete In-Transit and At-Rest Cryptography:** All network communications terminate over TLS 1.3. Persistent volumes utilize AWS KMS managed AES-256 keys.

---

## 3. Network Zoning & Trust Boundaries

The platform operates across four defined security zones within an Amazon Web Services (AWS) Virtual Private Cloud (VPC):

| Zone | Subnet Tier | Accessibility | Components | Security Controls |
| :--- | :--- | :--- | :--- | :--- |
| **Zone 0: Public Edge** | External Internet | Public IPv4/IPv6 | AWS CloudFront, AWS WAF, AWS Shield | DDoS rate limiting, Geo-blocking, Bot Control, TLS termination (TLS 1.2/1.3). |
| **Zone 1: DMZ Ingress** | Public Subnets (VPC) | Edge-facing | Application Load Balancer (ALB) | Ingress on 443 only. Strict TLS ciphers. Certificate auto-renewal via ACM. |
| **Zone 2: Application Tier** | Private App Subnets | Internal VPC only | NestJS API Nodes, BullMQ Workers | No direct public IP. NAT Gateway for outbound API traffic (OpenAI, Resend, Meta). Ingress restricted to ALB security group. |
| **Zone 3: Persistent Data Tier**| Isolated Data Subnets | Air-gapped from Web | Amazon RDS PostgreSQL, Amazon ElastiCache Redis | No internet gateway routing. Ingress strictly limited to Application Tier security group on ports 5432 and 6379. Storage encrypted via KMS. |

---

## 4. Four-Tier Data Classification Standard

All enterprise data managed within FlowReach AI is formally categorized into four sensitivity tiers:

```mermaid
graph TD
    Restricted[Tier 1: Restricted\nPasswords, MFA Secrets, API Keys, Recovery Codes, Payment Secrets] --> Confidential[Tier 2: Confidential\nCustomer PII, CRM Contacts, Lead Data, Financial Deals, Internal Invoices]
    Confidential --> Internal[Tier 3: Internal\nSystem Metrics, Aggregated Analytics, Audit Logs, Workflow Graph Definitions]
    Internal --> Public[Tier 4: Public\nPlatform Marketing Pages, Public Documentation, System Status]
```

### Classification Specifications

1. **Tier 1: Restricted Data**
   - **Examples:** User password hashes, TOTP Base32 secrets, MFA recovery code hashes, third-party API bearer tokens, webhook signing secrets.
   - **Storage Rules:** Must never be stored in plaintext. Password hashes utilize Bcrypt (cost factor 10+) or Argon2id. Recovery codes utilize SHA-256 hashing. TOTP secrets are encrypted at rest.
   - **Transmission Rules:** Never exposed in API responses, logs, query parameters, or client telemetry. Masked in administrative views.

2. **Tier 2: Confidential Data**
   - **Examples:** Customer names, business email addresses, telephone numbers, pipeline deals, chat transcripts, customer support notes.
   - **Storage Rules:** Scoped by `organizationId`. Subject to statutory Data Subject Requests (DSR) under NDPA and GDPR.
   - **Transmission Rules:** Scoped to authorized tenant sessions. Exportable only via authenticated, rate-limited administrative endpoints.

3. **Tier 3: Internal Operational Data**
   - **Examples:** Performance traces, security event logs, BullMQ queue telemetry, tenant usage counters, AI tool telemetry.
   - **Storage Rules:** Stored in partitioned operational tables. Retained for 365 days for forensic auditing.
   - **Transmission Rules:** Accessible only by platform administrators and security engineers.

4. **Tier 4: Public Data**
   - **Examples:** Public API documentation, company terms of service, platform status metrics.
   - **Storage & Transmission:** Publicly cacheable via CloudFront CDN.

---

## 5. STRIDE Threat Model & Mitigations

FlowReach AI is evaluated against the Microsoft STRIDE threat classification model:

| Threat Category | Potential Attack Vector | FlowReach AI Technical Mitigation | Verification Layer |
| :--- | :--- | :--- | :--- |
| **Spoofing** | Credential stuffing, session hijacking, JWT forgery | RFC 6238 TOTP MFA, SHA-256 JWT signing secret verification, hardware device fingerprints, user-agent/IP tracking, 5-attempt brute-force lockout. | `AuthGuard`, `MfaService`, `BruteForceProtectionService` |
| **Tampering** | API payload mutation, prompt injection in AI agents, database tampering | Class-validator DTO validation pipes, AI prompt injection heuristics (`AiGovernanceService`), strict Prisma parameterized SQL queries. | `ValidationPipe`, `AiGovernanceService`, Prisma ORM |
| **Repudiation** | Denying unauthorized administrative action or data deletion | Immutable `SecurityEvent` log recording actor ID, IP address, timestamp, event type, and target payload metadata. | `SecurityEventService` |
| **Information Disclosure** | Cross-tenant data leakage, verbose server error stack traces | `TenantGuard` mandatory scoping, Global `HttpExceptionFilter` sanitizing internal stack traces, HSTS preload, strict CORS policies. | `TenantGuard`, `HttpExceptionFilter`, `SecurityHeadersInterceptor` |
| **Denial of Service** | Volumetric API flooding, queue saturation, resource starvation | NestJS `@nestjs/throttler` rate limiting, BullMQ concurrency ceilings, Redis-based token bucket tracking, AWS Shield DDoS filtering. | `ThrottlerGuard`, Worker Concurrency limits |
| **Elevation of Privilege** | Tenant user attempting organization owner or super-admin functions | Hierarchical RBAC verification, claim checking (`role`, `permissions`), non-spoofable tenant context validation. | `RolesGuard`, `PermissionsGuard` |

---

## 6. Cryptographic Baseline & Standards

FlowReach AI strictly adheres to modern, vetted cryptographic primitives. Custom or home-grown cryptography is prohibited:

- **Symmetric Encryption at Rest:** AES-256-GCM managed via AWS KMS.
- **Asymmetric Key Exchange & TLS:** TLS 1.3 mandatory on edge and ingress ALB. Forward secrecy using ECDHE with Curve25519 or P-256. Weak ciphers (RC4, 3DES, CBC) explicitly disabled.
- **Password Storage:** Salted Bcrypt with an adaptive work factor (default: 10 rounds).
- **MFA Time-Based One-Time Passwords (TOTP):** RFC 6238 standard using HMAC-SHA1, 30-second time intervals, 6-digit digits, and 1-step window skew tolerance (±30s).
- **Recovery Code Protection:** Cryptographically random 8-character hex tokens generated via `crypto.randomBytes(4)`, stored in database as irreversible SHA-256 digests (`crypto.createHash('sha256')`).
- **Webhook Integrity Verification:** HMAC-SHA512 and HMAC-SHA256 signature verification over incoming webhooks (Stripe, Paystack, Meta, Resend).

---

## 7. Compliance Architecture Alignment

The technical safeguards detailed in this architecture provide foundational controls mapped against:
- **ISO/IEC 27001:2022:** Information security controls (A.5 Organizational, A.8 Technological controls).
- **SOC 2 Type II:** Trust Services Criteria (Security, Availability, Confidentiality, Processing Integrity, Privacy).
- **NDPA (Nigeria Data Protection Act 2023):** Data controller obligations, lawful processing, cross-border safeguards, and data subject rights.
- **GDPR (Regulation EU 2016/679):** Privacy by design and default (Art. 25), security of processing (Art. 32), and data subject access requests (Art. 15–20).

*(Note: FlowReach AI maintains technical implementation mappings to these international standards as operational safeguards; formal third-party audit attestations are scheduled during corporate compliance evaluation cycles).*
