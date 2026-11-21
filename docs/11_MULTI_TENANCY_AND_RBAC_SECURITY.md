# FlowReachAI - Multi-Tenancy, RBAC & Enterprise Security Architecture

**Document Reference:** CC-SEC-011  
**Project Owner:** Cloud Current International Limited  
**Compliance Standards:** NDPA (Nigeria 2023), UK/EU GDPR, CAN-SPAM, CASL, ISO 27001 Controls  
**Status:** Approved for Architectural Baseline  

---

## 1. Multi-Tenant Architecture & Data Isolation

FlowReachAI implements a **Pooled Multi-Tenant Architecture with Logical Data Isolation and Row-Level Security (RLS)**. This provides cost efficiency at scale while enforcing zero-cross-tenant data leakage.

```mermaid
flowchart TD
    subgraph ClientRequests["Tenant API Traffic"]
        T1_Req["Tenant A Request<br/>(Acme Ltd)"]
        T2_Req["Tenant B Request<br/>(Apex Global)"]
    end

    subgraph SecurityBoundary["Application Security Gateway"]
        AuthGuard[JWT Auth Guard]
        TenantResolver[Tenant Resolver Middleware]
        TenantGuard[Tenant Context Guard]
    end

    subgraph DatabaseTier["PostgreSQL 16 Multi-Tenant Cluster"]
        PG_Pool[PgBouncer Connection Pool]
        RLS_Engine[PostgreSQL Row-Level Security Engine]
        
        subgraph Tables["Shared Schema Tables (Partitioned)"]
            T_Leads[(leads: org_id)]
            T_Bots[(telegram_bots: org_id)]
            T_Workflows[(workflows: org_id)]
        end
    end

    T1_Req --> AuthGuard --> TenantResolver --> TenantGuard
    T2_Req --> AuthGuard --> TenantResolver --> TenantGuard
    
    TenantGuard -->|Set app.current_tenant_id = Org_A| PG_Pool
    TenantGuard -->|Set app.current_tenant_id = Org_B| PG_Pool
    
    PG_Pool --> RLS_Engine
    RLS_Engine --> Tables
```

### 1.1 Tenant Isolation Guarantees
1. **Application-Level Scoping:** Every TypeORM / SQL query executed by the NestJS backend automatically injects `WHERE organisation_id = :currentTenantId` via global query interceptors.
2. **Database-Level RLS Enforcement:** Even if a developer writes a raw SQL query and forgets the `WHERE` clause, PostgreSQL's native Row-Level Security policies reject access unless `app.current_tenant_id` matches the record's `organisation_id`.
3. **Storage Isolation:** S3 objects (lead exports, invoice PDFs, media) are stored in tenant-isolated paths: `s3://flowreach-production-data/{organisationId}/{resourceType}/{fileId}`.

---

## 2. Role-Based Access Control (RBAC) Architecture

FlowReachAI enforces a granular, hierarchical RBAC model with predefined enterprise roles and support for custom tenant-defined roles.

### 2.1 Predefined Role Hierarchy

```mermaid
graph TD
    SuperAdmin["Cloud Current Super Administrator<br/>(Cross-Platform Control)"]
    Owner["Tenant Owner<br/>(Billing, Deletion, Full Control)"]
    Admin["Tenant Administrator<br/>(Users, Bots, Workflows, Integrations)"]
    Manager["Sales Manager<br/>(Lead Assignment, Pipelines, Reports)"]
    Agent["Sales Agent / Rep<br/>(Assigned Leads, Live Chat, Follow-ups)"]
    Viewer["Read-Only Viewer<br/>(Auditors, Stakeholders)"]

    SuperAdmin -. Platform Wide .-> Owner
    Owner --> Admin
    Admin --> Manager
    Manager --> Agent
    Agent --> Viewer
```

### 2.2 Permissions Matrix

| Permission Code | Category | SuperAdmin | Owner | Admin | Manager | Agent | Viewer |
|---|---|:---:|:---:|:---:|:---:|:---:|:---:|
| `platform:manage` | Global System | **Yes** | No | No | No | No | No |
| `org:delete` | Organisation | **Yes** | **Yes** | No | No | No | No |
| `billing:manage` | Subscriptions | **Yes** | **Yes** | **Yes** | No | No | No |
| `users:manage` | Team RBAC | **Yes** | **Yes** | **Yes** | No | No | No |
| `bots:manage` | Telegram Bots | **Yes** | **Yes** | **Yes** | No | No | No |
| `integrations:manage`| Airtable/Sheets | **Yes** | **Yes** | **Yes** | No | No | No |
| `workflows:manage` | Automations | **Yes** | **Yes** | **Yes** | **Yes** | No | No |
| `leads:export` | CRM Leads | **Yes** | **Yes** | **Yes** | **Yes** | No | No |
| `leads:assign` | CRM Routing | **Yes** | **Yes** | **Yes** | **Yes** | No | No |
| `leads:write` | CRM Updates | **Yes** | **Yes** | **Yes** | **Yes** | **Yes** | No |
| `leads:read` | CRM Viewing | **Yes** | **Yes** | **Yes** | **Yes** | **Yes** | **Yes**|
| `conversations:reply`| Live Chat Takeover| **Yes**| **Yes** | **Yes** | **Yes** | **Yes** | No |

