# FlowReach AI – Phase 11 Data Protection and Privacy
## Statutory Compliance (NDPA, GDPR, CCPA), DSR Lifecycle, and Cryptographic Safeguards

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-PRIV-004  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary

FlowReach AI operates as both a Data Controller (for platform user accounts) and a Data Processor (for customer CRM leads, contacts, and deal data managed by our SaaS tenants). To enable lawful, transparent, and ethical data operations across Nigeria, the European Union, the United Kingdom, and the United States, the platform implements comprehensive data protection engineering aligned with:

1. **The Nigeria Data Protection Act 2023 (NDPA)**
2. **The General Data Protection Regulation (EU GDPR / UK GDPR)**
3. **The California Consumer Privacy Act (CCPA / CPRA)**

Phase 11 delivers a fully operational **Data Privacy & DSR Service** (`DataPrivacyDsrService`) automating the end-to-end statutory Data Subject Request lifecycle, enforcing automated 30-day deadlines, delivering cryptographic data exports, and executing relational-preserving "Right to be Forgotten" anonymization.

---

## 2. Statutory Data Subject Request (DSR) Lifecycle

Under NDPA Section 34 and GDPR Articles 15–22, data subjects possess fundamental rights regarding their personal data. FlowReach AI models and enforces this entire workflow via `SecurityDataSubjectRequest`:

```mermaid
stateDiagram-v2
    [*] --> Submitted: Request Lodged (Email / Portal)
    Submitted --> IdentityVerified: Identity & Authorization Checked
    IdentityVerified --> InProgress: Assigned to Privacy Officer
    
    state InProgress {
        [*] --> Processing
        Processing --> DataGathered: Export / Access Request
        Processing --> RecordsAnonymized: Erasure / "Right to be Forgotten"
        Processing --> RecordsUpdated: Rectification Request
    }
    
    DataGathered --> Completed: Package Delivered to Subject
    RecordsAnonymized --> Completed: Anonymization Verified
    RecordsUpdated --> Completed: Correction Confirmed
    InProgress --> Rejected: Unfounded / Out of Scope
    Completed --> [*]
    Rejected --> [*]
```

### 2.1 Supported Statutory Request Types
1. **Access / Information (NDPA s.34(1)(a) / GDPR Art. 15):** Confirmation of processing and copy of personal data.
2. **Rectification (NDPA s.34(1)(b) / GDPR Art. 16):** Correction of inaccurate or incomplete records.
3. **Erasure / Right to be Forgotten (NDPA s.34(1)(c) / GDPR Art. 17):** Deletion or permanent anonymization of personal data.
4. **Data Portability / Export (NDPA s.38 / GDPR Art. 20):** Structured, machine-readable export bundle (JSON format).
5. **Restriction of Processing (NDPA s.34(1)(d) / GDPR Art. 18):** Freezing active processing pending verification.

### 2.2 Automated 30-Day Statutory SLA Engine
Both NDPA (Section 34) and GDPR (Article 12(3)) impose a strict **one calendar month (30-day)** deadline to fulfill verified data subject requests. 
- Upon ingestion via `createRequest()`, the service computes:
  $$\text{dueAt} = \text{createdAt} + 30 \text{ days}$$
- The dashboard highlights approaching deadlines (within 7 days) in amber and overdue requests in red.
- Automated workers flag requests exceeding statutory timeframes to the enterprise Compliance Officer.

---

## 3. "Right to be Forgotten" (Anonymization Engine)

A critical architectural challenge in multi-tenant enterprise software is honoring erasure requests without destroying referential integrity or distorting historical financial, sales, and analytics ledgers.

### 3.1 Relational-Preserving Anonymization vs. Hard Deletion
FlowReach AI executes an automated **Anonymization and Cryptographic PII Stripping** strategy (`executeErasure`):

```mermaid
flowchart LR
    Original[Original Lead Record\nName: John Doe\nEmail: john@acme.com\nPhone: +234 801 234 5678] --> Anonymizer[DataPrivacyDsrService.executeErasure]
    Anonymizer --> Redacted[Sanitized Record\nName: ANONYMIZED_DATA_SUBJECT\nEmail: redacted_lead_123@redacted.flowreach.ai\nPhone: REDACTED]
    
    Redacted -.-> Pipeline[Financial Ledger, Deal Revenue & Pipeline History Intact]
```

