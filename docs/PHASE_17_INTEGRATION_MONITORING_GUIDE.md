# FlowReach AI — Phase 17: Enterprise Integration Monitoring, Health Telemetry & Incident Response Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 17 — Enterprise Integration Ecosystem  
**Target Infrastructure:** AWS / Hybrid Multi-Cloud  
**Document Reference:** `docs/PHASE_17_INTEGRATION_MONITORING_GUIDE.md`  

---

## 1. Executive Overview

In a multi-tenant enterprise automation platform, third-party integrations represent external dependencies subject to transient outages, rate limit throttles, breaking schema changes, token revocations, and network latency spikes.

FlowReach AI Phase 17 introduces a real-time, proactive **Integration Telemetry and Health Monitoring Engine**. Rather than failing silently or causing cascading pipeline failures, every connected enterprise account is monitored continuously through active synthetic pings, passive telemetry harvest during operational calls, automated circuit-breaking, and multi-tier incident escalation.

---

## 2. Health Monitoring Architecture

The following diagram illustrates the lifecycle of integration telemetry collection, anomaly detection, and automated recovery:

```mermaid
flowchart TD
    A["Active Integrations Vault<br/>(Prisma Model 201)"] --> B["Health Telemetry Engine<br/>(EnterpriseIntegrationHubService)"]
    
    subgraph Proactive & Passive Probing
        B --> C["Synthetic Health Check Ping<br/>(Provider API /me, /status, /v1/org)"]
        B --> D["Passive Operational Metrics<br/>(Latency, Status Code, Token Expiry)"]
    end
    
    C --> E["Record Telemetry<br/>(IntegrationHealthMetric - Model 202)"]
    D --> E
    
    subgraph Threshold & Circuit Breaker Evaluation
        E --> F{"Failure Count >= 3<br/>or Latency > 5000ms?"}
        F -- "No (Healthy)" --> G["Status: ACTIVE / HEALTHY<br/>Reset Consecutive Failures"]
        F -- "Yes (Degraded/Error)" --> H["Status: DEGRADED / DISCONNECTED<br/>Open Circuit Breaker"]
    end
    
    H --> I["Alert Escalation Pipeline"]
    I --> J["In-App Alert Center<br/>(Tenant Admin Notification)"]
    I --> K["Email & SMS Dispatch<br/>(Security & Ops Contacts)"]
    I --> L["Automatic Token Refresh Triage<br/>(OAuthClientManagerService)"]
```

---

## 3. Telemetry Schema & Storage (`IntegrationHealthMetric`)

Telemetry is captured in `IntegrationHealthMetric` (Model 202) partitioned by `tenantId` and `accountId`:

```prisma
model IntegrationHealthMetric {
  id              String   @id @default(uuid())
  tenantId        String
  accountId       String
  account         EnterpriseIntegrationAccount @relation(fields: [accountId], references: [id], onDelete: Cascade)
  status          String   // 'HEALTHY', 'DEGRADED', 'UNREACHABLE', 'RATE_LIMITED'
  latencyMs       Int
  statusCode      Int?
  endpointChecked String?
  errorMessage    String?
  checkedAt       DateTime @default(now())

  @@index([tenantId, accountId])
  @@index([checkedAt])
}
```

### Health Status State Machine

| Status | Definition | Threshold / Trigger | System Action |
| :--- | :--- | :--- | :--- |
| **`HEALTHY`** | Full two-way operational capability | Ping latency < 1,500ms, HTTP 2xx returned | Normal workflow execution enabled |
| **`DEGRADED`** | Elevated latency or intermittent throttles | Latency between 1,500ms and 5,000ms or HTTP 429 encountered | Backoff queue dispatch, throttle AI agent requests |
| **`RATE_LIMITED`** | Upstream provider quota exhaustion | HTTP 429 with `Retry-After` header | Pause sync jobs until specified cooldown timestamp |
| **`UNREACHABLE`** | Complete network failure or upstream 5xx | Socket timeout (>5,000ms) or HTTP 500/502/503 | Open circuit breaker; queue outbound webhooks |
| **`DISCONNECTED`** | Credential invalidation or permission revocation | HTTP 401 Unauthorized / HTTP 403 Forbidden | Mark account disconnected; prompt tenant admin to re-authenticate |

---

## 4. Latency Monitoring & Outage Detection

