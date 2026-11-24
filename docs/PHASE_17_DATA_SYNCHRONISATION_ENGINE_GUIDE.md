# Phase 17: Intelligent Data Synchronisation Engine Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Intelligent Sync Engine (`IntelligentSyncEngineService`)  
**Database Table:** `integration_sync_conflicts`  

---

## 1. Synchronisation Engine Architecture

The Intelligent Data Synchronisation Engine orchestrates bi-directional data flow between FlowReach AI and external applications. It supports:
1. **Initial Full Sync:** Hydrates historical records using cursor-based pagination.
2. **Incremental Sync:** Synchronizes records modified since the last checkpoint timestamp.
3. **Scheduled Sync:** Runs recurring batch sync jobs via BullMQ workers.
4. **Real-Time Webhook Sync:** Instant updates triggered by inbound third-party webhook events.
5. **Manual On-Demand Sync:** Admin-triggered sync from the Web Integration Hub.

---

## 2. Conflict Resolution Policies

When data differs between FlowReach AI and an external provider for the same entity record, the engine applies the configured `conflictPolicy`:

| Policy Identifier | Strategy | Behavior |
| :--- | :--- | :--- |
| `source_wins` | Source Overwrites | The incoming payload overwrites the local database record. |
| `target_wins` | Target Preserved | The local database record is preserved; incoming update is ignored. |
| `latest_timestamp_wins` | Timestamp Ordering | Compares `updatedAt` / `modified_date`; newest record wins. |
| `manual_review` | Conflict Escalation | Halts automatic update; logs the conflict in `integration_sync_conflicts` for administrator review. |

---

## 3. Conflict Ledger (`IntegrationSyncConflict`)

```prisma
model IntegrationSyncConflict {
  id               String    @id @default(uuid())
  organisationId   String    @map("organisation_id")
  accountId        String    @map("account_id")
  entityType       String    @map("entity_type")
  entityId         String    @map("entity_id")
  sourceValue      Json      @map("source_value")
  targetValue      Json      @map("target_value")
  conflictReason   String    @map("conflict_reason")
  appliedPolicy    String    @default("manual_review") @map("applied_policy")
  resolutionStatus String    @default("pending") @map("resolution_status")
  resolvedValue    Json?     @map("resolved_value")
  resolvedById     String?   @map("resolved_by_id")
  resolvedAt       DateTime? @map("resolved_at")
  createdAt        DateTime  @default(now()) @map("created_at")

  @@index([organisationId, resolutionStatus])
  @@map("integration_sync_conflicts")
}
```

Administrators can review differences side-by-side in the Web Console and resolve conflicts with a single click.
