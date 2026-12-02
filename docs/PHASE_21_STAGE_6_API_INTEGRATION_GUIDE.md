# FLOWREACH AI — PHASE 21, STAGE 6
## ENTERPRISE API INTEGRATION & CONNECTOR MANAGEMENT GUIDE
### Third-Party Systems, Authentication Profiles, Parameter Interpolation & Outbound Networking

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 6 of 14 — Advanced Action Adapters, Domain Executors & Enterprise Integration Framework  
**Document Classification:** Enterprise Integration & Developer Guide  
**Revision:** 1.0.0  
**Effective Date:** 2026-11-26  

---

## 1. INTEGRATION ARCHITECTURE OVERVIEW

FlowReach AI's Enterprise Integration Framework connects workflow automations to external SaaS platforms, legacy ERP systems, and internal microservices. The architecture decouples workflow definitions from sensitive credentials through the **Enterprise Connector Model** (Model 289: `EnterpriseWorkflowConnector`).

Workflows reference external systems by an abstract `connectorId`. At runtime:
1. The `EnterpriseWorkflowActionRunnerService` retrieves the connector record scoped to the organization (`organisationId`).
2. The `EnterpriseWorkflowCredentialService` ephemeral-decrypts credentials in memory.
3. The `CustomApiDomainAdapter` validates the destination URL against SSRF rules, injects authorization headers, executes the request over TLS, and sanitizes response logs.

```
+-----------------------------------------------------------------------------------+
|                        Workflow Connector Architecture                             |
+-----------------------------------------------------------------------------------+

   +------------------------+
   | Workflow Step Def      |
   | (references connector) |
   +-----------+------------+
               |
               v
   +------------------------+        +---------------------------+
   | ActionRunnerService    |------->| CredentialService         |
   | (loads connector meta) |        | (AES-256-GCM Decryption)  |
   +-----------+------------+        +-------------+-------------+
               |                                   |
               | Plaintext credentials in-memory   |
               v                                   v
   +-------------------------------------------------------------+
   | CustomApiDomainAdapter                                      |
   |  1. SSRF Validation (rejects RFC 1918 & Cloud Metadata)     |
   |  2. Token / Header Injection                                |
   |  3. Rate Limiter Check (Token Bucket)                       |
   |  4. Outbound HTTPS Dispatch                                 |
   +------------------------------+------------------------------+
                                  |
                                  v
             [ External SaaS / ERP / Webhook Target ]
```

---

## 2. CONNECTOR MANAGEMENT REST APIS

All connector endpoints are authenticated via JWT, require organization tenancy context, and enforce role-based access controls (`org_admin` or `workflow_manager`).

### 2.1 Connector Catalog
- **Endpoint:** `GET /api/v1/enterprise-workflows/connectors/catalog/types`
- **Description:** Returns the catalog of supported connector types, available auth mechanisms, and default configuration templates.

### 2.2 Create Connector
- **Endpoint:** `POST /api/v1/enterprise-workflows/connectors`
- **Request Body:**
  ```json
  {
    "connectorType": "stripe",
    "name": "Production Stripe Payments",
    "description": "Primary payment gateway for EU operations",
    "authType": "API_KEY",
    "credentials": {
      "apiKey": "<STRIPE_RESTRICTED_API_KEY>"
    },
    "baseUrl": "https://api.stripe.com/v1",
    "metadata": {
      "environment": "production",
      "currency": "EUR"
    }
  }
  ```
- **Response:** HTTP 201 Created. Plaintext credentials are automatically encrypted into Model 289. Returned payload includes masked credentials (`apiKey: "rk_l****************WxYz"`).

### 2.3 List Connectors
- **Endpoint:** `GET /api/v1/enterprise-workflows/connectors`
- **Response:** HTTP 200 OK. Returns an array of connectors for the calling organization with all secrets masked.

### 2.4 Get Connector Details
- **Endpoint:** `GET /api/v1/enterprise-workflows/connectors/:id`
- **Response:** HTTP 200 OK. Scoped to `organisationId`. Returns connector metadata with masked credentials.

### 2.5 In-Place Credential Rotation (Zero-Downtime)
- **Endpoint:** `POST /api/v1/enterprise-workflows/connectors/:id/rotate`
- **Description:** Updates the encrypted credential bundle without changing the `connectorId`, preventing breaking changes in active workflows.
- **Request Body:**
  ```json
  {
    "credentials": {
      "apiKey": "<ROTATED_STRIPE_RESTRICTED_API_KEY>"
    }
  }
  ```
- **Response:** HTTP 200 OK. Increments `connectorVersion`, updates `lastTestedAt`, and records an audit log entry in Model 287.

### 2.6 Test Connector
- **Endpoint:** `POST /api/v1/enterprise-workflows/connectors/:id/test`
- **Description:** Dispatches a non-destructive verification ping to the provider's health or identity endpoint.
- **Response:** HTTP 200 OK with `{ "success": true, "latencyMs": 142 }`.

---

## 3. SUPPORTED ENTERPRISE CONNECTORS & CONFIGURATION

