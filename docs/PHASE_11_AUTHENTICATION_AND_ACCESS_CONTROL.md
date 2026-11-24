# FlowReach AI – Phase 11 Authentication and Access Control
## IAM Architecture, RFC 6238 Multi-Factor Authentication, Brute-Force Defense, and RBAC

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-IAM-002  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary

Identity and Access Management (IAM) in FlowReach AI provides multi-layered assurance of user identity, session integrity, and resource authorization across all system touchpoints. Phase 11 enhances the existing JWT authentication foundation with:

1. **Native RFC 6238 TOTP Multi-Factor Authentication (MFA)** with zero external npm dependencies.
2. **Cryptographic Single-Use Backup Recovery Codes** stored as SHA-256 hashes.
3. **Automated Brute-Force Detection & Account Lockout** enforcing a 15-minute freeze upon 5 consecutive failed attempts.
4. **Active Session Forensics & Revocation** enabling per-session and all-device termination.
5. **Comprehensive Role-Based Access Control (RBAC)** governing cross-tenant and intra-tenant capabilities.

---

## 2. Multi-Factor Authentication (RFC 6238 TOTP)

### 2.1 Specification and Technical Architecture
FlowReach AI implements the IETF RFC 6238 standard for Time-Based One-Time Passwords without external package vulnerabilities. The TOTP engine resides in `apps/api/src/modules/security/services/mfa.service.ts` using Node.js native `crypto`.

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Authenticator App
    participant Client as Frontend (React Vite)
    participant Auth as AuthService & MfaService
    participant DB as PostgreSQL Database
    
    Note over User,DB: MFA Setup Phase
    User->>Client: Request MFA Setup
    Client->>Auth: POST /security/mfa/setup
    Auth->>Auth: Generate Base32 Secret & otpauth:// URI
    Auth->>Auth: Generate 8 Random Backup Codes
    Auth->>Auth: Hash Backup Codes via SHA-256
    Auth-->>Client: Return Secret, otpauth URL, and Plaintext Backup Codes
    User->>Client: Enter 6-digit TOTP Code
    Client->>Auth: POST /security/mfa/verify { token }
    Auth->>Auth: Verify TOTP (RFC 6238 HMAC-SHA1)
    Auth->>DB: Save mfaSecret, mfaRecoveryCodes, mfaEnabled=true
    Auth-->>Client: 200 OK (MFA Activated)
    
    Note over User,DB: Subsequent Authentication
    User->>Client: Login { email, password }
    Client->>Auth: POST /auth/login
    Auth->>DB: Check password hash (Bcrypt)
    Auth->>Auth: Check user.mfaEnabled === true
    alt mfaCode Missing
        Auth-->>Client: 401 Unauthorized { mfaRequired: true }
        User->>Client: Enter 6-digit TOTP or Backup Code
        Client->>Auth: POST /auth/login { email, password, mfaCode }
    end
    Auth->>Auth: Validate TOTP token or Hash & Consume Backup Code
    Auth->>DB: Reset failedLoginAttempts to 0
    Auth-->>Client: 200 OK with Access & Refresh Tokens
```

### 2.2 Algorithmic Parameters
- **Underlying Hash Function:** HMAC-SHA1 (per RFC 6238 section 1.2).
- **Time Step Window ($T_0$):** 30 seconds.
- **Code Length:** 6 decimal digits.
- **Clock Skew Tolerance:** $\pm 1$ time step (validates current step $T$, previous step $T-1$, and next step $T+1$), compensating for mobile device clock drift up to 30 seconds.
- **Secret Encoding:** Custom Base32 alphabet `RFC 4648` (`ABCDEFGHIJKLMNOPQRSTUVWXYZ234567`).

### 2.3 Single-Use Recovery Code Vault
To guarantee account recoverability in the event of lost authenticator devices:
- Exactly eight (8) recovery codes are generated during MFA enrollment.
- Each code is a cryptographically strong 8-character hexadecimal string (`crypto.randomBytes(4).toString('hex').toUpperCase()`).
- Codes are presented to the user **once** during generation.
- Before database persistence, every code is hashed with **SHA-256**. The raw codes are never written to disk or logs.
- When an authentication request presents a recovery code:
  1. The code is SHA-256 hashed.
  2. The hash is compared against the stored `mfaRecoveryCodes` JSON array in `User`.
  3. If matched, the matching hash is immediately deleted from the user's array, rendering that code permanently single-use.
  4. A `MFA_RECOVERY_CODE_USED` event is logged to `SecurityEvent`.

---

## 3. Brute-Force Protection and Account Lockout

FlowReach AI implements stateful brute-force protection in `BruteForceProtectionService`:

### 3.1 Lockout Policy Matrix
- **Maximum Consecutive Failures:** 5 attempts.
- **Lockout Duration:** 15 minutes (900 seconds).
- **Tracked Parameters:** `failedLoginAttempts` integer, `lockedUntil` timestamp.
- **Reset Trigger:** Successful completion of primary password verification and MFA code validation.

```mermaid
stateDiagram-v2
    [*] --> Active: Account Registered / Normal State
    Active --> FailedAttempt: Incorrect Password or MFA
    FailedAttempt --> Active: Attempts < 5
    FailedAttempt --> Locked: Attempts == 5
    
    state Locked {
        [*] --> LockPeriodActive
        LockPeriodActive --> LockPeriodExpired: 15 Minutes Elapsed
    }
    
    Locked --> Rejected: Login Attempted within 15 Min
    LockPeriodExpired --> Active: Successful Authentication
    Locked --> Active: Admin Manual Security Unlock
