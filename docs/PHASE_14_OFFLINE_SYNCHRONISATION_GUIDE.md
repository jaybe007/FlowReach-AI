# FLOWREACH AI — PHASE 14: OFFLINE SYNCHRONISATION & CONFLICT RESOLUTION GUIDE
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Engine:** `OfflineSyncEngine` & `MobileSyncService`  
**Database Models:** `MobileOfflineDraft` (167), `MobileSyncJob` (168)  

---

## 1. Offline-First Philosophy

In field operations, sales representatives and executives frequently operate in intermittent or zero-connectivity environments (e.g. transit, construction sites, client basements, aircraft).

FlowReach AI guarantees that user productivity is never halted by connectivity drops:
1. **Zero Data Loss**: All created leads, deal notes, stage transitions, and approval decisions are saved immediately to local encrypted storage.
2. **Optimistic UI Updates**: The interface reflects user actions instantaneously without waiting for network confirmations.
3. **Transparent Syncing**: When connectivity returns, changes are automatically pushed in chronological order to the backend.
4. **Deterministic Conflict Resolution**: Concurrently modified server records are detected and preserved without silent data overwrites.

---

## 2. Sync Architecture & Lifecycle

```mermaid
flowchart TD
    A[User Action Offline<br/>Add Lead / Note / Approval] --> B[syncEngine.enqueueDraft]
    B --> C[Assign Client UUID: draft_timestamp_random]
    B --> D[Persist to Local Secure Outbox]
    
    E[Network Restored<br/>NetInfo / Online Event] --> F[syncEngine.syncNow]
    F --> G[POST /api/v1/mobile/sync/batch]
    
    G --> H[Create MobileSyncJob (Model 168)]
    H --> I[Iterate Staged Drafts]
    
    I --> J{Record Modified on Server<br/>since clientCreatedAt?}
    J -->|No Conflict| K[Apply Database Mutation]
    K --> L[Mark MobileOfflineDraft: SYNCED]
    
    J -->|Conflict Detected| M[Preserve Server Record]
    M --> N[Mark MobileOfflineDraft: CONFLICT<br/>Record Detailed Conflict Reason]
    
    L & N --> O[Complete MobileSyncJob]
    O --> P[Return Batch Results to Mobile Client]
    P --> Q[Purge Synced Drafts from Outbox]
```

---

## 3. Conflict Detection Algorithm

When an update draft arrives at `MobileSyncService`:

```typescript
const clientCreatedAt = new Date(draft.clientCreatedAt);
const existingEntity = await this.prisma.lead.findUnique({ where: { id: entityId } });

if (existingEntity.updatedAt > clientCreatedAt) {
  // Conflict Detected: Record on server has been modified after client created draft
  return {
    clientDraftId: draft.clientDraftId,
    syncStatus: 'conflict',
    conflictReason: `Lead was updated on server at ${existingEntity.updatedAt.toISOString()} after client created draft at ${clientCreatedAt.toISOString()}`,
  };
}
```

---

## 4. Conflict Resolution Strategies

When a draft is flagged as `conflict`, the user or administrator can resolve it via `/api/v1/mobile/sync/resolve-conflict/:draftId` using one of two strategies:

### Strategy 1: `server_wins` (Default Safe Option)
- The server's version of the record is preserved.
- The client's offline draft is marked as resolved and retired with reason: `"Resolved by accepting server version"`.
- Recommended when concurrent edits represent official corporate or CRM changes.

### Strategy 2: `client_wins` (Forced Update)
- The client's staged fields are forcefully applied over the server record.
- The server record's `updatedAt` is updated to current timestamp.
- The draft is marked as synced with reason: `"Resolved by forcing client version"`.
- Recommended when field notes represent the latest verified ground truth.

---

## 5. Audit & Telemetry (Model 168: `MobileSyncJob`)

Every sync batch is immutably logged for audit compliance:
- `deviceId`: Source hardware device identifier.
- `userId`: Authorizing user.
- `organisationId`: Multi-tenant boundary.
- `recordsCount`: Total drafts submitted in batch.
- `status`: `completed`, `failed`, or `partial`.
- `startedAt` & `completedAt`: Latency measurement for cellular network health.
