# FlowReach AI — Phase 18: Custom Domain Management & Verification Engine Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_CUSTOM_DOMAIN_MANAGEMENT_GUIDE.md`  

---

## 1. Executive Summary

Custom domains are essential for enterprise white-label partners and holding companies to present a native, authoritative user experience (e.g. `app.agencybrand.com` or `crm.apexholdings.co.uk`). 

Phase 18 introduces a **Secure Custom Domain Management Service** providing automated DNS verification, SSL certificate lifecycle monitoring, and robust domain takeover defense.

---

## 2. Domain Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> PendingVerification: Register Domain (Model 222)
    PendingVerification --> DNSChallenge: Generate TXT & CNAME Records (Model 223)
    
    DNSChallenge --> ProbingDNS: Automated Probe / User Clicks 'Verify Now'
    ProbingDNS --> Verified: TXT & CNAME Records Resolved
    ProbingDNS --> PendingVerification: DNS Records Not Found (Retry)
    
    Verified --> SSLProvisioning: Trigger Let's Encrypt / AWS ACM
    SSLProvisioning --> Active: TLS 1.3 Certificate Issued
    
    Active --> RenewalNeeded: 30 Days Prior to Expiry
    RenewalNeeded --> Active: Automated Renewal Complete
    
    Active --> Suspended: Policy Violation / Manual Admin Hold
    Active --> Removed: Customer Removes Domain
    Suspended --> [*]
    Removed --> [*]
```

---

## 3. Cryptographic Verification & DNS Records

When a domain is submitted (`POST /api/v1/global-saas/domains`), FlowReach AI generates two DNS verification records:

1. **TXT Verification Record (Proves Ownership):**
   - **Host:** `_fr-verify.app.agencybrand.com`
   - **Value:** `flowreach-verification=<64-char-hex-token>`
   - **TTL:** 300 seconds
2. **CNAME Routing Record (Routes Traffic):**
   - **Host:** `app.agencybrand.com`
   - **Target:** `cname.flowreach.ai` (Routes to AWS Application Load Balancer)

---

## 4. Domain Takeover Prevention Safeguards

To prevent malicious actors from hijacking expired domains or attempting cross-tenant squatting:
- **Unique Domain Index:** `domainName` has an enforced database `@unique` constraint in PostgreSQL.
- **Tenant Affinity:** If an organisation attempts to register `app.customer.com` which is already registered by another tenant, the request is immediately rejected with HTTP 400 (`DOMAIN_ALREADY_REGISTERED`).
- **Cryptographic Challenge Expiration:** Verification challenge tokens expire after 72 hours if not verified, preventing stale DNS records from being reclaimed by unauthorized parties.

---

## 5. SSL / TLS Certificate Automation

- **TLS Version:** TLS 1.3 enforced by default (TLS 1.2 minimum).
- **Automated Provisioning:** FlowReach AI interfaces with AWS Certificate Manager (ACM) or Let's Encrypt DNS-01 challenges.
- **Proactive Renewal Monitoring:** Domains entering `sslExpiresAt < 30 days` enter an automated renewal queue to prevent certificate expiration outages.
