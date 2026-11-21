# FlowReachAI - API Architecture & Endpoint Specification

**Document Reference:** CC-API-004  
**Project Owner:** Cloud Current International Limited  
**API Version:** v1 (`/api/v1`)  
**Standard:** RESTful JSON / OpenAPI 3.0  
**Status:** Approved for Architectural Baseline  

---

## 1. REST API Design Standards

### 1.1 URI Conventions & Versioning
- **Base URI:** `https://api.flowreach.ai/api/v1`
- **URI Casing:** Kebab-case for endpoints (e.g., `/lead-discovery`, `/telegram-bots`).
- **Resource Naming:** Plural nouns for resource collections (e.g., `/leads`, `/workflows`).
- **Idempotency:** All state-modifying mutating POST/PUT requests accept an `Idempotency-Key: <UUID>` header cached in Redis for 24 hours.

### 1.2 Global Response Envelope
All API responses adhere to a standardized JSON envelope:

#### Successful Response:
```json
{
  "success": true,
  "statusCode": 200,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 25,
    "totalItems": 1420,
    "totalPages": 57
  },
  "timestamp": "2026-11-21T14:30:00.000Z"
}
```

#### Error Response:
```json
{
  "success": false,
  "statusCode": 422,
  "error": "UnprocessableEntity",
  "message": "Validation failed for one or more fields",
  "details": [
    {
      "field": "phone_raw",
      "issue": "Invalid international E.164 phone number format"
    }
  ],
  "traceId": "req-9c4b821a-5f33-4f10-9112",
  "timestamp": "2026-11-21T14:30:00.000Z"
}
```

---

## 2. Authentication & Tenant Resolution Middleware Flow

```mermaid
flowchart TD
    Req[Incoming HTTP Request] --> RateCheck{Redis Rate Limiter}
    RateCheck -- Limit Exceeded --> E429[429 Too Many Requests]
    RateCheck -- OK --> TokenCheck{Extract Bearer JWT}
    TokenCheck -- Missing / Invalid --> E401[401 Unauthorized]
    TokenCheck -- Valid JWT --> TenantResolver[Resolve Tenant Context]
    TenantResolver --> ScopeCheck{User belongs to Tenant?}
    ScopeCheck -- No --> E403[403 Forbidden]
    ScopeCheck -- Yes --> RbacCheck{Has Required Permission?}
    RbacCheck -- No --> E403
    RbacCheck -- Yes --> Handler[Execute NestJS Controller Action]
```

