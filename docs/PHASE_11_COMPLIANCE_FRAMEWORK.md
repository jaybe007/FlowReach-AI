# FlowReach AI – Phase 11 Compliance Framework
## Regulatory & Standards Mapping: ISO/IEC 27001, SOC 2 Type II, NDPA, and GDPR

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-COMP-009  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary and Transparency Notice

FlowReach AI serves commercial enterprises globally. Operating as an enterprise SaaS platform handling commercial data, contact information, customer communications, and financial workflows requires adherence to international information security standards and statutory data protection laws.

> [!IMPORTANT]
> **Regulatory Transparency & Attestation Status Notice:**  
> This framework documents the **internal technical controls, cryptographic safeguards, and governance processes implemented within the FlowReach AI codebase and cloud infrastructure**. Mappings to external frameworks (ISO/IEC 27001, SOC 2 Type II, NDPA, GDPR) reflect technical alignment and audit readiness. FlowReach AI does not claim formal third-party certification or accredited attestation prior to the formal completion of external third-party independent audits.

The platform provides a centralized Compliance Register (`ComplianceEvidenceService` and `SecurityComplianceControl`) to monitor, evidence, and verify technical safeguards continuously.

---

## 2. Multi-Framework Technical Control Mapping Matrix

FlowReach AI maintains 14 baseline technical controls mapped across four major regulatory and industry frameworks:

| Control Code | Control Title & Description | ISO/IEC 27001:2022 | SOC 2 Type II TSC | NDPA 2023 | GDPR (EU 2016/679) | Technical Implementation Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **IAM-01** | Multi-Factor Authentication (MFA) | A.8.5 (Secure authentication) | CC6.1 (Logical Access) | Section 39 | Article 32(1) | RFC 6238 TOTP engine (`MfaService`) with HMAC-SHA1 and SHA-256 backup codes. |
| **IAM-02** | Brute-Force & Lockout Safeguards | A.8.5 (Authentication management) | CC6.1 (Access Protection) | Section 39 | Article 32(1) | 5-attempt threshold triggers 15-minute freeze (`BruteForceProtectionService`). |
| **IAM-03** | Active Session & Token Revocation | A.8.2 (Privileged access rights) | CC6.2, CC6.3 | Section 39 | Article 32 | Session fingerprinting, per-device revocation (`SessionSecurityService`). |
| **ISO-01** | Multi-Tenant Data Isolation | A.8.12 (Data leakage prevention) | CC6.1, CC6.6 | Section 24(1) | Article 25(1) | `TenantGuard` validation, Prisma mandatory `organizationId` scoping, Redis namespaces. |
| **ISO-02** | API Ingress Security Headers | A.8.20 (Network security) | CC6.6 (Boundary Protection) | Section 39 | Article 32 | `SecurityHeadersInterceptor` enforcing HSTS preload, X-Frame-Options DENY, CSP. |
| **CRY-01** | Cryptography at Rest and In-Transit | A.8.24 (Use of cryptography) | CC6.1, CC6.7 | Section 39 | Article 32(1)(a) | AES-256-GCM via AWS KMS; TLS 1.3 mandatory on edge and ALB. |
| **DSR-01** | Statutory Data Subject Rights | A.5.34 (Privacy and PII) | CC6.1, P1.1 (Privacy) | Section 34 | Articles 15–22 | `DataPrivacyDsrService` with automated 30-day statutory SLA calculation. |
| **DSR-02** | Right to be Forgotten (Anonymization)| A.8.10 (Information deletion) | P4.1 (Disposal) | Section 34(1)(c) | Article 17 | Relational-preserving PII redaction engine maintaining financial integrity. |
| **AIG-01** | Approved AI Model Registry | A.8.25 (Secure development life)| CC6.1, CC6.8 | Section 24 | Article 25 | `SecurityAiModelRegistry` approving vetted models (`gpt-4o`, `gpt-4o-mini`). |
| **AIG-02** | Prompt Injection Defense | A.8.28 (Secure coding) | CC6.8 (Vulnerability Mgmt) | Section 39 | Article 32 | Real-time heuristic scanning of adversarial prompts (`AiGovernanceService`). |
| **AIG-03** | AI Agent Tool Scoping & HITL | A.8.3 (Access restriction) | CC6.1, CC6.3 | Section 24 | Article 22 | Mandatory human approval queues for financial discounts and large broadcasts. |
| **SEC-01** | Immutable Security Event Logging | A.8.15 (Logging) | CC7.2 (Monitoring) | Section 39 | Article 32 | Append-only `SecurityEvent` ledger recording IP, user, and action metadata. |
| **SEC-02** | 7-Stage Incident Response Console | A.5.24–A.5.28 (Incident mgmt) | CC7.3, CC7.4 | Section 40 | Article 33, 34 | Dedicated console tracking Detection $\to$ Closed with 72-hour notification playbooks. |
| **VND-01** | Third-Party Sub-processor Registry | A.5.19–A.5.22 (Supplier relations)| CC9.2 (Vendor Risk) | Section 42 | Article 28 | Comprehensive vendor inventory tracking executed DPAs and risk levels. |

