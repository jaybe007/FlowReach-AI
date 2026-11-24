# FlowReach AI – Phase 11 Incident Response Plan
## 7-Stage Incident Lifecycle, Severity SLAs, Forensic Playbooks, and Breach Notification

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-IRP-008  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary and Mission

The FlowReach AI Incident Response Plan (IRP) defines the operational, technical, and regulatory protocols required to detect, contain, eradicate, and recover from cybersecurity incidents. The overarching goals are:
1. Protect customer confidentiality, data privacy, and organizational assets.
2. Minimize operational disruption to global SaaS tenants.
3. Satisfy statutory breach notification requirements under the **Nigeria Data Protection Act (NDPA)** and the **General Data Protection Regulation (GDPR)** within the mandatory **72-hour window**.

The platform provides a dedicated Incident Response Console (`SecurityIncidentService` and `SecurityIncidentAction`) modeling the complete 7-stage lifecycle directly in the codebase and administrative interface.

---

## 2. 7-Stage Incident Response Lifecycle

```mermaid
flowchart LR
    Stage1[1. Detection] --> Stage2[2. Triage]
    Stage2 --> Stage3[3. Investigation]
    Stage3 --> Stage4[4. Containment]
    Stage4 --> Stage5[5. Eradication]
    Stage5 --> Stage6[6. Recovery]
    Stage6 --> Stage7[7. Closed / Review]
```

### Stage 1: Detection
- **Mechanisms:** Automated threat detectors (`SecurityThreatMonitorProcessor`), AWS GuardDuty findings, Web Application Firewall alerts, customer vulnerability disclosures, or engineer escalations.
- **Action:** An immutable `SecurityEvent` is generated, and a candidate `SecurityIncident` is opened with reference identifier `INC-YYYYMMDD-XXXX`.

### Stage 2: Triage & Classification
- **Assessment:** Triage determines scope, tenant impact, affected data sensitivity tier (Restricted, Confidential, Internal), and severity rating (P1 to P4).
- **Assignment:** The Incident Commander assigns a Lead Forensic Investigator (`assignedInvestigatorId`).

### Stage 3: Investigation & Forensic Analysis
- **Execution:** Analysts review `SecurityEvent` ledgers, Redis cache histories, AWS CloudTrail audit logs, and database query logs to establish root cause, entry vector, and attacker dwell time.
- **Evidence Handling:** Forensic snapshots of compromised containers or database tables are preserved in air-gapped, read-only S3 storage.

### Stage 4: Containment
- **Short-Term Actions:** Revoke active user sessions, rotate compromised API keys, isolate affected ECS tasks, or apply IP-level firewall blocks via WAF.
- **Long-Term Actions:** Deploy targeted hotfixes, adjust rate-limiting ceilings, or engage tenant-level quarantine.

### Stage 5: Eradication
- **Purging:** Removal of malicious artifacts, neutralization of unauthorized database entries, re-signing of all active session tokens, and purging of poisoned Redis keys.
- **Vulnerability Remediation:** Codebase vulnerabilities are patched, verified through automated unit tests, and promoted through CI/CD.

### Stage 6: Recovery & Re-Verification
- **Restoration:** Restoring systems to clean production operations, monitoring elevated threat thresholds for 48 hours, and confirming zero residual abnormal telemetry.
- **Validation:** Systems undergo automated regression testing before declaring operational stability.

### Stage 7: Post-Incident Review & Closure
- **Post-Mortem:** Root Cause Analysis (RCA) document completed within 5 business days.
- **Continuous Improvement:** Update WAF rules, enhance `AiGovernanceService` injection patterns, adjust internal documentation, and formally close the incident in the console.

---

## 3. Incident Severity Levels and SLA Matrix

| Severity Level | Definition & Criteria | Target Initial Response | Target Containment | Statutory Breach Window |
| :--- | :--- | :---: | :---: | :---: |
| **P1 – Critical** | Confirmed cross-tenant data breach, remote code execution (RCE), complete system outage, or widespread database corruption. | **$\le 15$ Minutes** | $\le 2$ Hours | 72 Hours (NDPC & GDPR) |
| **P2 – High** | Autonomous agent rogue execution, credential brute-force attack affecting multiple organizations, or unauthorized access to internal tools. | **$\le 30$ Minutes** | $\le 6$ Hours | Evaluate within 24h |
| **P3 – Medium** | Single user account compromise (contained), isolated prompt injection attempt, or localized rate-limit bypass. | **$\le 2$ Hours** | $\le 24$ Hours | N/A (Internal incident) |
| **P4 – Low** | Minor security alert, non-exploitable configuration anomaly, or benign port scan. | **$\le 8$ Hours** | $\le 72$ Hours | N/A |

---

## 4. Specific Incident Playbooks

### 4.1 Playbook A: Credential Stuffing & Account Compromise
1. **Trigger:** Multiple `AUTH_FAILED` events followed by `AUTH_LOCKOUT` or logins from anomalous IP geographies.
2. **Immediate Action:**
   - Terminate all active sessions for the targeted user (`SessionSecurityService.revokeAllUserSessions`).
   - Force password reset flag (`forcePasswordReset = true`).
   - If MFA was disabled, mandate MFA enrollment on next login.
3. **Investigation:** Correlate login IP against public threat intelligence feeds; review exported DSR logs to ensure no unauthorized bulk data was downloaded.

### 4.2 Playbook B: Adversarial Prompt Injection & Rogue AI Agent
1. **Trigger:** `SecurityAlert` raised by `AiGovernanceService` or unintended agent actions reported by user.
2. **Immediate Action:**
   - Pause agent execution for the tenant (`status = "PAUSED"`).
   - Revoke active tool permissions for that agent session.
   - Halt any pending actions in the human approval queue.
3. **Forensic Analysis:** Extract the full input chain that prompted the agent; identify whether injection was direct (user chat) or indirect (scraped website during lead discovery).
4. **Remediation:** Append new adversarial keywords to `detectPromptInjection()` regex dictionary; add regression test to `ai-governance.service.spec.ts`.

### 4.3 Playbook C: Suspected Cross-Tenant Data Access
1. **Trigger:** Anomaly alert or customer ticket indicating view of foreign organization records.
2. **Immediate Action:**
   - Quarantine suspect endpoint by enabling temporary route-level maintenance mode or WAF block.
   - Verify `TenantGuard` and Prisma query scoping on that controller action.
3. **Forensic Analysis:** Review access logs to determine exact records queried, IP addresses, and timestamps.
4. **Notification:** If personal data was accessed by an unauthorized third party, initiate Statutory Breach Notification within 72 hours.

---

## 5. Statutory Breach Notification Protocol (NDPA & GDPR)

Under **Section 40 of the NDPA 2023** and **Article 33 of the GDPR**, when a personal data breach occurs that presents a risk to the rights and freedoms of natural persons:

1. **Regulatory Notification (Within 72 Hours):**
   - **Nigeria:** Notify the **Nigeria Data Protection Commission (NDPC)** (`info@ndpc.gov.ng`).
   - **European Union:** Notify the lead supervisory authority (e.g., Data Protection Commission).
   - **Content:** Nature of breach, categories of data, estimated number of data subjects, designated Data Protection Officer contact, likely consequences, and remediation measures taken.
2. **Data Subject Notification (Without Undue Delay):**
   - If the breach entails high risk to individuals, direct clear-language communications are dispatched to affected individuals detailing protective steps (e.g., credential resets, fraud alerts).