1. **JWT Header:** `Authorization: Bearer <JWT_ACCESS_TOKEN>`
2. **Tenant Header:** `X-Tenant-Slug: <org-slug>` (or resolved automatically from user's active organization claims).
3. **Internal Context Injection:** `@CurrentTenant()` decorator injects strongly typed `TenantContext { organisationId, planCode, limits }` into request handlers.

---

## 3. Comprehensive Module API Endpoint Matrix

### 3.1 Module 1: Authentication & User Management

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Register new organization & owner user | Public |
| `POST` | `/api/v1/auth/login` | Authenticate user & return JWT + Refresh Cookie | Public |
| `POST` | `/api/v1/auth/refresh` | Rotate access token using HTTP-only cookie | Public |
| `POST` | `/api/v1/auth/logout` | Revoke session and invalidate refresh token | Authenticated |
| `POST` | `/api/v1/auth/mfa/setup` | Generate TOTP QR code & setup secret | Authenticated |
| `POST` | `/api/v1/auth/mfa/verify` | Verify TOTP code and enable 2FA | Authenticated |
| `GET`  | `/api/v1/users/me` | Fetch active user profile, tenant & permissions | Authenticated |
| `GET`  | `/api/v1/users` | List tenant team members | `users:read` |
| `POST` | `/api/v1/users/invite` | Send email invitation to new team member | `users:write` |
| `PATCH`| `/api/v1/users/:id/role`| Update user role assignment | `users:manage` |

### 3.2 Module 2: Organisation & RBAC Management

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `GET`  | `/api/v1/organisations/current` | Get organization details, limits & usage | `org:read` |
| `PATCH`| `/api/v1/organisations/current` | Update organization settings & branding | `org:write` |
| `GET`  | `/api/v1/roles` | List all predefined and custom roles | `roles:read` |
| `POST` | `/api/v1/roles` | Create custom tenant role with permissions | `roles:write` |
| `GET`  | `/api/v1/permissions` | List available platform permissions | `roles:read` |

### 3.3 Module 3: Telegram Bot Management & Webhooks

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `GET`  | `/api/v1/telegram/bots` | List connected Telegram bots for tenant | `bots:read` |
| `POST` | `/api/v1/telegram/bots` | Connect new bot (validates token with BotFather) | `bots:write` |
| `GET`  | `/api/v1/telegram/bots/:id` | Get bot metadata, status and webhook health | `bots:read` |
| `PATCH`| `/api/v1/telegram/bots/:id` | Update bot mode, system prompt, welcome text | `bots:write` |
| `DELETE`| `/api/v1/telegram/bots/:id` | Disconnect bot and delete Telegram webhook | `bots:manage` |
| `POST` | `/api/v1/webhooks/telegram/:botId` | Public Telegram Webhook Endpoint | Valid Secret Token Header |
| `GET`  | `/api/v1/telegram/conversations` | List conversation threads with filter/search | `conversations:read` |
| `GET`  | `/api/v1/telegram/conversations/:id/messages` | Get message history for chat | `conversations:read` |
| `POST` | `/api/v1/telegram/conversations/:id/messages` | Send human-agent reply to Telegram chat | `conversations:write` |
| `POST` | `/api/v1/telegram/conversations/:id/handoff` | Switch conversation mode (bot <-> human) | `conversations:manage` |

### 3.4 Module 4: AI Intelligence Engine

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `POST` | `/api/v1/ai/test-prompt` | Test AI persona against sample query | `ai:test` |
| `GET`  | `/api/v1/ai/tools` | List registered AI function calling tools | `ai:read` |
| `PATCH`| `/api/v1/ai/tools/:toolName` | Toggle tool availability for tenant bot | `ai:manage` |
| `GET`  | `/api/v1/ai/usage` | Get real-time AI token consumption & quota | `ai:read` |

### 3.5 Module 5: Business Discovery and Lead Generation

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `POST` | `/api/v1/discovery/search` | Launch new geographic/category business search | `discovery:write` |
| `GET`  | `/api/v1/discovery/searches` | List historical search batches & status | `discovery:read` |
| `GET`  | `/api/v1/discovery/searches/:id` | Get status and results of search job | `discovery:read` |
| `POST` | `/api/v1/discovery/searches/:id/import`| Bulk import discovered businesses to CRM | `leads:write` |

### 3.6 Module 6: CRM and Lead Management

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `GET`  | `/api/v1/crm/leads` | Search, filter, paginate leads | `leads:read` |
| `POST` | `/api/v1/crm/leads` | Create manual lead record | `leads:write` |
| `GET`  | `/api/v1/crm/leads/:id` | Get full 360-degree lead profile | `leads:read` |
| `PATCH`| `/api/v1/crm/leads/:id` | Update lead details, stage, or custom fields | `leads:write` |
| `DELETE`| `/api/v1/crm/leads/:id` | Soft-delete lead record | `leads:delete` |
| `POST` | `/api/v1/crm/leads/:id/notes` | Add note to lead record | `leads:write` |
| `POST` | `/api/v1/crm/leads/:id/assign` | Assign lead to team member | `leads:assign` |
| `GET`  | `/api/v1/crm/follow-ups` | List scheduled follow-ups and due tasks | `leads:read` |
| `POST` | `/api/v1/crm/follow-ups` | Schedule new follow-up reminder | `leads:write` |
| `POST` | `/api/v1/crm/leads/export` | Request CSV export of filtered leads | `leads:export` |

### 3.7 Module 7: Airtable Integration

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `POST` | `/api/v1/integrations/airtable/connect` | Connect PAT or initiate OAuth | `integrations:manage` |
| `GET`  | `/api/v1/integrations/airtable/bases` | List available bases from Airtable account | `integrations:read` |
| `GET`  | `/api/v1/integrations/airtable/bases/:id/tables`| List tables and columns for base | `integrations:read` |
| `POST` | `/api/v1/integrations/airtable/mappings` | Save table mapping & sync configuration | `integrations:manage` |
| `POST` | `/api/v1/integrations/airtable/sync-now` | Trigger immediate delta sync job | `integrations:manage` |

### 3.8 Module 8: Workflow Automation Engine

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `GET`  | `/api/v1/workflows` | List configured automated workflows | `workflows:read` |
| `POST` | `/api/v1/workflows` | Create new visual workflow pipeline | `workflows:write` |
| `GET`  | `/api/v1/workflows/:id` | Get workflow graph definition and steps | `workflows:read` |
| `PATCH`| `/api/v1/workflows/:id` | Update workflow nodes, triggers, or active state | `workflows:write` |
| `DELETE`| `/api/v1/workflows/:id` | Delete workflow | `workflows:delete` |
| `GET`  | `/api/v1/workflows/:id/executions`| Get audit log of workflow runs & status | `workflows:read` |

### 3.9 Module 9: Subscriptions and Billing

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `GET`  | `/api/v1/billing/plans` | List publicly available subscription plans | Public / Auth |
| `GET`  | `/api/v1/billing/subscription` | Get tenant's current plan, period & status | `billing:read` |
| `POST` | `/api/v1/billing/create-checkout` | Initialize Stripe or Paystack checkout session | `billing:manage` |
| `POST` | `/api/v1/billing/customer-portal` | Get Stripe billing customer portal link | `billing:manage` |
| `GET`  | `/api/v1/billing/invoices` | List invoices and download receipt URLs | `billing:read` |
| `POST` | `/api/v1/webhooks/stripe` | Stripe billing webhook listener | Stripe Signature Header |
| `POST` | `/api/v1/webhooks/paystack` | Paystack billing webhook listener | Paystack Signature Header |

### 3.10 Module 10: Analytics and Reporting

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `GET`  | `/api/v1/analytics/overview` | KPI summary cards (leads, conv rate, chats) | `analytics:read` |
| `GET`  | `/api/v1/analytics/funnel` | Conversion funnel stage velocity report | `analytics:read` |
| `GET`  | `/api/v1/analytics/geographic` | Lead volume by country and city map | `analytics:read` |
| `GET`  | `/api/v1/analytics/bot-performance` | Bot response times, handoff rates, sentiment | `analytics:read` |

### 3.11 Module 11: Security & Audit Management

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `GET`  | `/api/v1/security/audit-logs` | Query tenant security audit logs | `audit:read` |
| `POST` | `/api/v1/security/dsar-export` | Initiate GDPR/NDPA customer data package export | `security:manage` |
| `POST` | `/api/v1/security/suppression-list` | Add phone or email to global DNC list | `leads:manage` |

### 3.12 Module 12: Super Administrator Control Centre (Cloud Current Internal)

| Method | Endpoint | Description | Permissions Required |
|---|---|---|---|
| `GET`  | `/api/v1/super-admin/overview` | Platform-wide MRR, active tenants, API load | `superadmin:all` |
| `GET`  | `/api/v1/super-admin/tenants` | Master list of all tenants across platform | `superadmin:all` |
| `POST` | `/api/v1/super-admin/tenants/:id/suspend`| Suspend tenant due to billing or abuse | `superadmin:all` |
| `POST` | `/api/v1/super-admin/plans` | Create or update dynamic subscription plans | `superadmin:all` |
| `POST` | `/api/v1/super-admin/impersonate` | Issue temporary session token for tenant support | `superadmin:all` |
| `GET`  | `/api/v1/super-admin/system-health` | Real-time Redis, PG, BullMQ queue depths | `superadmin:all` |

---

## 4. Sample Request & Response Payloads

### 4.1 Launch Business Discovery Search
`POST /api/v1/discovery/search`
```json
// Request Body
{
  "queryKeyword": "Solar Energy Installers",
  "locationQuery": "Lekki Phase 1, Lagos, Nigeria",
  "countryCode": "NG",
  "radiusMeters": 10000,
  "minRating": 3.5,
  "requireWebsite": true
}

// Response Body (202 Accepted)
{
  "success": true,
  "statusCode": 202,
  "data": {
    "searchJobId": "e3b8a1c9-7d42-4f8e-9011-8a9d1b7f9201",
    "status": "queued",
    "queryKeyword": "Solar Energy Installers",
    "estimatedCompletionSeconds": 15,
    "eventStreamUrl": "/api/v1/discovery/searches/e3b8a1c9-7d42-4f8e-9011-8a9d1b7f9201/events"
  },
  "timestamp": "2026-11-21T14:35:00.000Z"
}
```

### 4.2 Bot Message Webhook Ingestion
`POST /api/v1/webhooks/telegram/8f09d821-2a1e-4509-9182-3bf92a1048f1`
*Headers: `X-Telegram-Bot-Api-Secret-Token: sec_9a8f27b9c104`*
```json
// Telegram Update Payload
{
  "update_id": 982145021,
  "message": {
    "message_id": 412,
    "from": {
      "id": 984128501,
      "is_bot": false,
      "first_name": "Tunde",
      "last_name": "Adeleke",
      "username": "tundeadel",
      "language_code": "en"
    },
    "chat": {
      "id": 984128501,
      "first_name": "Tunde",
      "type": "private"
    },
    "date": 1732199700,
    "text": "Hi, I need a solar installation quote for our commercial office in Ikeja."
  }
}

// Immediate Response (200 OK)
{
  "ok": true
}
```
