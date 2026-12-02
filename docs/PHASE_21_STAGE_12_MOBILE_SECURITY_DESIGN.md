# FLOWREACH AI — PHASE 21, STAGE 12 MOBILE SECURITY DESIGN
## ENTERPRISE MOBILE WORKFLOW APPLICATION — CYBERSECURITY, DATA PRIVACY & ACCESS CONTROL

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 12 of 14 — Enterprise Mobile Workflow Application & Cross-Platform Orchestration  
**Date:** 27 November 2026  
**Status:** SECURITY DESIGN CERTIFIED  

---

## 1. HARDWARE-BACKED SECURE STORAGE

All persistent credentials and sensitive tenant identifiers on mobile devices are stored in hardware-backed cryptographic vaults:
- **iOS:** iOS Keychain Services with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`.
- **Android:** Android Keystore with AES-256-GCM hardware encryption.
- **Ordinary AsyncStorage Prohibition:** Standard, unencrypted `AsyncStorage` is strictly prohibited from storing JWT access tokens, refresh tokens, active organization keys, or user identities.

```
[ App Process ]
       │
       ▼  (AES-256-GCM / Secure Enclave)
[ secureStorage Service (storage.service.ts) ]
       │
       ├─► iOS Keychain: 'flowreach_auth_token', 'flowreach_active_org_id'
       └─► Android Keystore: 'flowreach_auth_token', 'flowreach_active_org_id'
```

---

## 2. LOCK-SCREEN NOTIFICATION PRIVACY

To prevent unauthorized exposure of confidential corporate transactions or customer identities to bystanders or on compromised lock screens:
1. **Generic Lock-Screen Payloads:**
   - Push notifications displayed on the device lock screen show sanitized high-level titles:
     - `FlowReach AI: 1 Pending Workflow Approval Required`
     - `FlowReach AI: Workflow Alert on Lead Pipeline`
   - Specific deal values (e.g. `"$180,000 ARR"`), customer names, or customer email addresses are **never** embedded in raw push notification alert bodies.
2. **Authenticated Detail Fetching:**
   - Tapping the notification launches the app and requires biometric authentication (Face ID / Fingerprint) before rendering the interactive approval form and transaction details.

---

## 3. STRICT APPROVAL DECISION INTEGRITY (OFFLINE PROHIBITION)

### 3.1 Prohibition of Offline Committed Approvals
- In automated enterprise workflows, human approvals trigger financial disbursements, legal commitments, and external API executions.
- **Strict Rule:** The mobile application **never** records or simulates an approval decision as completed while offline.
- When offline, the app permits preparing notes or viewing cached request summaries, but decision submission buttons (`Approve`, `Reject`) explicitly require active network connectivity and return:
  ```
  [Notice] "Device is currently offline. Connect to the network to submit this decision."
  ```
- Decisions must be received, verified, and committed by `EnterpriseWorkflowApprovalService` on the server, enforcing:
  1. Anti-cheat self-approval checks (`requestingUserId !== approvingUserId`).
  2. Multi-tier consensus policy validation (`ALL_APPROVE`, `MAJORITY_APPROVE`).
  3. Immutable audit logging in Model 314 (`EnterpriseWorkflowApprovalAudit`).

---

## 4. DEEP LINK VALIDATION & ACCESS CONTROL

### 4.1 URL Scheme Sanitization
- The app handles the `flowreach://` scheme.
- When an incoming deep link is received (e.g. `flowreach://approvals/req_9921`):
  1. The link is sanitized to prevent directory traversal or script injection.
  2. The app verifies that `isAuthenticated === true`. If false, the target route is stored as a pending redirect, and the user is routed to `LoginScreen`.
  3. The app verifies that the active organization matches the tenant owning the resource. If mismatched, the app prompts for organization switching before displaying the resource.
