# FlowReach AI – Phase 11 Security Operations Guide
## Standard Operating Procedures (SOPs), Threat Triage, Identity Unlocks, and DSR Fulfillment

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-OPS-016  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary

This Security Operations Guide establishes day-to-day **Standard Operating Procedures (SOPs)** for FlowReach AI security analysts, platform administrators, and compliance officers. It details the operational workflows for triaging threat alerts, managing user identity exceptions, fulfilling statutory privacy requests, and maintaining enterprise governance policies.

---

## 2. Threat Alert Triage & Response SOP

The platform's threat monitor processor continuously streams security findings into `SecurityAlert`. Operators triage alerts using the **Enterprise Security Center** dashboard (`/security`).

```mermaid
flowchart TD
    AlertIn[SecurityAlert Created: Info / Low / Med / High / Critical] --> Review[SecOps Operator Reviews Alert Metadata]
    Review --> Classify{Is Threat Genuine or False Positive?}
    Classify -->|False Positive| Dismiss[Resolve Alert with Reason: FALSE_POSITIVE]
    Classify -->|Genuine Threat| TriageThreat{Threat Severity}
    TriageThreat -->|High / Critical| Escalate[Escalate to Security Incident Console\nCreate INC-YYYYMMDD-XXXX]
    TriageThreat -->|Low / Medium| Remediate[Apply Targeted Remediation\ne.g. User Session Revocation / IP Block]
    Remediate --> Resolve[Resolve Alert with Remediation Notes]
    Escalate --> ExecuteIRP[Execute 7-Stage Incident Response Plan]
```

### 2.1 Alert Resolution Protocol
When resolving an alert in the console:
1. Navigate to the **Threat Alerts** tab in `/security`.
2. Review the structured metadata: client IP, user agent, affected organization, and correlated `SecurityEvent` IDs.
3. Submit the resolution form via `PATCH /security/alerts/:id` specifying:
   - `status`: `"resolved"` or `"dismissed"`
   - `resolutionNotes`: Detailed explanation of the technical findings and corrective actions applied.

---

## 3. Identity & Access Support SOPs

### 3.1 Procedure: Emergency Account Unlock
When a legitimate user is locked out due to exceeding 5 failed password attempts:
1. **Identity Verification:** Confirm caller identity via an out-of-band communication channel (e.g., telephone call to registered corporate number).
2. **Execution:**
   - Platform Administrator navigates to `/security` $\to$ **MFA & Sessions**.
   - Invokes `POST /security/users/:id/unlock`.
   - The service clears `failedLoginAttempts: 0` and removes `lockedUntil`.
3. **Audit:** An automated `SecurityEvent` of type `ADMIN_USER_UNLOCKED` is generated.

### 3.2 Procedure: MFA Recovery & Device Reset
When a user loses their mobile authenticator device and has exhausted all 8 single-use recovery codes:
1. **Verification Gate:** Requires formal authorization from the user's Organization Owner or Director.
2. **Execution:**
   - Super Administrator executes administrative MFA reset via API/console.
   - Clears `mfaSecret: null`, `mfaRecoveryCodes: []`, and sets `mfaEnabled: false`.
   - Flags user with `forcePasswordReset: true` and `mfaEnrollmentRequired: true`.
3. **Re-Enrollment:** On next login, user must set a new password and enroll a new authenticator device immediately.

### 3.3 Procedure: Immediate Session Termination
If a user suspects unauthorized access or has lost a laptop:
1. The user (or admin) accesses `/security` $\to$ **MFA & Sessions**.
2. Selects **"Revoke All Other Sessions"**.
3. All refresh tokens and active session records across all other devices are instantly deleted from Redis and PostgreSQL.

---

## 4. Data Privacy & Statutory DSR Operations SOP

Data Subject Requests received under the Nigeria Data Protection Act (NDPA) or GDPR must be processed strictly within the **30-day statutory window**.

```mermaid
sequenceDiagram
    autonumber
    actor Subject as Data Subject (Customer / Prospect)
    participant DPO as Data Protection Officer
    participant Console as Security Center (/security)
    participant DsrService as DataPrivacyDsrService
    
    Subject->>DPO: Submit Privacy Request (e.g. Erasure / Export)
    DPO->>Console: Create DSR Record (Email, Regulation, Type)
    Note over Console,DsrService: System sets dueAt = createdAt + 30 Days
    alt Request Type: Export (Portability)
        DPO->>Console: Click "Generate Export Package"
        Console->>DsrService: generateExportPackage(email, orgId)
        DsrService-->>Console: Return Encrypted JSON Export
        DPO-->>Subject: Securely Transmit Export Bundle
    else Request Type: Erasure ("Right to be Forgotten")
        DPO->>Console: Verify Identity & Click "Execute Erasure"
        Console->>DsrService: executeErasure(email, orgId)
        DsrService->>DsrService: Anonymize Leads, Contacts, Mask PII
        DsrService-->>Console: Erasure Confirmed
        DPO-->>Subject: Transmit Erasure Confirmation Certificate
    end
    DPO->>Console: Mark DSR as "COMPLETED"
```

---

## 5. AI Governance & Tool Management SOP

1. **Reviewing New AI Models:**
   - Any proposal to introduce new LLMs or embedding models must be registered via `SecurityAiModelRegistry`.
   - Security team verifies vendor DPA status, contextual limits, and injection resistance before marking status as `approved`.
2. **Managing Human-in-the-Loop (HITL) Tool Gates:**
   - When an autonomous agent attempts a high-risk tool call (e.g., commercial discount $> 10\%$, refund, bulk lead deletion), an action item appears in the administrative approval queue.
   - Authorized sales managers review the proposal context, prospect history, and discount justification before clicking **Approve** or **Reject**.

---

## 6. Routine Operations & Maintenance Calendar

| Task Frequency | Operational Responsibility | Procedure & Deliverable |
| :---: | :--- | :--- |
| **Daily** | Security Operations Lead | Review unresolved `SecurityAlert` queue; review pending HITL agent approval requests. |
| **Weekly** | SecOps Analyst | Audit failed login burst logs; check approaching DSR 30-day deadlines; review Redis key namespaces. |
| **Monthly** | Infrastructure Engineer | Execute automated snapshot restoration drill; review AWS GuardDuty findings; review npm dependency audit. |
| **Quarterly** | Security Architect | Conduct mock prompt-injection red team challenge; review and update `detectPromptInjection()` regex rulesets. |
| **Annual** | Compliance Officer | Full policy review in `SecurityPolicy`; re-assess vendor risk scores in `SecurityVendorRecord`; prepare ISO/SOC 2 audit packages. |