---

## 3. Compliance Framework Deep-Dives

```mermaid
graph TD
    FlowReach[FlowReach AI Core Engine] --> ISO[ISO/IEC 27001:2022\nInformation Security Management]
    FlowReach --> SOC[SOC 2 Type II\nTrust Services Criteria]
    FlowReach --> NDPA[NDPA 2023\nNigeria Data Protection Act]
    FlowReach --> GDPR[GDPR (EU 2016/679)\nGeneral Data Protection Reg]
```

### 3.1 ISO/IEC 27001:2022 Alignment
FlowReach AI technical safeguards are structured around the Annex A control themes:
- **A.5 Organizational Controls:** Policies for information security (A.5.1), supplier relations (A.5.19), and information security incident management (A.5.24).
- **A.8 Technological Controls:** User endpoint devices (A.8.1), privileged access rights (A.8.2), information access restriction (A.8.3), secure authentication (A.8.5), protection against malware (A.8.7), data masking (A.8.11), data leakage prevention (A.8.12), and use of cryptography (A.8.24).

### 3.2 SOC 2 Type II Trust Services Criteria Alignment
- **Common Criteria (Security):** Logical access controls (CC6), incident monitoring and response (CC7), and change management (CC8).
- **Availability:** Auto-scaling ECS compute, multi-AZ database failover, daily automated EBS snapshots.
- **Confidentiality:** Tenant logical isolation, data classification, strict S3 bucket policies.
- **Processing Integrity:** Input validation pipes, automated transactional rollbacks, immutable audit logs.
- **Privacy:** Notice, choice, statutory DSR fulfillment, and PII anonymization.

### 3.3 NDPA (Nigeria Data Protection Act 2023) Alignment
- **Data Protection Principles (Section 24):** Lawful processing, purpose limitation, data minimization, and storage limitation.
- **Lawful Basis (Section 25):** Documented contractual necessity and legitimate business interest.
- **Data Subject Rights (Sections 34–38):** Automated DSR engine enforcing 30-day statutory response window.
- **Security of Processing (Section 39):** Technical and organizational safeguards including MFA, encryption, and audit logs.
- **Personal Data Breach Notification (Section 40):** 72-hour notification protocol to the NDPC.

### 3.4 GDPR (Regulation EU 2016/679) Alignment
- **Privacy by Design and by Default (Article 25):** Tenant isolation baked into database architecture.
- **Data Processing Agreements (Article 28):** Executed DPAs and SCCs with all cloud sub-processors.
- **Security of Processing (Article 32):** Pseudonymization, AES-256 encryption, resilience testing.
- **Breach Notification (Articles 33 & 34):** 72-hour notification playbooks.

---

## 4. Continuous Audit & Evidence Collection Workflow

The `ComplianceEvidenceService` executes periodic health checks:
1. **Automated Evidence Harvesting:** Verifies active database indexes, TLS configurations, and log freshness.
2. **Review Cycles:** Flags compliance controls with `reviewFrequencyDays` nearing expiration.
3. **Audit Readiness Report Generation:** Assembles a structured summary of controls, evidence notes, and policy attachments for external audit teams.
