# FLOWREACH AI — SAGA COMPENSATION FRAMEWORK DESIGN
## Forward Action Registration, LIFO Reverse Rollback & Failure Recovery

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 5 — Action Execution Framework & Domain Adapters  
**Prisma Model:** Model 293 (`EnterpriseWorkflowCompensationAction`)  

---

## 1. THE DISTRIBUTED TRANSACTION PROBLEM

In an enterprise automation platform spanning multiple disparate microservices (CRM, billing, marketing journeys, external REST APIs), atomic two-phase commit (2PC) is impractical and brittle. If a multi-step workflow performs:
1. Contact tag addition (`crm`),
2. Opportunity discount calculation (`sales`),
3. Invoice creation (`finance`), and
4. External webhook provisioning (`custom_api`),

If step 4 encounters an irrecoverable 500 error from the external server, traditional database transactions cannot undo the previously created invoice or sales discount across independent microservice domains.

FlowReach AI implements the **Saga Pattern** using backward-compensating actions.

---

## 2. FORWARD REGISTRATION ARCHITECTURE

Whenever an action node completes successfully, the `EnterpriseWorkflowActionRunnerService` inspects the node configuration and adapter metadata:
1. If `isCompensatable === true` and a `compensationHandler` is defined:
2. The forward action's reversal payload is computed (e.g. `{ invoiceId: output.invoiceId }` or `{ contactId: input.contactId, tag: input.tag }`).
3. An entry is written to `EnterpriseWorkflowCompensationAction` (Model 293):
   - `executionId`: Current workflow execution ID.
   - `nodeKey`: Node key that executed forward.
   - `compensationHandler`: Key matching domain adapter compensation handler (e.g. `void_invoice`, `remove_contact_tag`).
   - `payload`: Reversal arguments.
   - `status`: `'registered'`.
   - `isCompensatable`: `true`.

```
 Forward Pipeline:
 [ Step 1: Create Invoice ]  ---> Registers: void_invoice(id: inv_101)
            |
            v
 [ Step 2: Apply Discount ]  ---> Registers: remove_discount(oppId: 202)
            |
            v
 [ Step 3: Add Contact Tag ] ---> Registers: remove_contact_tag(tag: vip)
            |
            v
 [ Step 4: Outbound HTTP ]   ---> FATAL ERROR (Timeout / 500)
            |
            v
 ======================== SAGA ROLLBACK TRIGGERED ========================
            |
            | (Strict LIFO Reverse Order)
            |
            +---> 1. remove_contact_tag(tag: vip)      [Status: EXECUTED]
            |
            +---> 2. remove_discount(oppId: 202)       [Status: EXECUTED]
            |
            +---> 3. void_invoice(id: inv_101)         [Status: EXECUTED]
            |
            v
 Workflow Execution Marked: status='compensated', isCompensated=true
```

---

## 3. LIFO REVERSE ROLLBACK MECHANICS

Why **LIFO (Last-In, First-Out)**?  
Business operations inherently build upon previous operations. For example, a discount must be removed before the opportunity stage can be safely rolled back to qualification, and an invoice must be voided before the contract can be cancelled. 

The `EnterpriseWorkflowCompensationService` ensures:
```typescript
const compensations = await this.prisma.enterpriseWorkflowCompensationAction.findMany({
  where: {
    executionId,
    isCompensatable: true,
    status: { in: ['registered', 'failed'] },
  },
  orderBy: { id: 'desc' }, // Enforces strict LIFO
});
```

### 3.1 Compensation Execution Lifecycle
1. **Transition to Pending:** `status = 'pending'`, increment `attemptCount`.
2. **Adapter Resolution:** Locates the domain adapter providing the `compensationHandler`.
3. **Execution:** Calls `adapter.compensateAction(handlerName, payload, context)`.
4. **Resolution:**
   - On success: `status = 'executed'`, `executedAt = new Date()`, `failureReason = null`.
   - On failure: `status = 'failed'`, `failureReason = err.message`.
5. **Final Status:**
   - If all compensations succeed: Execution status transitions to `compensated`, `isCompensated = true`.
   - If any handler fails: Execution status is set to `failed` with failure alert.

---

## 4. MULTI-TENANT ISOLATION

Zero-trust multi-tenancy is enforced on all compensation queries and rollback executions:
```typescript
const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
  where: { id: executionId, organisationId },
});
if (!execution) {
  throw new NotFoundException(`Workflow execution ${executionId} not found for this organisation`);
}
```
Tenant Beta is strictly prevented from inspecting or initiating rollbacks for Tenant Alpha's workflows.
