# FLOWREACH AI — PHASE 14: ENTERPRISE MOBILE SECURITY & COMPLIANCE GUIDE
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Compliance Standard:** OWASP Mobile Top 10, SOC 2 Type II, ISO/IEC 27001, GDPR & NDPR  

---

## 1. Mobile Threat Model & OWASP Mobile Top 10

Enterprise mobile applications operate in hostile device environments where physical theft, rogue Wi-Fi, jailbroken OS layers, and malicious side-loaded apps pose significant security risks.

| OWASP Mobile Risk | FlowReach AI Mitigation Architecture |
|---|---|
| **M1: Improper Platform Usage** | Strict adherence to iOS Keychain & Android Keystore; biometric key access flags. |
| **M2: Insecure Data Storage** | Zero plain-text `localStorage` or `AsyncStorage`; all tokens hardware-encrypted. |
| **M3: Insecure Communication** | Mandatory HTTPS TLS 1.3 with HSTS; rejection of cleartext HTTP traffic. |
| **M4: Insecure Authentication** | Multi-factor authentication (MFA); SHA-256 session token hashing; short JWT TTL. |
| **M5: Insufficient Cryptography** | Industry-standard AES-256 GCM and RSA 4096-bit asymmetric cryptography. |
| **M6: Insecure Authorization** | Tenant-scoped RBAC evaluated on every backend endpoint via `JwtAuthGuard`. |
| **M7: Client Code Quality** | Strict TypeScript compilation with zero `any` types in security-critical paths. |
| **M8: Code Tampering** | EAS production release signing; code obfuscation enabled in release builds. |
| **M9: Reverse Engineering** | API secrets stripped from client bundles; zero hardcoded credentials. |
| **M10: Extraneous Functionality** | Development debugging flags and test logs stripped in production bundles. |

---

## 2. Hardware Secure Storage (SecureStore)

All credentials, access tokens, and sensitive cryptographic aliases are isolated within the device's hardware security boundary:

- **Apple Secure Enclave**: On iOS devices, secrets are stored in the Keychain with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`. Secrets cannot be migrated to other devices via iCloud backups or iTunes sync.
- **Android Keystore System**: On Android devices, Master Keys are generated inside the Trusted Execution Environment (TEE) or StrongBox Keymaster.

---

## 3. Remote Wipe & Lost Device Protocol

When an employee loses a corporate phone or leaves the company:

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Security Admin / User
    participant Web as Web Dashboard (/security)
    participant API as MobileDeviceService
    participant DB as PostgreSQL (Models 161, 162, 170)
    participant Phone as Lost Mobile Device

    Admin->>Web: Click "Revoke & Wipe Mobile Device"
    Web->>API: DELETE /api/v1/mobile/devices/:deviceId
    API->>DB: Set MobileDevice.isActive = false
    API->>DB: Set MobileDeviceSession.isRevoked = true
    API->>DB: Set MobilePushToken.isValid = false
    API->>DB: Log action to MobileDeviceAuditLog
    API-->>Web: Confirm 200 OK
    
    Note over Phone: Device attempts next background poll or user action
    Phone->>API: GET /api/v1/mobile/dashboard/summary (Bearer Token)
    API-->>Phone: 401 Unauthorized (Session Revoked)
    Phone->>Phone: Execute secureStorage.clearAll()
    Phone-->>Phone: Redirect to LoginScreen & wipe local cache
```

---

## 4. Privacy & Regulatory Compliance (GDPR / NDPR)

FlowReach AI strictly limits mobile device telemetry to necessary operational parameters:
1. **Device Identification**: Uses ephemeral client-generated UUIDs (`deviceId`) rather than persistent hardware serial numbers (IMEI, MAC address).
2. **Location Data**: No continuous GPS background tracking. Physical locations are only collected when explicitly entered by users on Lead addresses.
3. **Audit Immutability**: All device lifecycle events (registration, revocation, biometrics use) are recorded in `MobileDeviceAuditLog` (Model 170) with IP addresses and timestamps for regulatory verification.