### 3.1 Salesforce (`salesforce`)
- **Connector Type:** `salesforce`
- **Authentication Scheme:** `OAUTH2`
- **Base URL:** `https://your-domain.my.salesforce.com/services/data/v58.0`
- **Credential Fields:**
  ```json
  {
    "clientId": "3MVG9l4NxpHBrnO...",
    "clientSecret": "88723645109823...",
    "accessToken": "00D5e0000018...!",
    "refreshToken": "5Aep861qW...",
    "instanceUrl": "https://your-domain.my.salesforce.com",
    "tokenUrl": "https://login.salesforce.com/services/oauth2/token",
    "expiresAt": 1795430400000
  }
  ```
- **Injected Headers:** `Authorization: Bearer <accessToken>`

### 3.2 HubSpot (`hubspot`)
- **Connector Type:** `hubspot`
- **Authentication Scheme:** `BEARER_TOKEN`
- **Base URL:** `https://api.hubapi.com`
- **Credential Fields:**
  ```json
  {
    "token": "pat-na1-89abcd12-34ef-..."
  }
  ```
- **Injected Headers:** `Authorization: Bearer <token>`

### 3.3 Stripe (`stripe`)
- **Connector Type:** `stripe`
- **Authentication Scheme:** `BEARER_TOKEN` or `API_KEY`
- **Base URL:** `https://api.stripe.com/v1`
- **Credential Fields:**
  ```json
  {
    "apiKey": "rk_live_..."
  }
  ```
- **Injected Headers:** `Authorization: Bearer <apiKey>`

### 3.4 SendGrid (`sendgrid`)
- **Connector Type:** `sendgrid`
- **Authentication Scheme:** `BEARER_TOKEN`
- **Base URL:** `https://api.sendgrid.com/v3`
- **Credential Fields:**
  ```json
  {
    "apiKey": "SG.xxxxxxxx.yyyyyyyy"
  }
  ```
- **Injected Headers:** `Authorization: Bearer <apiKey>`

### 3.5 Slack (`slack`)
- **Connector Type:** `slack`
- **Authentication Scheme:** `BEARER_TOKEN`
- **Base URL:** `https://slack.com/api`
- **Credential Fields:**
  ```json
  {
    "token": "xoxb-123456789-abcdef..."
  }
  ```
- **Injected Headers:** `Authorization: Bearer <token>`

### 3.6 Atlassian Jira (`jira`)
- **Connector Type:** `jira`
- **Authentication Scheme:** `BASIC_AUTH`
- **Base URL:** `https://your-domain.atlassian.net/rest/api/3`
- **Credential Fields:**
  ```json
  {
    "username": "devops@company.com",
    "password": "ATATT3xFfGF0..."
  }
  ```
- **Injected Headers:** `Authorization: Basic <base64(username:password)>`

### 3.7 SAP ERP (`sap_erp`)
- **Connector Type:** `sap_erp`
- **Authentication Scheme:** `BASIC_AUTH` or `OAUTH2`
- **Base URL:** `https://my-sap-host.company.com:44300/sap/opu/odata/sap`
- **Credential Fields:**
  ```json
  {
    "username": "COMM_USER",
    "password": "SecurePassword123!"
  }
  ```

### 3.8 Custom REST API (`rest_api`)
- **Connector Type:** `rest_api`
- **Authentication Scheme:** `CUSTOM_HEADER`
- **Credential Fields:**
  ```json
  {
    "headerName": "X-API-KEY",
    "headerValue": "custom_secret_key_value"
  }
  ```

---

## 4. DYNAMIC PARAMETER INTERPOLATION ENGINE

Workflow steps can reference data from triggers, previous step executions, and organization context using the double-curly brace syntax `{{path}}`.

### 4.1 Token Resolution Paths
- **Trigger Payload:** `{{trigger.body.leadId}}`, `{{trigger.body.email}}`
- **Step Outputs:** `{{steps.verifyIdentity.output.data.verified}}`, `{{steps.createOrder.output.data.orderId}}`
- **System & Org Variables:** `{{workflow.organisationId}}`, `{{workflow.executionId}}`

### 4.2 Interpolation in Action Steps
Example step configuration in a workflow:
```json
{
  "stepKey": "dispatchWelcomeEmail",
  "domain": "marketing",
  "action": "send_email",
  "parameters": {
    "to": "{{trigger.body.email}}",
    "subject": "Welcome to FlowReach AI, {{trigger.body.firstName}}!",
    "body": "Your account has been created. Contact ID: {{steps.createContact.output.data.contactId}}"
  }
}
```
During execution, `EnterpriseWorkflowActionRunnerService` replaces all placeholders with resolved values before dispatching to the domain adapter.

---

## 5. NETWORK SECURITY & SSRF POLICIES

To prevent Server-Side Request Forgery attacks, `CustomApiDomainAdapter` performs hostname resolution and validates the target IP against prohibited ranges:
- **Disallowed Destinations:**
  - `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`
  - `127.0.0.0/8`, `localhost`, `::1`
  - `169.254.169.254`, `metadata.google.internal`
- If an action attempts to contact a disallowed IP, the execution is blocked immediately with error `SSRF_DETECTED`.

---

## 6. RATE LIMITING & BACKOFF CONFIGURATION

Each connector and domain adapter is protected by a sliding-window token bucket:
- **Default Action Rate Limits:**
  - `crm`: 60 requests per minute
  - `marketing.send_email`: 300 requests per minute
  - `finance`: 30 requests per minute
  - `custom_api`: 120 requests per minute
- When rate limits are exceeded, the engine returns `ACTION_ERROR_CODE.RATE_LIMITED` (`retryable: true`). The workflow execution engine applies exponential backoff with jitter before retrying.