### 3.2 Anonymization Rules Matrix
When an erasure request is executed against an email address:
- **Lead Records (`Lead`):**
  - `businessName` $\to$ `"ANONYMIZED_ORGANIZATION"`
  - `businessEmail` $\to$ `"redacted_lead_<id>@redacted.flowreach.ai"`
  - `businessPhone` $\to$ `"[REDACTED]"`
  - `decisionMakerName` $\to$ `"ANONYMIZED_CONTACT"`
  - `decisionMakerEmail` $\to$ `"redacted_contact_<id>@redacted.flowreach.ai"`
  - `decisionMakerPhone` $\to$ `"[REDACTED]"`
  - `personalNotes` / `researchNotes` $\to$ `"[DATA_PURGED_UNDER_DSR]"`
- **Customer CRM Records (`Customer`):**
  - `companyName` $\to$ `"ANONYMIZED_CUSTOMER"`
  - `billingEmail` $\to$ `"redacted_billing_<id>@redacted.flowreach.ai"`
  - `primaryContactName` $\to$ `"ANONYMIZED_PRIMARY_CONTACT"`
- **Outreach Logs & Message Dispatches:**
  - Phone numbers and email recipient fields are masked.
  - Delivery timestamps, billing credits, and outbound delivery statuses are retained for statutory financial and operational audits.

---

## 4. Cryptographic Data Export Engine

Under the Right to Data Portability, data subjects are entitled to receive their personal records in a commonly used, machine-readable format.

### 4.1 Export Package Construction
When `generateExportPackage(email, organizationId)` is invoked:
1. All records associated with the subject's email across Leads, CRM Contacts, Support Tickets, and Outreach Logs are retrieved.
2. The data is structured into an interoperable JSON schema containing:
   - Data Subject Metadata (request timestamp, scope, issuing authority).
   - Identity & Lead Information.
   - Communication History (Email, WhatsApp, Telegram timestamps).
   - Opportunity and Deal History.
   - Support Interaction Log.
3. The package is packaged in memory and delivered securely via an authenticated download link.

---

## 5. In-Transit and At-Rest Cryptography

```mermaid
graph TD
    Client[Web Browser / External API] -->|TLS 1.3 / Perfect Forward Secrecy| LoadBalancer[AWS Application Load Balancer]
    LoadBalancer -->|TLS 1.3 Internal Ingress| AppInstances[NestJS API Compute]
    AppInstances -->|TLS Encrypted Connection| Database[(PostgreSQL 15 RDS)]
    Database -->|AES-256 Block Encryption| StorageVolumes[(AWS EBS Volumes via KMS)]
    AppInstances -->|TLS Encrypted Connection| S3[(Amazon S3 Asset Bucket\nServer-Side Encryption KMS)]
```

### 5.1 In-Transit Protection (TLS 1.3)
- All external client and API connections require TLS 1.3 or TLS 1.2 with forward-secret cipher suites (`TLS_AES_256_GCM_SHA384`, `ECDHE-RSA-AES256-GCM-SHA384`).
- Strict HTTP Strict Transport Security (HSTS) is enforced on all API responses:
  `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- TLS termination certificates are issued and automatically rotated via AWS Certificate Manager (ACM).

### 5.2 At-Rest Protection (AES-256)
- **Database Volumes:** Amazon RDS PostgreSQL databases run on AWS EBS encrypted volumes utilizing customer-managed KMS keys with AES-256-GCM.
- **Cache Clusters:** Amazon ElastiCache Redis clusters operate with in-transit encryption enabled and encryption at rest enabled.
- **Object Storage:** Amazon S3 document and export stores enforce AWS KMS customer managed key encryption (`aws:kms`) on all write operations.

---

## 6. Lawful Basis of Processing & Cross-Border Transfers

### 6.1 Lawful Basis (NDPA Section 25 / GDPR Article 6)
FlowReach AI processes personal data under the following documented lawful bases:
1. **Contractual Necessity (Art. 6(1)(b)):** Processing customer accounts, providing core SaaS automation tools, generating proposals.
2. **Legitimate Interests (Art. 6(1)(f)):** Business-to-business discovery of publicly available business contact details for commercial lead generation.
3. **Legal Obligation (Art. 6(1)(c)):** Tax accounting, financial reporting, and compliance with court orders.
4. **Explicit Consent (Art. 6(1)(a)):** Marketing communications and non-essential analytical cookies.

### 6.2 Cross-Border Data Safeguards
- FlowReach AI maintains executed Standard Contractual Clauses (SCCs) and Data Processing Agreements (DPAs) with all international sub-processors (OpenAI, AWS, Resend, Meta, Stripe).
- Cross-border transfers from Nigeria conform to the adequacy mechanisms and safeguards specified by the Nigeria Data Protection Commission (NDPC).
