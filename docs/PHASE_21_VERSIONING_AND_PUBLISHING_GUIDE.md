# FlowReach AI — Phase 21 Versioning & Publishing Guide
## Immutable Semantic Versioning, Cryptographic Hashing & Publishing Governance

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Services:** `EnterpriseWorkflowVersionService`, `EnterpriseWorkflowPublishingService`  
**Locations:** `apps/api/src/modules/enterprise-workflows/services/`  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** Stage 3 of 14 — Enterprise Workflow Definition, Versioning & Visual Builder Backend  
**Version:** 1.0.0  
**Timestamp:** 2026-11-25T14:50:00+01:00  

---

## 1. Executive Summary

In enterprise environments, workflow definitions control mission-critical operations such as deal stage progressions, compliance approvals, invoice dispatches, and employee provisioning. Uncontrolled or in-flight mutation of active workflows causes non-deterministic side effects, race conditions, and compliance failures.

FlowReach AI Phase 21 introduces an **immutable semantic versioning** architecture:
1. **Absolute Immutability:** Once published (`isPublished: true`), a version snapshot is permanently locked. No node, edge, configuration, or coordinate can be modified.
2. **Draft Branching:** All canvas authoring occurs within an isolated draft version (`isPublished: false`).
3. **Cryptographic Integrity:** Every version computes a deterministic SHA-256 hash of its normalized DAG.
4. **Structured Diffing:** Before publishing, architects can compare drafts against active releases, viewing an exact diff of added, modified, and removed nodes and edges.
5. **Atomic Publication:** Promotion of a draft version to active status executes in a single database transaction with validation gates and audit logging.

---

## 2. Version Lifecycle State Machine

```
[ New Workflow ] ──► [ Draft Version 1 ] ──► (Edit / Save Canvas)
                             │
                             ▼ (Pre-Flight Validation Pass)
                      [ Publish v1 ] ◄── Atomic Transaction (Lock v1, Active = 1)
                             │
                             ▼
                    [ Published v1 (Immutable) ]
                             │
                             ▼ (User Edits Workflow)
                   [ Branch Draft v2 ] ◄── Clones v1 Nodes/Edges
                             │
                             ▼ (Edit / Save Canvas)
                      [ Publish v2 ] ◄── Atomic Transaction (Lock v2, Active = 2)
                             │
                             ▼
                    [ Published v2 (Active) ]
                             ▲
                             └── Historical v1 Preserved for Audits & In-Flight Runs
```

---

## 3. Cryptographic Graph Fingerprinting (SHA-256)

To guarantee that workflow definitions are tamper-evident and comparable across environments, `EnterpriseWorkflowVersionService.calculateDefinitionHash` implements a deterministic normalization algorithm:

1. **Node Canonicalization:**
   - Extracts: `nodeKey`, `nodeType`, `domainAdapter`, `actionName`, `config`, `inputSchema`, `outputSchema`, `retryPolicy`, `timeoutSeconds`, `isCompensation`.
   - Sorts all nodes alphabetically by `nodeKey`.
2. **Edge Canonicalization:**
   - Extracts: `edgeKey`, `sourceNodeKey`, `targetNodeKey`, `sourcePort`, `targetPort`, `conditionExpression`.
   - Sorts all edges alphabetically by `edgeKey`.
3. **Hash Generation:**
   - Serializes the sorted structures into a canonical JSON string.
   - Computes SHA-256 digest: `crypto.createHash('sha256').update(canonicalJson).digest('hex')`.

Any change to a node label, archetype configuration, or connection immediately alters the SHA-256 checksum.

---

## 4. Version Comparison Engine

Before promoting a draft to production, architects can invoke `GET /api/v1/enterprise-workflows/:id/versions/compare?v1=1&v2=2`.

The comparison service evaluates the two version snapshots and returns:
- `nodesAdded`: Array of newly introduced node keys.
- `nodesRemoved`: Array of node keys deleted in v2.
- `nodesModified`: Array of nodes whose properties or configs changed, including a detailed `configDiff` showing before-and-after values.
- `edgesAdded` / `edgesRemoved` / `edgesModified`: Structural connection changes.
- `summary`: High-level count comparisons.

### Security Redaction in Diffs
To prevent credential leaks through version comparison endpoints, the diffing engine automatically redacts sensitive configuration keys (including `secret`, `token`, `password`, `apiKey`, `auth`, `privateKey`), displaying `'***REDACTED***'` instead of raw values.

---

## 5. Publishing Governance & Atomic Promotion

Publishing is governed by `EnterpriseWorkflowPublishingService.publishVersion`. The service executes six sequential verification gates before committing changes:

```
[ Inbound Publish Request ]
          │
          ▼
1. Tenant Ownership Check ────► Asserts workflow belongs to caller's organisationId
          │
          ▼
2. Draft Status Check ────────► Asserts target version is currently a draft (isPublished == false)
          │
          ▼
3. Graph Validation Gate ─────► Runs Kahn DAG cycle detection, boundary checks, dead-end checks
          │
          ▼
4. High-Risk Action Guard ────► Asserts financial/deletion actions have preceding Approval nodes
          │
          ▼
5. SHA-256 Checksum Lock ─────► Calculates final immutable definition hash
          │
          ▼
6. Atomic Transaction Commit ──► Sets isPublished=true, activeVersion=target, logs audit
```

### 5.1. Concurrency Safety
If two administrators attempt to publish the same draft concurrently, the second request fails with `400 Bad Request` (`"Version is already published. Published versions are immutable."`), preventing duplicate executions or race condition overwrites.

### 5.2. Audit Logging
Every publication writes a permanent record to `EnterpriseWorkflowAuditLog` (Model 295):
- `action`: `'workflow.published'`
- `actorUserId`: ID of the authenticated publisher
- `details`:
  - `version`: Version number published
  - `definitionHash`: Final SHA-256 hash
  - `previousActiveVersion`: Version that was replaced
  - `nodeCount`, `edgeCount`