### 4.1 Synthetic Ping Workflows
- **Execution Frequency:** Every 15 minutes for standard tier tenants; every 5 minutes for enterprise tier tenants.
- **Lightweight Endpoints:**
  - *Salesforce:* `/services/data/v58.0/sobjects/Contact/describe` (cached metadata endpoint)
  - *Shopify:* `/admin/api/2024-01/shop.json`
  - *HubSpot:* `/crm/v3/info`
  - *Slack:* `https://slack.com/api/auth.test`
  - *Jira:* `/rest/api/3/myself`
  - *QuickBooks Online:* `/v3/company/<id>/companyinfo/<id>`

### 4.2 Passive Telemetry Ingestion
Every sync event, outbound webhook delivery, or AI tool action automatically pipes execution metadata (response duration, status codes, payload bytes) into the health collector without incurring extra API roundtrips.

---

## 5. Circuit Breaker Specification

To protect external API rate limits and avoid cascading latency bottlenecks inside FlowReach AI:

```typescript
export class IntegrationCircuitBreaker {
  private failureThreshold = 5;
  private recoveryTimeoutMs = 60000; // 1 minute cooldown

  // States: CLOSED (Normal), OPEN (Failing - Fast Fail), HALF_OPEN (Trialing recovery)
  public async executeWithBreaker<T>(accountId: string, operation: () => Promise<T>): Promise<T> {
    const state = await this.getBreakerState(accountId);
    if (state === 'OPEN') {
      throw new HttpException(
        'Circuit breaker OPEN: Provider is currently experiencing an outage. Execution halted.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    try {
      const result = await operation();
      await this.recordSuccess(accountId);
      return result;
    } catch (error) {
      await this.recordFailure(accountId, error);
      throw error;
    }
  }
}
```

---

## 6. Automated Alert Escalation Matrix

When an integration transitions out of `HEALTHY`, FlowReach AI dispatches alerts based on tenant tier and error severity:

```
+-----------------------------------------------------------------------------------+
| Severity Level | Trigger Condition              | Alert Channels   | SLA Target   |
+----------------+--------------------------------+------------------+--------------+
| P1 - CRITICAL  | Core CRM/Billing Disconnected  | SMS + In-App +   | < 5 Minutes  |
|                | (OAuth Token Revoked)          | Email + Webhook  |              |
+----------------+--------------------------------+------------------+--------------+
| P2 - HIGH      | Rate Limited (HTTP 429)        | In-App Banner +  | < 15 Minutes |
|                | Sustained for > 15 minutes     | Email Digest     |              |
+----------------+--------------------------------+------------------+--------------+
| P3 - MEDIUM    | Average Latency > 3,500ms      | In-App Health    | Next Hourly  |
|                | across 10 consecutive calls    | Dashboard Status | Report       |
+----------------+--------------------------------+------------------+--------------+
```

---

## 7. Operational Runbook: Diagnosing & Resolving Outages

### Scenario A: OAuth Token Revocation (HTTP 401)
1. Inbound sync and AI tools receive `401 Unauthorized`.
2. `OAuthClientManagerService.refreshToken()` is triggered automatically.
3. If refresh token is expired or revoked:
   - Account state transitions to `ERROR`.
   - Error code set to `AUTH_TOKEN_REVOKED`.
   - Alert sent to tenant administrator with direct deep link: `https://app.flowreach.ai/integrations?action=reconnect&accountId=<id>`.
   - All pending outbound sync jobs for that account are paused (not dropped).

### Scenario B: Upstream Provider Downtime (HTTP 502/503)
1. Synthetic pings fail 3 times consecutively.
2. Account status marked `UNREACHABLE`.
3. Outbound webhook jobs enter exponential backoff retry queue (`BullMQ` with jitter: $2^n \times 1000\text{ ms}$).
4. Once synthetic pings succeed, circuit breaker transitions to `HALF_OPEN`, verifies 3 successful requests, and resumes normal processing.

---

## 8. Summary Checklist for Integration Health
- [x] Continuous 15-minute synthetic health pings.
- [x] Millisecond-precision latency tracking (`latencyMs`).
- [x] Exponential backoff queueing for upstream throttles (`429`).
- [x] Automatic OAuth 2.0 PKCE refresh token rotation before expiry.
- [x] Circuit breaker to prevent tenant thread pool exhaustion.
- [x] Comprehensive telemetry logs exportable to CloudWatch / Datadog.
