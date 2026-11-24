# Phase 17: Public API Reference & Integration Endpoints

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**API Prefix:** `/api/v1/integrations`  
**Authentication:** Bearer JWT or API Key (`Authorization: Bearer fr_live_...`)  

---

## 1. Authentication & Security Headers

All protected integration endpoints require valid authentication and tenant context:
```http
Authorization: Bearer <JWT_OR_API_KEY>
X-Organisation-Id: org-cloudcurrent-01
Content-Type: application/json
```

---

## 2. Integration Endpoints Catalog

### 2.1 Catalog & Discovery
- `GET /api/v1/integrations/catalog`: Returns all 9 categories and supported provider catalog items.

### 2.2 Connected Account Management
- `GET /api/v1/integrations/accounts`: Lists all connected third-party accounts for the active organisation with real-time health metrics.
- `POST /api/v1/integrations/accounts`: Connects an application with encrypted credentials.
- `GET /api/v1/integrations/accounts/:id`: Retrieves connection details and configuration metadata.
- `DELETE /api/v1/integrations/accounts/:id`: Revokes connection and permanently erases stored credentials.
- `POST /api/v1/integrations/accounts/:id/health`: Executes active ping against external provider and returns latency.

### 2.3 Data Synchronisation
- `POST /api/v1/integrations/accounts/:id/sync`: Triggers on-demand synchronization for an entity type (`lead`, `contact`, `order`, `opportunity`) with specified conflict resolution policy.

### 2.4 OAuth 2.0 PKCE Helpers
- `GET /api/v1/integrations/oauth/pkce`: Generates `code_verifier`, `code_challenge`, and `state`.
- `POST /api/v1/integrations/oauth/exchange`: Exchanges third-party authorization code for access and refresh tokens.

### 2.5 Inbound Webhooks
- `POST /api/v1/integrations/webhooks/inbound/:provider`: Ingests and cryptographically verifies inbound webhooks (Shopify, Stripe, Slack, HubSpot, Meta).

### 2.6 AI Integration Assistant
- `POST /api/v1/integrations/assistant/session`: Initiates an interactive configuration session.
- `POST /api/v1/integrations/assistant/message`: Sends user inquiry and receives guided setup recommendations.

### 2.7 AI Agent Third-Party Actions
- `POST /api/v1/integrations/agent/execute`: Dispatches an authorized action on behalf of an autonomous agent.
- `GET /api/v1/integrations/agent/actions`: Returns audit log of agent third-party executions.

### 2.8 Governance & Usage
- `GET /api/v1/integrations/governance/policy`: Retrieves organisation allowlist and rotation policies.
- `PUT /api/v1/integrations/governance/policy`: Updates governance policy.
- `POST /api/v1/integrations/governance/approvals`: Submits connection approval request.
- `PUT /api/v1/integrations/governance/approvals/:id`: Reviews employee connection request.
- `GET /api/v1/integrations/usage/summary`: Returns 30-day metered operation counts and bytes processed.
