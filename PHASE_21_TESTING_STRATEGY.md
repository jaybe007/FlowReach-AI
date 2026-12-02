# FLOWREACH AI — PHASE 21 TESTING STRATEGY
## Quality Assurance Framework, Multi-Tenant Penetration, DAG Verification and Non-Regression Testing

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 1 — Architecture Discovery, System Analysis & Technical Blueprint  
**Status:** DRAFT FOR APPROVAL  

---

## 1. TESTING PHILOSOPHY & OBJECTIVES

The testing strategy for Phase 21 guarantees that the Enterprise Workflow Engine delivers mission-critical enterprise reliability, zero-trust tenant isolation, and mathematical correctness across all 12 supported business domains.

Every single capability—from Kahn's DAG cycle detection to the Saga compensation rollback coordinator—is verified through automated unit tests, multi-tenant security penetration tests, integration test suites, and end-to-end user journeys.

```
┌─────────────────────────────────────────────────────────────┐
│ E2E User Journey & Production Certification (Stage 14)       │
├─────────────────────────────────────────────────────────────┤
│ Cross-Tenant Security Penetration Tests (Stage 13)          │
├─────────────────────────────────────────────────────────────┤
│ DAG Integration & Saga Compensation Suites (Stages 6–10)    │
├─────────────────────────────────────────────────────────────┤
│ Backend Service Unit Tests & AST Rule Tests (Stages 3–8)    │
├─────────────────────────────────────────────────────────────┤
│ Web Vite Build & Mobile TypeScript Verification             │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. TEST SUITE BREAKDOWN & SCOPE

### 2.1 Backend Domain Unit Tests (`apps/api/src/modules/workflows/**/*.spec.ts`)
1. **`workflow-graph.service.spec.ts`:**
   - Validates Kahn's topological sort algorithm.
   - Detects direct loops ($A \rightarrow B \rightarrow A$) and complex cyclic graphs ($A \rightarrow B \rightarrow C \rightarrow D \rightarrow B$).
   - Flags orphan nodes without incoming or outgoing edges.
2. **`workflow-rules.service.spec.ts`:**
   - Evaluates arithmetic, comparison, string, array, and boolean expressions.
   - Verifies AST security boundaries: rejects `eval()`, `__proto__`, and globals.
   - Tests complex nested AND/OR logic groups across 50+ expression variations.
3. **`workflow-trigger.service.spec.ts`:**
   - Tests domain event subscription and payload extraction.
   - Validates HMAC-SHA256 signature verification and timestamp replay protection.
   - Tests windowed Redis debouncing.
4. **`workflow-approval.service.spec.ts`:**
   - Verifies single, multi-sequential, and multi-parallel approval states.
   - Strictly enforces four-eyes self-approval blocking.
   - Verifies cryptographic signature hashing.
5. **`workflow-compensation.service.spec.ts`:**
   - Verifies registration of compensation rollback handlers.
   - Verifies strict LIFO reverse execution order on workflow abort.

### 2.2 Multi-Tenant Security & Boundary Penetration (`tests/integration/tenant-isolation-workflows.spec.ts`)
- **Cross-Tenant Workflow Snooping:** Organization B attempting to read, update, publish, or delete Organization A's workflow is rejected with `404 Not Found` or `403 Forbidden`.
- **Cross-Tenant Execution Injection:** Emitting an event or webhook intended for Organization A cannot trigger Organization B's workflows.
- **Cross-Tenant Approval Hijacking:** User from Organization B attempting to sign off on Organization A's approval ticket is blocked with security alert logged.
- **Tenant Quota Enforcement:** Validates that hitting `maxConcurrentRuns` or `monthlyExecutionLimit` halts new runs without impacting other tenants.

### 2.3 Integration & DAG Execution Suites (`tests/integration/workflow-e2e-orchestration.spec.ts`)
- **Sequential Execution:** Linear 5-node pipeline verifying payload variable interpolation (`{{steps.prev.value}}`).
- **Parallel Fork & Join:** 3-way fork verifying that the `join` barrier waits for all branches before proceeding.
- **Loop Iteration:** Batch processing over 50 items verifying concurrency cap and total items processed.
- **Human Approval Pause & Resume:** Verifies workflow transitions to `WAITING_APPROVAL`, suspends worker, and cleanly resumes upon valid decision.
- **Saga Rollback Recovery:** Intentionally faults Step 3 of a financial transaction and asserts that Step 2 and Step 1 compensation handlers run and restore original state.

### 2.4 Client-Side Quality & Build Verification
- **Web Frontend (`@flowreach/web`):**
  - Production build via Vite (`npm run build --workspace=@flowreach/web`).
  - Ensures 0 TypeScript errors and clean Rollup chunking across workflow studio components.
- **Mobile Application (`@flowreach/mobile`):**
  - Strict TypeScript check (`npm run ts:check --workspace=@flowreach/mobile`).
  - Verifies screen prop types, biometric handler callbacks, and secure storage adapters.

---

## 3. CHAOS TESTING & FAILURE RECOVERY SIMULATION

To guarantee zero data loss in production environments:
1. **Worker Crash Simulation:** Terminate worker process mid-execution of a step. Verify that on worker restart, the un-checkpointed step is retried or picked up by another node via BullMQ stalled job locks.
2. **Database Deadlock Simulation:** Fire 100 concurrent executions against the same tenant. Verify that PostgreSQL connection pooling and Prisma transactions complete without unhandled exceptions.
3. **Upstream 504 Gateway Timeout:** Mock external REST connector returning 504. Verify exponential backoff retries (1s, 2s, 4s) before moving to dead-letter queue.

---

## 4. ACCEPTANCE BENCHMARKS FOR RELEASE CERTIFICATION

| Quality Gate | Minimum Enterprise Target | Verification Method |
|---|---|---|
| **Test Pass Rate** | **100% Pass** (0 Failures across all suites) | Automated Jest runner in CI/CD |
| **Step Transition Latency** | **< 25ms** dispatch overhead | Telemetry duration logs |
| **Throughput Benchmark** | **>= 5,000 steps/minute** per worker node | High-concurrency load test |
| **Tenant Isolation Breaches** | **0 Breaches** (Zero-tolerance) | Automated security test suites |
| **Web & Mobile Type Errors**| **0 Errors** | `tsc --noEmit` on both workspaces |
