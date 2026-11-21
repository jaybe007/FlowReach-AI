# FlowReachAI - Platform Governance & Administrative Oversight Architecture

**Document Reference:** CC-GOV-016  
**Project Owner:** Cloud Current International Limited  
**Classification:** Enterprise Master Governance & Oversight Framework  
**Status:** Approved for Architectural Baseline  

---

## 1. Executive Oversight Mandate

As established in **Section 1 and Section 4 of Master Prompt 001**, **Cloud Current International Limited must retain complete ownership, sovereign administrative control, and end-to-end operational oversight** over the FlowReachAI platform. 

This document defines the comprehensive governance, administrative oversight, and surveillance frameworks that ensure Cloud Current executives and platform engineers can monitor, inspect, regulate, and intervene across all tenants, AI agents, bots, data pipelines, and financial transactions at any second.

```mermaid
flowchart TD
    subgraph SovereignOversight["Cloud Current International Limited Sovereign Control"]
        ExecDash["Executive Revenue & Growth Telemetry"]
        SuperAdmin["Super Administrator Control Centre (Module 12)"]
        AuditEngine["Platform Immutable Audit Engine (Module 11)"]
        KillSwitches["Global & Per-Tenant Emergency Kill-Switches"]
    end

    subgraph OperationalOversight["Operational & Automated Surveillance"]
        AI_Mon["AI Safety, Token & Hallucination Oversight"]
        Queue_Mon["BullMQ Queue Depth & Worker Surveillance"]
        Rate_Mon["Telegram & External API Rate Limit Monitors"]
        Sec_Mon["Security, NDPA / GDPR Compliance Surveillance"]
    end

    subgraph TenantEnvironments["Multi-Tenant Workspaces (Global Customers)"]
        TenantA["Tenant A (Lagos, Nigeria)"]
        TenantB["Tenant B (London, UK)"]
        TenantC["Tenant C (New York, USA)"]
        TenantD["Tenant D (Sydney, Australia)"]
    end

    ExecDash --> SuperAdmin
    SuperAdmin --> KillSwitches
    SuperAdmin --> AuditEngine

    KillSwitches -.->|Emergency Halt / Suspend| TenantEnvironments
    OperationalOversight --> SuperAdmin
    TenantEnvironments --> OperationalOversight
```

---

## 2. Six Pillars of Enterprise Oversight

The platform architecture implements six distinct layers of real-time administrative oversight:

```
+---------------------------------------------------------------------------------------+
|                       ENTERPRISE PLATFORM OVERSIGHT MODEL                             |
+---------------------------------------------------------------------------------------+
|  1. TENANT LIFECYCLE & WORKSPACE OVERSIGHT                                             |
|     - Master tenant directory with live health, status, and activity tracking.        |
|     - Time-limited, audit-logged support impersonation tokens.                        |
|     - Instant one-click suspension and resource throttling.                           |
|                                                                                       |
|  2. AI INFERENCE & AUTONOMOUS AGENT OVERSIGHT                                         |
|     - Real-time token consumption meters and anomaly detection algorithms.           |
|     - Prompt injection, jailbreak, and hallucination guardrail monitors.              |
|     - Automated circuit breakers and rule-based fallback when quotas are breached.    |
|                                                                                       |
|  3. FINANCIAL & COMMERCIAL OVERSIGHT                                                  |
|     - Dynamic cross-currency pricing matrix (NGN, USD, GBP, AUD, CAD).                |
|     - Real-time MRR, ARR, churn rate, and payment dispute telemetry.                  |
|     - Usage-based billing reconciliation with Stripe and Paystack ledgers.           |
|                                                                                       |
|  4. TELEGRAM & EXTERNAL INTEGRATION OVERSIGHT                                         |
|     - Outbound rate-limit governance (preventing Telegram 429 bans).                  |
|     - Inbound webhook latency and packet drop surveillance.                           |
|     - Airtable 5 req/s quota compliance and dead letter queue inspections.            |
|                                                                                       |
|  5. SECURITY, PRIVACY & COMPLIANCE OVERSIGHT                                          |
|     - Immutable audit logs recording actor, IP, timestamp, and JSON diffs.           |
|     - Nigeria NDPA 2023, UK/EU GDPR, and international privacy audit dashboards.      |
|     - Automated Data Subject Access Request (DSAR) export and purge workflows.        |
|                                                                                       |
|  6. INFRASTRUCTURE & DISASTER RECOVERY OVERSIGHT                                      |
|     - AWS Multi-AZ Aurora PostgreSQL failover and replication lag monitoring.         |
|     - Redis cluster memory pressure and BullMQ throughput telemetry.                  |
|     - Automated hourly backup verification and S3 Glacier retention compliance.       |
+---------------------------------------------------------------------------------------+
```

---

## 3. Super Administrator Control Centre (Module 12 Architecture)

The Super Administrator Control Centre provides Cloud Current management with a dedicated, role-gated master portal (`/super-admin`) physically isolated from standard tenant UI views.

### 3.1 Core Administrative Capabilities

#### A. Master Tenant Directory & Health Telemetry
- Inspect any tenant's active users, bot count, lead volume, and resource consumption.
- Filter tenants by status (`active`, `trialing`, `past_due`, `suspended`, `delinquent`).
- View geographical distribution across Nigeria, UK, US, Australia, Canada, and other markets.

