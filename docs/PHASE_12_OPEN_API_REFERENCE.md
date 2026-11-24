# FlowReach AI – Phase 12 Open API Reference
## RESTful Public API Platform (`/api/v1/*`) Specification

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  
**Base URL:** `https://api.flowreach.ai/api/v1`  
**Authentication:** HTTP Bearer token (`fr_live_...` or `fr_tok_...`)  

---

## 1. Response Envelope Format

All Open API endpoints return standardized JSON payloads adhering to the FlowReach AI response envelope:

### Successful Response Envelope
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "total": 128,
    "page": 1,
    "limit": 20,
    "hasMore": true
  }
}
```

### Error Response Envelope
```json
{
  "success": false,
  "error": {
    "statusCode": 401,
    "message": "Invalid API key format.",
    "error": "Unauthorized",
    "timestamp": "2026-11-24T12:00:00.000Z"
  }
}
```

---

## 2. API Resources & Endpoints

### 2.1 Leads (`/api/v1/leads`)

#### `GET /api/v1/leads`
Lists leads belonging to the authenticated tenant.
- **Scope Required:** `leads:read`
- **Query Parameters:**
  - `page` (integer, default: 1)
  - `limit` (integer, default: 20, max: 100)
  - `status` (string, optional: e.g. `NEW`, `QUALIFIED`, `CONTACTED`)
  - `search` (string, optional: full-text name or company query)
- **Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "c1a2b3c4-...",
      "companyName": "Acme Technologies Ltd",
      "contactName": "Chidi Okafor",
      "email": "chidi@acmetech.ng",
      "leadScore": 88,
      "status": "QUALIFIED",
      "createdAt": "2026-11-20T08:30:00.000Z"
    }
  ],
  "meta": { "total": 1, "page": 1, "limit": 20, "hasMore": false }
}
```

#### `POST /api/v1/leads`
Creates a new lead.
- **Scope Required:** `leads:write`
- **Request Body:**
```json
{
  "companyName": "Globex Industrial Corp",
  "contactName": "Sarah Jenkins",
  "email": "s.jenkins@globex.com",
  "phone": "+2348012345678",
  "countryCode": "NG",
  "source": "api_import"
}
```

#### `GET /api/v1/leads/:id`
Retrieves a single lead by ID.
- **Scope Required:** `leads:read`

#### `PATCH /api/v1/leads/:id`
Updates fields on an existing lead.
- **Scope Required:** `leads:write`

---

### 2.2 Sales Opportunities (`/api/v1/opportunities`)

#### `GET /api/v1/opportunities`
Lists sales opportunities.
- **Scope Required:** `opportunities:read`
- **Query Parameters:** `page`, `limit`, `status` (`OPEN`, `WON`, `LOST`)

#### `POST /api/v1/opportunities`
Creates a sales opportunity.
- **Scope Required:** `opportunities:write`
- **Request Body:**
```json
{
  "name": "Enterprise AI Discovery License - 50 Seats",
  "leadId": "c1a2b3c4-...",
  "estimatedValue": 45000,
  "currency": "USD",
  "winProbability": 75,
  "expectedCloseDate": "2026-12-15"
}
```

---

### 2.3 Customers (`/api/v1/customers`)

#### `GET /api/v1/customers`
Lists customer accounts.
- **Scope Required:** `customers:read`
- **Query Parameters:** `page`, `limit`, `search`

#### `GET /api/v1/customers/:id`
Retrieves single customer account details, health scores, and MRR.
- **Scope Required:** `customers:read`

---

### 2.4 Support Tickets (`/api/v1/tickets`)

#### `GET /api/v1/tickets`
Lists customer support tickets.
- **Scope Required:** `tickets:read`
- **Query Parameters:** `page`, `limit`, `status` (`OPEN`, `PENDING`, `RESOLVED`)

#### `POST /api/v1/tickets`
Creates a new customer support ticket.
- **Scope Required:** `tickets:write`
- **Request Body:**
```json
{
  "customerId": "cust-8910",
  "subject": "Webhook integration latency discrepancy",
  "description": "Noticeable latency spike when receiving deals.won webhook",
  "priority": "HIGH"
}
```
