# FlowReach AI – Phase 11 Vendor Risk Management
## Sub-processor Inventory, Data Processing Agreements, Risk Tiering, and Vendor Oversight

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-VND-010  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary

FlowReach AI leverages cloud and artificial intelligence infrastructure providers to deliver its enterprise platform. Under **GDPR Article 28** and **NDPA Section 42**, the platform bears ultimate responsibility for ensuring that all third-party sub-processors implement technical and organizational measures equivalent to FlowReach AI's own security baseline.

Phase 11 implements the **Third-Party Vendor Risk Management Framework** (`ComplianceEvidenceService` and `SecurityVendorRecord`), establishing:
1. An exhaustive, vetted sub-processor inventory.
2. Verified Data Processing Agreements (DPAs) with Standard Contractual Clauses (SCCs).
3. Risk tiering and vendor lifecycle management.
4. Redundancy and graceful failover strategies.

---

## 2. Sub-processor Registry & Risk Inventory

The platform tracks and manages six core sub-processors in `SecurityVendorRecord`:

```mermaid
flowchart TD
    FlowReach[FlowReach AI Platform Core] --> OpenAI[OpenAI, LLC\nRisk: High | US]
    FlowReach --> AWS[Amazon Web Services, Inc.\nRisk: Critical | US / Global]
    FlowReach --> Resend[Resend, Inc.\nRisk: Medium | US]
    FlowReach --> Meta[Meta Platforms, Inc.\nRisk: High | US / Global]
    FlowReach --> Stripe[Stripe, Inc.\nRisk: Critical | US / Global]
    FlowReach --> Paystack[Paystack Payments Limited\nRisk: Critical | Nigeria]
```

### 2.1 Detailed Vendor Risk Matrix

| Vendor Name | Service Provided | Data Processed | Hosting Jurisdiction | Risk Level | DPA Status | Transfer Mechanism |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| **Amazon Web Services (AWS)** | Cloud Compute (ECS), Storage (S3, EBS), Database (RDS, ElastiCache), KMS, WAF | All tenant data at rest and in transit | United States / EU / Global | **Critical** | **Executed** | AWS Business Associate DPA with EU SCCs |
| **OpenAI, LLC** | LLM Inference (GPT-4o, GPT-4o-mini), Vector Embeddings | AI prompts, lead summaries, customer communication drafts | United States | **High** | **Executed** | OpenAI Commercial DPA (Zero Training on API Data) |
| **Paystack Payments Ltd** | Payment Processing, Direct Debits, African Subscriptions | Tenant billing details, bank accounts, transaction records | Nigeria | **Critical** | **Executed** | Paystack Merchant DPA compliant with NDPA |
| **Stripe, Inc.** | Global Payment Processing, Invoicing, Card Vaulting | Tenant billing metadata, international payment tokens | United States / Ireland | **Critical** | **Executed** | Stripe Data Processing Addendum with EU SCCs |
| **Meta Platforms (WhatsApp)**| WhatsApp Cloud API Messaging | Prospect phone numbers, outbound marketing message text | United States / Global | **High** | **Executed** | Meta WhatsApp Business DPA |
| **Resend, Inc.** | Email Deliverability & SMTP Relay | Prospect email addresses, outreach email copy | United States | **Medium** | **Executed** | Resend Data Processing Agreement |

---

## 3. Vendor Risk Assessment Methodology

All sub-processors undergo an annual risk review evaluating five key risk dimensions:

1. **Security Posture & Independent Attestation:**
   - Requirement for current **SOC 2 Type II** reports and **ISO/IEC 27001** certificates.
   - Summary penetration test results review.
2. **Data Residency & Cross-Border Compliance:**
   - Verification of data processing locations and legal transfer mechanisms (e.g., EU Standard Contractual Clauses, Nigerian Data Protection adequacy frameworks).
3. **Data Retention & AI Training Guarantees:**
   - **Zero AI Model Training Guarantee:** Verified contractual commitment from OpenAI confirming that data submitted via API endpoints is **NOT used to train or fine-tune** foundation models.
4. **Breach Notification SLAs:**
   - Vendor contractual commitment to notify FlowReach AI of any confirmed personal data breach within $\le 48$ hours.
5. **Business Continuity & Financial Viability:**
   - Verification of vendor disaster recovery capabilities and 99.9%+ availability Service Level Agreements.

---

## 4. Redundancy, Failover, and Vendor Decoupling

To prevent vendor lock-in and mitigate third-party outages, FlowReach AI maintains architectural decoupling:

### 4.1 Payment Provider Dual-Engine (Stripe / Paystack)
- FlowReach AI maintains concurrent integrations with both **Stripe** (for international USD/EUR/GBP billing) and **Paystack** (for Nigerian NGN and African regional billing).
- If Paystack experiences service interruptions, African card transactions can automatically fail over to Stripe's regional processing rails.

### 4.2 Messaging Resilience (Resend & AWS SES)
- The communication engine utilizes Resend as primary email deliverability provider with a seamless fallback configuration to **Amazon Simple Email Service (SES)** if Resend experiences an outage.

### 4.3 AI Model Fallback Chain
- If primary LLM models (`gpt-4o`) encounter capacity degradation or rate-limiting throttles, the system automatically falls back to secondary approved models (`gpt-4o-mini`) to preserve system uptime for non-critical automation tasks.

---

## 5. Vendor Offboarding Protocol

In the event of vendor contract termination or security de-certification:
1. **API Key Revocation:** Immediately delete vendor API keys from AWS Secrets Manager.
2. **Data Deletion Verification:** Issue formal contractual request under DPA Article 28(3)(g) requiring written certification of permanent deletion of all FlowReach AI tenant data from vendor systems.
3. **Audit Ledger Entry:** Update `SecurityVendorRecord` status to `terminated` with archival timestamps.