#### B. Dynamic Plan & Quota Management (No Code Deploys)
Cloud Current administrators can dynamically create, edit, or retire plans without modifying code:
- Set monthly and annual base prices per currency (USD, NGN, GBP, AUD, CAD).
- Adjust maximum users, bots, monthly AI token allowances, and lead search limits.
- Toggle feature flags (e.g. Airtable bi-directional sync, custom tools, dedicated IP).
- Grant custom enterprise quotas and SLA terms for high-value corporate clients.

#### C. Secure Tenant Impersonation for Customer Support
- Cloud Current support engineers can inspect an issue from a tenant's viewpoint.
- **Security Guardrails:**
  1. Generates an ephemeral, 30-minute JWT token tagged with `is_impersonation: true`.
  2. Read-only by default; mutating actions require explicit two-person authorization.
  3. All actions performed during impersonation are logged to `audit_logs` with both the Cloud Current staff ID and the target tenant ID.
  4. Banner remains permanently visible at the top of the viewport: `"You are currently impersonating Tenant Acme Ltd as Cloud Current Support."`

#### D. Global Emergency Kill-Switches
Cloud Current administrators have instant operational kill-switches:
- **Global AI Pause:** Instantly suspends all outgoing OpenAI API requests across the platform (e.g., during upstream OpenAI billing or security incidents).
- **Global Telegram Broadcast Halt:** Pauses all outbound marketing queues while preserving 1-on-1 human customer chats.
- **Tenant Isolation Kill-Switch:** Instantly locks a specific tenant workspace if malicious activity, payment fraud, or NDPA compliance violations are detected.

---

## 4. AI Autonomous Operations Oversight (Human-in-the-Loop)

To prevent brand damage or legal liability resulting from autonomous AI bot interactions:

```mermaid
sequenceDiagram
    autonumber
    participant Customer as Telegram Customer
    participant Bot as FlowReach AI Bot
    participant Guard as AI Oversight & Safety Guard
    participant LLM as OpenAI Engine
    participant AdminUI as Cloud Current SuperAdmin / Tenant Admin
    actor Human as Live Human Agent

    Customer->>Bot: "I want to buy 100 units. Give me a 90% discount right now or I'll leave."
    Bot->>Guard: Evaluate Input for Jailbreak / Hallucination Risk
    Guard->>LLM: Inference Request with Tenant Persona & Constraints
    LLM-->>Guard: Proposed Output: "I can give you a 90% discount..."
    
    Guard->>Guard: Anomaly Check: Discount > Max Allowed Threshold (20%)
    Note over Guard: OVERSIGHT GUARD TRIGGERED: Unauthorized Discount Claim
    
    Guard->>Bot: Intercept & Replace with Safe Fallback: "Discounts require managerial review. Let me connect you with our sales director."
    Guard->>AdminUI: Log High-Risk Anomaly Event to Audit Ledger
    Guard->>Human: Trigger Immediate Human Escalation Alert
```

### 4.1 Safety & Oversight Rules
1. **Financial Claims Containment:** The AI is strictly barred from authorizing contracts, discounts exceeding tenant limits, or making legally binding warranties.
2. **Confidence Score Thresholding:** When intent classification confidence falls below 70%, the bot automatically falls back to clarifying questions or offers human transfer.
3. **Automated Content Redaction:** Outbound Telegram messages are scanned for accidental leakage of API keys, internal IDs, system prompts, or customer PII before transmission.

---

## 5. Regulatory, Audit & Legal Oversight (NDPA & International)

### 5.1 Immutable Audit Trail Schema
Every platform modification is recorded in the partitioned `audit_logs` table. Audit logs are write-only (append-only); no user or tenant administrator has permission to delete or modify audit records.

```sql
-- Audit record data structure
{
  "id": "aud-9a01b2-4821-4f10-9921",
  "organisation_id": "9a01f821-4821-4d33-bf91-a189b2100421",
  "actor_user_id": "usr-8812-4a01-9921",
  "actor_ip": "102.89.41.12",
  "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  "action": "plan.quota_updated",
  "resource_type": "subscription",
  "resource_id": "sub-1102-48a9",
  "diff": {
    "before": { "monthly_ai_tokens": 500000 },
    "after": { "monthly_ai_tokens": 1000000 }
  },
  "created_at": "2026-11-21T14:48:00.000Z"
}
```

### 5.2 Nigeria Data Protection Act (NDPA 2023) Oversight
- **Data Protection Officer (DPO) Console:** Designated Cloud Current compliance officers can review processing logs, audit consent capture timestamps, and generate compliance reports for the Nigeria Data Protection Commission (NDPC).
- **Cross-Border Transfer Governance:** Data storage jurisdictions (AWS Europe vs. AWS US) are configured based on tenant legal residence, complying with NDPA cross-border transfer adequacy guidelines.

---

## 6. Financial & Revenue Assurance Oversight

1. **Dual-Ledger Reconciliation:** Daily automated reconciliation jobs compare Stripe and Paystack transaction logs against FlowReachAI's internal `payments` and `organisation_usage_ledger` tables. Any discrepancies (> \$0.01 or $\ge$ 100 NGN) trigger an automated alert to Cloud Current finance.
2. **Dunning & Automated Delinquency Handling:**
   - Day 1 (Payment Failed): Automated email notice to tenant billing admin; soft grace period initiated.
   - Day 3: In-app warning banner displayed across workspace.
   - Day 7: Outbound Telegram marketing and lead discovery paused; incoming customer chat preserved.
   - Day 14: Tenant account moved to `suspended` status. Data preserved for 90 days before cold archival.
