# Phase 17: Enterprise Integration Architecture

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Enterprise Integration Ecosystem  
**Target Environment:** AWS Multi-Tenant Cloud  

---

## 1. Architectural Mission & Overview

FlowReach AI Phase 17 establishes an enterprise integration backbone designed to connect heterogeneous business software systems into a unified automation mesh. Organizations can connect their existing CRM, messaging, payment, e-commerce, and project management tools without altering their underlying tech stacks.

```
+-----------------------------------------------------------------------------------+
|                           FLOWREACH AI ENTERPRISE HUB                             |
+-----------------------------------------------------------------------------------+
|  [Integration Hub]  [OAuth PKCE Vault]  [Sync Engine]  [Inbound Webhook Gateway]  |
|  [Agent Tools]      [Governance]       [Usage Meter]  [Developer Partner Portal]  |
+-----------------------------------------------------------------------------------+
                                         |
                       +-----------------+-----------------+
                       |                                   |
                       v                                   v
        +-----------------------------+     +-----------------------------+
        | UNIVERSAL CONNECTOR ADAPTERS|     |   WEBHOOK SIGNATURE ENGINE  |
        | - Salesforce (SOQL/REST)    |     | - Shopify (HMAC-SHA256)     |
        | - HubSpot (CRM Objects)     |     | - Stripe (Timestamped HMAC) |
        | - Shopify (Admin REST)      |     | - Slack (v0 HMAC)           |
        | - Slack / Teams (Messaging) |     | - HubSpot (v3 SHA256)       |
        | - Twilio / SendGrid (Comms) |     | - Meta WhatsApp (SHA256)    |
        | - QuickBooks / Xero (Fin)   |     | - Universal Outbound HMAC   |
        | - Jira / Atlassian (Tasks)  |     +-----------------------------+
        +-----------------------------+
                       |
                       v
+-----------------------------------------------------------------------------------+
|                         EXTERNAL ENTERPRISE ECOSYSTEM                             |
|  Salesforce • HubSpot • Shopify • Slack • WhatsApp • Stripe • QuickBooks • Jira   |
+-----------------------------------------------------------------------------------+
```

---

## 2. Multi-Account Connection Vault

Enterprise organizations often operate multiple accounts for a single provider (e.g. separate regional Gmail accounts, multiple Slack workspaces for different business units, or multiple Shopify storefronts).

The `EnterpriseIntegrationAccount` entity enables:
1. **Multi-Tenancy:** Each connection belongs to an authenticated `organisationId`.
2. **Account Disambiguation:** A unique composite index on `[organisationId, providerKey, accountIdentifier]` guarantees that multiple instances of the same provider can coexist cleanly.
3. **Hardware-Backed Credential Encryption:** The `encryptedCredentials` column stores payloads encrypted using AES-256-GCM.
4. **Independent Lifecycle:** Each account manages its own token expiration, refresh rotation, health metrics, and scopes.

---

## 3. Universal Connector Pattern

Every external application adapter implements the `IIntegrationConnector` interface:

```typescript
export interface IIntegrationConnector {
  readonly providerKey: string;
  testConnection(credentials: Record<string, any>): Promise<IConnectionValidationResult>;
  syncData?(params: ISyncParams): Promise<IConnectorSyncResult>;
  executeAction?(action: string, payload: any, credentials: Record<string, any>): Promise<IConnectorExecutionResult>;
}
```

This pattern ensures that the core application core never directly couples to vendor-specific API structures, rate limits, or error codes.

---

## 4. Zero-Plaintext Security Boundary

- Integration credentials (API keys, OAuth client secrets, access tokens, refresh tokens) are encrypted prior to database insertion via AES-256-GCM.
- In-memory decryption occurs only within secure service execution contexts and is immediately dereferenced after the API call finishes.
- Tokens are never logged or returned across public API response payloads.