```

### 3.2 Automated SecOps Alerting
When an account hits the 5-attempt threshold:
1. `lockedUntil` is set to `new Date(Date.now() + 15 * 60 * 1000)`.
2. A `SecurityEvent` of type `AUTH_LOCKOUT` with severity `HIGH` is committed.
3. An automated `SecurityAlert` is dispatched with category `BRUTE_FORCE`, alerting security staff on the incident console.
4. Subsequent login requests return HTTP 423 Locked with remaining cooldown seconds.

---

## 4. Active Session Security and Device Management

All authenticated sessions maintain full hardware and geographic metadata in `UserSession`:

### 4.1 Tracked Session Attributes
- `sessionId`: Cryptographically random UUID.
- `userId` / `organizationId`: Identity and tenant binding.
- `tokenHash`: SHA-256 digest of issued refresh token.
- `ipAddress`: Client IPv4/IPv6 address (masked in administrative exports for privacy).
- `userAgent`: Parsed browser name, version, and operating system.
- `deviceType`: Mobile, Tablet, Desktop, or Headless Agent.
- `lastActiveAt`: Timestamp updated on token refresh and high-value operations.
- `expiresAt`: Absolute session lifetime expiration (7 days for web, 30 days for mobile).

### 4.2 Revocation Capabilities
1. **Single Session Revocation (`DELETE /security/sessions/:id`):** An authenticated user can terminate a specific foreign device session.
2. **Bulk Revocation (`DELETE /security/sessions`):** Users can revoke all other active sessions except their current one (useful after password changes or suspected compromised sessions).
3. **Administrative Kill Switch:** Super-administrators can revoke all active sessions for any user or organization instantly.

---

## 5. Role-Based Access Control (RBAC) Matrix

FlowReach AI enforces a multi-tier authorization hierarchy across organizational and platform-wide domains:

| Permission / Action | Super Admin | Org Owner | Org Admin | Sales / CS Agent | Read-Only Member |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **System & Global Governance** | | | | | |
| View Global Security Posture | Yes | No | No | No | No |
| Approve AI Models in Registry | Yes | No | No | No | No |
| Manage Compliance Frameworks | Yes | No | No | No | No |
| Manage Sub-processor Registry | Yes | No | No | No | No |
| Global Policy Publishing | Yes | No | No | No | No |
| **Organization Management** | | | | | |
| Update Organization Settings | Yes | Yes | Yes | No | No |
| Manage Billing & Subscriptions| Yes | Yes | No | No | No |
| Invite / Remove Team Members | Yes | Yes | Yes | No | No |
| Enforce Organization-wide MFA | Yes | Yes | Yes | No | No |
| **Domain Operations** | | | | | |
| Execute AI Discovery & Leads | Yes | Yes | Yes | Yes | View Only |
| Send Multichannel Outreach | Yes | Yes | Yes | Yes | No |
| Create Pipelines & Proposals | Yes | Yes | Yes | Yes | View Only |
| View Analytics Dashboards | Yes | Yes | Yes | Yes | Yes |
| **Security & Privacy** | | | | | |
| View Security Alerts & Incidents| Yes | Yes | Yes | No | No |
| Execute DSR Erasure ("Forget") | Yes | Yes | No | No | No |
| Export DSR Data Package | Yes | Yes | Yes | No | No |
| Terminate User Sessions | Yes | Yes | Yes | Self Only | Self Only |

---

## 6. Guard Pipeline Architecture

Incoming API calls must navigate a cascading chain of NestJS guards before reaching controller route handlers:

```
Request Ingress
      │
      ▼
┌───────────────────────────┐
│   SecurityHeadersInterceptor │  --> Injects HSTS, CSP, X-Frame-Options: DENY
└─────────────┬─────────────┘
              ▼
┌───────────────────────────┐
│      ThrottlerGuard       │  --> Enforces rate limits per IP/Tenant
└─────────────┬─────────────┘
              ▼
┌───────────────────────────┐
│         AuthGuard         │  --> Validates JWT signature, expiration & revokation
└─────────────┬─────────────┘
              ▼
┌───────────────────────────┐
│     MfaRequiredGuard      │  --> Checks user.mfaEnabled enforcement
└─────────────┬─────────────┘
              ▼
┌───────────────────────────┐
│        TenantGuard        │  --> Validates tenant membership & X-Tenant-Id
└─────────────┬─────────────┘
              ▼
┌───────────────────────────┐
│    Roles / Perms Guard    │  --> Evaluates RBAC permissions against target route
└─────────────┬─────────────┘
              ▼
Controller Execution Handler
```

This strict pipeline prevents bypasses: even if an attacker attempts to spoof a tenant header, the `TenantGuard` verifies that the authenticated user possesses an active membership record in that tenant.