---

## 3. Cryptographic Security & Key Management

### 3.1 Encryption at Rest (AWS KMS Envelope Encryption)
Sensitive credentials (such as Telegram BotFather tokens, Airtable PATs, and OpenAI API keys) are **never stored in plaintext**.
- **Master Key:** Customer Master Key (CMK) managed in AWS KMS with automatic annual rotation.
- **Envelope Encryption Pattern:**
  1. Application requests a Data Encryption Key (DEK) from AWS KMS.
  2. Data is encrypted locally using `AES-256-GCM` with a unique 12-byte initialization vector (IV) and authentication tag.
  3. The plaintext DEK is securely destroyed from memory; the encrypted DEK and ciphertext are stored in PostgreSQL.

### 3.2 Authentication & Session Hardening
- **Password Hashing:** Passwords hashed using **Argon2id** ($m=65536, t=3, p=4$), the OWASP-recommended standard resistant to GPU brute-forcing.
- **Short-Lived Access Tokens:** Stateless JWTs signed with RS256 (2048-bit RSA) expiring in **15 minutes**.
- **Secure Refresh Token Rotation:** HTTP-Only, `SameSite=Strict`, `Secure` cookies stored in Redis. Tokens rotate on every refresh; reuse detection revokes all active family sessions immediately.
- **Two-Factor Authentication (2FA):** Optional TOTP (Google Authenticator, Authy) utilizing RFC 6238 time-based tokens.

---

## 4. International Privacy & Regulatory Compliance

FlowReachAI is engineered from the ground up to operate across diverse international regulatory jurisdictions:

### 4.1 Nigeria Data Protection Act (NDPA 2023)
- **Lawful Basis:** B2B commercial discovery operates under Section 25 (Legitimate Business Interests).
- **Data Subject Rights:** Full compliance with Section 34 (Right to Object, Rectification, and Erasure).
- **NDPC Data Controller Compliance:** Cloud Current International maintains documented audit trails of data provenance.

### 4.2 UK & European Union (UK GDPR / EU GDPR)
- **Data Minimization:** No personal consumer data is scraped or retained; only publicly available business contact points are processed.
- **Automated DSAR (Data Subject Access Request) Pipeline:** Customers can request an automated JSON/PDF package of all records containing their phone or email via `POST /api/v1/security/dsar-export`.
- **Right to be Forgotten:** One-click automated cascade purge completely purges lead records, conversation logs, and activity records within 48 hours.

### 4.3 Anti-Spam & Consent (CAN-SPAM, CASL, Australia Spam Act)
- **Instant Opt-Out:** Any customer texting `/stop`, `unsubscribe`, `halt`, or `opt out` on Telegram is instantly added to the suppression list. The AI bot replies with a confirmation and ceases all further automated communication.
- **Suppression Verification Guard:** All outbound marketing queues verify the recipient identifier against `leads.is_suppressed` and the global suppression table before sending.

---

## 5. Security Threat Modeling & Defense Matrix

| Threat Vector | Mitigation Mechanism in FlowReachAI |
|---|---|
| **SQL Injection** | Parameterized queries via ORM, strict input type validation via NestJS `ValidationPipe`, no raw string interpolation. |
| **Cross-Site Scripting (XSS)** | React automatic string escaping, strict Content Security Policy (CSP) headers, sanitized rich text via DOMPurify. |
| **Brute Force & DDoS** | AWS WAF rate limiting at edge; Redis sliding-window rate limiting on login endpoints (max 5 attempts per 15 mins). |
| **Cross-Site Request Forgery (CSRF)** | `SameSite=Strict` cookies, custom anti-CSRF token verification for mutating browser requests. |
| **Prompt Injection Attacks** | Strict system prompt delimiters (`###`), user input sanitization, and structured tool calling rather than free-form LLM code execution. |
| **Credential Stuffing** | Leaked password dictionary checks via HaveIBeenPwned API on registration/password reset. |
