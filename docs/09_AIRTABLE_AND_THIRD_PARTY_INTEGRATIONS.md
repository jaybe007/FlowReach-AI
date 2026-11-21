# FlowReachAI - Airtable & Third-Party Integration Architecture

**Document Reference:** CC-INT-009  
**Project Owner:** Cloud Current International Limited  
**Key Connectors:** Airtable REST API / Webhooks, Google Sheets, WhatsApp Cloud API, Amazon SES  
**Status:** Approved for Architectural Baseline  

---

## 1. Airtable Integration Architectural Overview

Airtable is the primary external system of record for many B2B agencies and growth teams. FlowReachAI provides a robust, enterprise-grade, bi-directional sync engine that respects Airtable's strict API limitations while guaranteeing zero data loss.

```mermaid
flowchart LR
    subgraph FlowReach["FlowReachAI SaaS Platform"]
        CRM[Leads & CRM Core]
        SyncWorker[BullMQ Airtable Sync Worker<br/>(Rate Limited: 4.5 req/sec)]
        WebhookReceiver[Inbound Webhook Listener]
    end

    subgraph Security["KMS Envelope Encryption"]
        KMS[AWS KMS]
    end

    subgraph Airtable["Airtable Platform"]
        AT_API[Airtable REST API v0]
        AT_Hooks[Airtable Enterprise Webhooks]
        AT_Base[(Airtable Base & Tables)]
    end

    %% Outbound
    CRM -->|Lead Created / Stage Changed| SyncWorker
    SyncWorker <-->|Decrypt PAT / Token| KMS
    SyncWorker -->|Throttled Batch POST/PATCH| AT_API
    AT_API --> AT_Base

    %% Inbound
    AT_Base --> AT_Hooks
    AT_Hooks -->|Payload with Changed Cells| WebhookReceiver
    WebhookReceiver -->|Update Record| CRM
```

---

## 2. Dynamic Schema Introspection & Visual Mapping

1. **Introspection Pipeline:** When a user connects their Airtable account, FlowReachAI queries the Airtable Metadata API (`/v0/meta/bases`, `/v0/meta/bases/{baseId}/tables`).
2. **Schema Cache:** The retrieved base schema (tables, field IDs, field names, and field types such as `singleLineText`, `email`, `singleSelect`, `phone`) is cached in Redis with a 1-hour TTL.
3. **Visual Mapping Engine:** In the React dashboard, users map FlowReach standard and custom fields to target Airtable columns with real-time type compatibility validation (e.g. preventing mapping a text field into an Airtable number column).

### 2.1 Sample Mapping Configuration Schema
```json
{
  "connectionId": "at-conn-9812-48a9",
  "baseId": "app8912JkaL89",
  "tableId": "tbl9011JkL12",
  "syncDirection": "bi_directional",
  "conflictResolution": "latest_wins",
  "mappings": [
    { "flowreachField": "business_name", "airtableFieldId": "fldBizName", "isIdentifier": true },
    { "flowreachField": "phone_e164", "airtableFieldId": "fldPhone", "isIdentifier": true },
    { "flowreachField": "email", "airtableFieldId": "fldEmail", "isIdentifier": false },
    { "flowreachField": "stage", "airtableFieldId": "fldPipelineStage", "isIdentifier": false },
    { "flowreachField": "lead_score", "airtableFieldId": "fldLeadScore", "isIdentifier": false }
  ]
}
```

---

## 3. Rate Limit Management & BullMQ Backoff Strategy

Airtable strictly enforces a rate limit of **5 requests per second per base**. If this limit is exceeded, Airtable returns `HTTP 429 Too Many Requests` and locks the integration for 30 seconds.

### 3.1 Rate-Limiting Implementation
1. **BullMQ Token Bucket Limiter:**
   - Worker concurrency is strictly throttled to **4 requests per second per base** (leaving a 20% safety margin).
   - Redis key `airtable:limiter:{baseId}` coordinates requests across multiple worker instances.
2. **Batch Operations (Up to 10 Records):**
   - Outbound updates are batched into Airtable's 10-record multi-record write endpoint (`PATCH /v0/{baseId}/{tableId}`), increasing throughput from 5 records/sec to **50 records/sec** within official limits.
3. **Exponential Backoff with Jitter:**
   - If a 429 response is received, the BullMQ job automatically retries with exponential backoff (`delay = 2^attempt * 1000ms + random_jitter`), pausing the queue for the designated base.

---

## 4. Conflict Resolution Protocol

When a record is modified simultaneously in FlowReachAI and Airtable, the system evaluates the tenant's chosen conflict policy:

| Policy | Execution Logic |
|---|---|
| **FlowReach Wins** | Changes originating in FlowReachAI always overwrite Airtable fields. Inbound Airtable updates are ignored for conflicting fields. |
| **Airtable Wins** | Airtable is designated the master source of truth. Updates from Airtable overwrite local FlowReach lead fields. |
| **Latest Timestamp Wins (Default)** | The system compares `leads.updated_at` against Airtable's `lastModifiedTime`. The update with the newer ISO timestamp is accepted. |

---

## 5. Additional Third-Party Integrations

### 5.1 Google Sheets Connector
- Integrates via official Google Drive & Sheets API (OAuth 2.0).
- Appends newly discovered or converted leads into a designated Google Spreadsheet in real time.
- Batched write queue to respect Google Sheets' 60 requests per minute per user quota.

### 5.2 Email Delivery Services (Amazon SES / SendGrid)
- Multi-provider adapter pattern for transactional email delivery.
- Supports tenant custom SMTP / SES credentials or FlowReach managed delivery with DKIM, SPF, and DMARC enforcement.

### 5.3 WhatsApp Business Platform (Roadmap Phase 2)
- Architecture pre-wired for Meta WhatsApp Business Cloud API.
- Reuses the identical AI Engine and conversational state machine as the Telegram bot module, routing incoming messages from WhatsApp Cloud Webhooks through the same BullMQ ingestion pipeline.
