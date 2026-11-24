# Phase 17: Enterprise Integration Hub User Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Enterprise Integration Hub (`EnterpriseIntegrationHubService`)  
**Web Console:** `apps/web/src/pages/EnterpriseIntegrationsPage.tsx` (`/integrations`)  

---

## 1. Integration Hub Overview

The Enterprise Integration Hub provides a single pane of glass for discovering, connecting, monitoring, and governing all external third-party software applications across an organization.

Key features:
1. **Catalog & Discovery:** Browse integrations across 9 enterprise categories.
2. **Multi-Account Vault:** Connect multiple instances of the same provider with independent credential sets.
3. **Automated Health Monitoring:** Real-time health status, P95 latency, and failure alarms.
4. **Instant Action Execution:** Trigger bi-directional synchronisations, run health pings, or disconnect connections with one click.

---

## 2. Connecting an Application

To connect a new external application:
1. Navigate to **Integration Directory** (`/integrations`) from the sidebar.
2. Select the **Marketplace** tab and locate the desired provider.
3. Click **Connect**.
4. In the connection modal:
   - Provide an **Account Display Name** (e.g. "North America Sales CRM").
   - Specify an **Account Identifier** (e.g. `sales-na`).
   - For API-key providers, enter your encrypted secret token.
   - For OAuth providers, click **Authorize with [Provider]** to complete the official OAuth 2.0 PKCE consent screen.
5. FlowReach AI validates the credentials against the provider API before committing the connection.

---

## 3. Multi-Account Management

FlowReach AI supports connecting multiple accounts for the same provider:
- **Use Case:** An enterprise with multiple Slack workspaces (e.g. `#hq-internal` and `#customer-community`) or multiple regional Shopify stores (e.g. `store-us` and `store-eu`).
- Each account maintains its own health metric record in `integration_health_metrics`, allowing granular isolation if one account's credentials expire.

---

## 4. Disconnecting & Revoking Access

When an account is disconnected:
1. The connection status updates to `revoked`.
2. Encrypted credentials are immediately erased from the database vault.
3. Associated webhooks are unregistered from the provider API.
4. An audit event is committed to the governance ledger.
