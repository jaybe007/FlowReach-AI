# FlowReach AI – Phase 11 API Security
## HTTP Security Headers, Input Validation, Rate Limiting, and Exception Sanitization

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-API-006  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary

The FlowReach AI REST and WebSocket APIs serve as the central gateway connecting the React Vite web dashboard, Telegram bots, WhatsApp business webhooks, autonomous background worker tasks, and external third-party integrations.

Phase 11 establishes a hardened API security perimeter enforcing:
1. **Mandatory Enterprise Security Headers** via `SecurityHeadersInterceptor`.
2. **Strict Request Input Sanitization and Validation** using NestJS `ValidationPipe`.
3. **Multi-Tier Rate Limiting and DoS Defense** via `@nestjs/throttler` and Redis.
4. **Information Leakage Prevention** via global exception sanitization.
5. **Rigorous Cross-Origin Resource Sharing (CORS)** policies.

---

## 2. Enterprise HTTP Security Headers

Every HTTP response leaving the NestJS application passes through the `SecurityHeadersInterceptor` (`apps/api/src/modules/security/interceptors/security-headers.interceptor.ts`), injecting the following headers:

```mermaid
flowchart LR
    Client[Web Browser / External Client] <-->|Protected HTTP Transaction| Interceptor[SecurityHeadersInterceptor]
    
    subgraph Headers [Injected Security Headers]
        HSTS["Strict-Transport-Security:\nmax-age=31536000; includeSubDomains; preload"]
        Frame["X-Frame-Options: DENY"]
        Sniff["X-Content-Type-Options: nosniff"]
        Ref["Referrer-Policy: strict-origin-when-cross-origin"]
        Perm["Permissions-Policy: camera=(), microphone=(), geolocation=()"]
        CSP["Content-Security-Policy:\ndefault-src 'self'; ..."]
    end
    
    Interceptor --- Headers
```

### 2.1 Security Header Specifications

| Header Name | Injected Value | Security Rationale & Threat Mitigated |
| :--- | :--- | :--- |
| **Strict-Transport-Security (HSTS)** | `max-age=31536000; includeSubDomains; preload` | Forces browsers to communicate exclusively over HTTPS for 1 full year (31,536,000s), including all subdomains. Eliminates SSL-stripping and man-in-the-middle attacks. Qualifies for browser preload lists. |
| **X-Frame-Options** | `DENY` | Completely blocks any external website from embedding the FlowReach AI dashboard within an `<iframe>`, `<frame>`, or `<object>`. Mitigates **Clickjacking** attacks. |
| **X-Content-Type-Options** | `nosniff` | Disables MIME type sniffing in browsers. Prevents malicious user-uploaded content (e.g. SVG or avatars) from being executed as executable JavaScript. |
| **Referrer-Policy** | `strict-origin-when-cross-origin` | Protects sensitive URL path parameters and query strings from being leaked to external third-party origins during outbound navigation. |
| **Permissions-Policy** | `camera=(), microphone=(), geolocation=(), payment=()` | Disables sensitive browser hardware APIs within the platform's origin, reducing potential attack surfaces from compromised client dependencies. |
| **Content-Security-Policy (CSP)** | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; ...` | Restricts resources (scripts, styles, fonts, objects) that the browser is permitted to load, blocking Cross-Site Scripting (XSS) and data injection. |

---

## 3. Strict Input Validation & Type Safety

FlowReach AI eliminates injection attacks (SQL injection, NoSQL injection, parameter pollution) at the HTTP request parsing layer:

### 3.1 Global `ValidationPipe` Configuration
In `apps/api/src/main.ts`, the application enforces:
```typescript
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,               // Automatically strips any property not defined in the DTO
    forbidNonWhitelisted: true,    // Rejects requests containing unexpected or rogue fields
    transform: true,               // Automatically transforms JSON strings into typed primitives
    transformOptions: {
      enableImplicitConversion: false, // Disallows ambiguous type coercion
    },
  }),
);
```

### 3.2 Security Implications
- **Mass Assignment Vulnerability Prevention:** Attackers cannot inject properties such as `isAdmin: true`, `role: "SUPER_ADMIN"`, or `organizationId: "other-org"` into request bodies if those properties are not explicitly declared in the corresponding DTO.
- **Strict Typing:** Integers, booleans, and UUID strings are validated prior to controller invocation.

---

## 4. Multi-Tier Rate Limiting and DoS Defense

FlowReach AI guards against volumetric Denial-of-Service (DoS) and credential-stuffing attacks using a tiered rate-limiting architecture:

```mermaid
flowchart TD
    Request[Incoming HTTP Request] --> GlobalTier{Global IP Limiter\n100 req / 60 sec}
    GlobalTier -->|Exceeded| Block429[HTTP 429: Too Many Requests]
    GlobalTier -->|Within Limits| RouteTier{Auth / Sensitive Route Limiter\n5 req / 60 sec}
    RouteTier -->|Exceeded| Block429
    RouteTier -->|Within Limits| AIOutreachTier{AI / Outreach Limiter\nTiered per Organization Subscription}
    AIOutreachTier -->|Exceeded| Block429
    AIOutreachTier -->|Within Limits| Controller[Invoke Controller Handler]
```

### 4.1 Tier Configurations
1. **Global Public Tier:** 100 requests per 60 seconds per IP address (backed by Redis storage).
2. **Authentication Tier (`/auth/login`, `/auth/register`):** 5 requests per 60 seconds per IP address, preventing high-frequency credential brute-forcing.
3. **MFA Verification Tier (`/security/mfa/verify`):** 3 requests per 60 seconds per user, preventing automated TOTP token guessing.
4. **AI Generation Tier (`/ai/*`):** Rate limits governed by the tenant's subscribed plan (Starter, Professional, Enterprise).

---

## 5. Exception Sanitization and Anti-Information Leakage

Default framework error handlers often leak internal system state, directory paths, database connection strings, and SQL fragments.

### 5.1 Global Exception Filter Protection
FlowReach AI routes all exceptions through a centralized filter:
- In `production` environments:
  - Stack traces are completely stripped from client responses.
  - Internal database errors (Prisma errors) are transformed into generic user-friendly messages:
    ```json
    {
      "statusCode": 500,
      "message": "An internal server error occurred. Please contact security@flowreach.ai with reference SEC-ERR-89234.",
      "timestamp": "2026-11-24T08:35:00.000Z"
    }
    ```
  - Full diagnostic traces are logged internally to secure server logs (`SecurityEvent`) for engineering investigation.

---

## 6. Cross-Origin Resource Sharing (CORS) Policy

CORS policies are strictly locked down to prevent unauthorized cross-origin AJAX queries:

```typescript
app.enableCors({
  origin: (origin, callback) => {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
      'https://app.flowreach.ai',
      'https://dashboard.flowreach.ai',
    ];
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new UnauthorizedException('Origin not allowed by FlowReach CORS policy'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-Id'],
  credentials: true,
  maxAge: 86400, // Preflight cache 24 hours
});
```
