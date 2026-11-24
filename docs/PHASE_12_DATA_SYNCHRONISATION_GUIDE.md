# FlowReach AI – Phase 12 Data Synchronisation Guide
## Field Mapping, Inbound & Outbound Sync, and Conflict Resolution Policies

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. Synchronization Architecture

FlowReach AI provides a bidirectional data synchronization engine that coordinates real-time and scheduled batch synchronization between FlowReach AI entities and connected third-party systems (such as HubSpot CRM).

```
+-------------------------------------------------------------------------------+
|                            FLOWREACH SYNC ENGINE                              |
|                                                                               |
|  +--------------------+    +--------------------+    +---------------------+  |
|  |  Field Mapping     |    |  Transformation    |    | Conflict Resolution |  |
|  |  Repository        |    |  Engine            |    | Policies            |  |
|  +---------+----------+    +---------+----------+    +----------+----------+  |
|            |                         |                          |             |
|            +-------------------------+--------------------------+             |
|                                      |                                        |
|                          +-----------v-----------+                            |
|                          |    Sync Orchestrator   |                           |
|                          +-----+---------------+--+                           |
|                                |               |                              |
|             +------------------+               +------------------+           |
|             | Inbound Sync                                        | Outbound  |
|             v                                                     v           |
|   [ External Provider ]                                 [ Internal DB Entity ]|
+-------------------------------------------------------------------------------+
```

---

## 2. Declarative Field Mapping

Field mappings are defined per integration installation in the `IntegrationFieldMapping` model:

| Field | Type | Description |
| :--- | :--- | :--- |
| `internalField` | `string` | FlowReach entity field (e.g. `companyName`, `email`, `leadScore`). |
| `externalField` | `string` | External provider field (e.g. `company`, `email`, `hubspotscore`). |
| `direction` | `string` | `inbound`, `outbound`, or `bidirectional`. |
| `transform` | `string?` | Optional transformation rule (`lowercase`, `uppercase`, `trim`, `phone_e164`). |
| `conflictPolicy` | `string` | Rule to apply when records conflict on both sides. |

---

## 3. Conflict Resolution Policies

When a record is modified simultaneously in FlowReach AI and an external system:

1. **`external_wins`:** The external provider's data unconditionally overwrites the FlowReach record. Recommended when the external CRM is the primary organizational source of truth.
2. **`flowreach_wins`:** FlowReach AI internal data unconditionally overwrites the external system. Recommended when FlowReach AI discovery and qualification agents are authoritative.
3. **`most_recent` (Default):** The engine compares `updatedAt` timestamps between both systems and the most recent modification wins.

---

## 4. Triggering and Monitoring Sync Jobs

### Manual Sync Trigger
```http
POST /api/integrations/sync/jobs HTTP/1.1
Host: api.flowreach.ai
Authorization: Bearer <jwt_or_api_key>
Content-Type: application/json

{
  "installationId": "inst-12345",
  "direction": "inbound"
}
```

### Sync Job States
- `PENDING`: Job queued in BullMQ worker.
- `RUNNING`: Worker currently executing batch pull/push.
- `COMPLETED`: All records processed successfully.
- `FAILED`: Fatal connection or authentication failure.

### Granular Execution Logs
Every synchronized record generates an entry in `IntegrationSyncLog` recording the entity type, internal ID, external ID, status (`success` or `failed`), and error stack trace for immediate auditing and troubleshooting.
