# FlowReach AI – Phase 12 Architecture Guide
## Enterprise Integration Architecture, Framework, and Connector Lifecycle

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  
**Architecture:** Modular Monolith with Asynchronous Workers  

---

## 1. Architectural Overview

FlowReach AI's integration platform is designed as an enterprise extensible subsystem integrated cleanly into the NestJS modular monolith. It provides seamless connectivity between FlowReach AI domain models (Leads, Deals, Opportunities, Contacts, Support Tickets, Communications) and external enterprise ecosystems (CRMs, communication hubs, calendaring services, and custom enterprise tools).

```
+---------------------------------------------------------------------------------------+
|                                    FLOWREACH AI PLATFORM                              |
|                                                                                       |
|  +------------------------+    +-----------------------+    +-----------------------+ |
|  |     Open API v1        |    |    OAuth 2.0 Server   |    |   Developer Portal    | |
|  |   (/api/v1/resources)  |    |     (/oauth/*)        |    |   (/api/developers/*) | |
|  +-----------+------------+    +-----------+-----------+    +-----------+-----------+ |
|              |                             |                            |             |
|              +-----------------------------+----------------------------+             |
|                                            |                                          |
|                               +------------v------------+                             |
|                               |     Security Boundary   |                             |
|                               |  OpenApiAuth / Scopes   |                             |
|                               +------------+------------+                             |
|                                            |                                          |
|         +----------------------------------+----------------------------------+       |
|         |                                  |                                  |       |
|  +------v------+                    +------v------+                    +------v------+ |
|  |  Connector  |                    | Sync Engine |                    | Webhook     | |
|  |  Registry   |                    | (Field Map) |                    | Engine      | |
|  +------+------+                    +------+------+                    +------+------+ |
|         |                                  |                                  |       |
|  +------v----------------------------------v----------------------------------v------+ |
|  |                        PostgreSQL Relational Storage (Models 135-150)             | |
|  +------------------------------------------------------------------------------------+ |
+---------------------------------------------------------------------------------------+
        |                                                                      |
        | HTTP/REST Outbound                                                   | Outbox Event
        v                                                                      v
+-------------------------------+                                      +----------------+
| External Third-Party APIs     |                                      | Redis / BullMQ |
| (HubSpot, Slack, Google)      |                                      | Delivery Queue |
+-------------------------------+                                      +-------+--------+
                                                                               |
                                                                               v
                                                                       +----------------+
                                                                       | Asynchronous   |
                                                                       | Webhook Worker |
                                                                       +-------+--------+
                                                                               | HMAC-SHA256
                                                                               v
                                                                       +----------------+
                                                                       | External       |
                                                                       | Webhook Target |
                                                                       +----------------+
```

---

## 2. Connector Interface Architecture

Every external integration connector adheres strictly to the canonical `IIntegrationConnector` interface:

```typescript
export interface IIntegrationConnector {
  readonly providerKey: string;
  readonly name: string;
  testConnection(credentials: Record<string, any>): Promise<IConnectorExecutionResult>;
  syncInbound?(credentials: Record<string, any>, options?: any): Promise<IConnectorSyncResult>;
  syncOutbound?(credentials: Record<string, any>, payload: any): Promise<IConnectorExecutionResult>;
  executeAction?(action: string, credentials: Record<string, any>, params: any): Promise<IConnectorExecutionResult>;
}
```

### Connector Responsibilities:
1. **`providerKey`**: Unique identifier (e.g., `'hubspot'`, `'slack'`, `'google_workspace'`).
2. **`testConnection`**: Live health validation without side-effects, verifying that stored API tokens or OAuth credentials remain active and have sufficient privileges.
3. **`syncInbound`**: Reads external delta changes, transforms external schemas into FlowReach entity definitions, and commits records using transactional isolation.
4. **`syncOutbound`**: Pushes FlowReach internal updates into external systems, mapping identifiers and reporting synchronization errors.
5. **`executeAction`**: Executes ad-hoc commands such as sending a Slack message, booking a Google Calendar meeting, or sending an email.

---

## 3. Credential Vaulting and Encryption

To ensure absolute confidentiality and zero plaintext persistence:
- All sensitive third-party OAuth access tokens, refresh tokens, and webhook secrets are encrypted symmetrically at rest using **AES-256-GCM**.
- Each cipher output is stored with its unique initialization vector (IV) and authentication tag:
  `{iv_hex}:{auth_tag_hex}:{ciphertext_hex}`
- Plaintext secrets are decrypted in-memory only during the lifespan of an outbound network request and immediately discarded from the scope.

---

## 4. SSRF Defense-in-Depth Layer

Outbound network interactions (webhooks, custom connectors) pass through an active pre-flight validator:
1. Destination URLs must strictly employ `https:` (or `http:` in development).
2. Hostnames are resolved synchronously to IPv4/IPv6 addresses via DNS.
3. Private and non-routable IP blocks are rejected before any TCP socket connection is initiated:
   - Loopback: `127.0.0.0/8`, `::1`
   - RFC 1918 Private: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`
   - Link-Local & Cloud Metadata: `169.254.0.0/16` (`169.254.169.254`)
   - Internal VPC hostnames: `localhost`, `*.internal`, `instance-data`

---

## 5. Event-Driven Outbound Architecture

When domain actions occur within FlowReach AI (such as lead capture, deal stage changes, or ticket creation):
1. The domain service writes an event to `IntegrationEventOutbox` within the local database transaction.
2. The `WebhookManagementService` matches active tenant subscriptions and generates `IntegrationWebhookDelivery` records.
3. Asynchronous BullMQ background worker queues the delivery jobs.
4. The worker computes HMAC-SHA256 signatures using the endpoint's vaulted secret and performs the HTTP POST with a 10-second timeout.
5. In case of transient network failure (5xx or connection timeout), exponential backoff retries are executed up to 5 times before transitioning to the Dead-Letter Queue (DLQ).
