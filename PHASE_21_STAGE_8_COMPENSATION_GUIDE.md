# FLOWREACH AI — PHASE 21, STAGE 8 ARCHITECTURE GUIDE
## ENTERPRISE DOMAIN COMPENSATION & TRANSACTION REVERSAL GUIDE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 8 of 14 — Distributed Execution Orchestration & Saga Enhancements  
**Document:** Enterprise Domain Compensation Guide  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. DOMAIN-SPECIFIC COMPENSATING ACTION MATRIX

FlowReach AI coordinates enterprise actions across six core operational domains. Every forward action that modifies state must define a deterministic semantic reversal action:

```
+----------------------------------------------------------------------------------------------------+
|                               ENTERPRISE DOMAIN ACTION & REVERSAL MATRIX                           |
+-------------------+------------------------------------+-------------------------------------------+
| DOMAIN            | FORWARD ACTION                     | COMPENSATING ACTION                       |
+-------------------+------------------------------------+-------------------------------------------+
| Finance           | FINANCE.CHARGE_PAYMENT             | FINANCE.REFUND_PAYMENT                    |
|                   | FINANCE.CREATE_INVOICE             | FINANCE.VOID_INVOICE                      |
|                   | FINANCE.POST_LEDGER_ENTRY          | FINANCE.REVERSE_LEDGER_ENTRY              |
+-------------------+------------------------------------+-------------------------------------------+
| CRM & Audience    | CRM.CREATE_CONTACT                 | CRM.ARCHIVE_CONTACT                       |
|                   | CRM.UPDATE_DEAL_STAGE              | CRM.RESTORE_PREVIOUS_DEAL_STAGE           |
|                   | CRM.ADD_CUSTOMER_TAG               | CRM.REMOVE_CUSTOMER_TAG                   |
+-------------------+------------------------------------+-------------------------------------------+
| Sales & Inventory | SALES.CREATE_ORDER                 | SALES.CANCEL_ORDER                        |
|                   | SALES.RESERVE_INVENTORY            | SALES.RELEASE_INVENTORY_RESERVATION       |
|                   | SALES.APPLY_PROMOTION_CODE         | SALES.REVOKE_PROMOTION_CODE               |
+-------------------+------------------------------------+-------------------------------------------+
| Marketing & Comms | MARKETING.SUBSCRIBE_LIST           | MARKETING.UNSUBSCRIBE_LIST                |
|                   | MARKETING.ENROLL_JOURNEY           | MARKETING.WITHDRAW_FROM_JOURNEY           |
|                   | MARKETING.ISSUE_COUPON             | MARKETING.INVALIDATE_COUPON               |
+-------------------+------------------------------------+-------------------------------------------+
| Support & Service | SUPPORT.CREATE_TICKET              | SUPPORT.CLOSE_OR_CANCEL_TICKET            |
|                   | SUPPORT.ESCALATE_PRIORITY          | SUPPORT.DOWNGRADE_PRIORITY                |
|                   | SUPPORT.ASSIGN_AGENT               | SUPPORT.UNASSIGN_AGENT                    |
+-------------------+------------------------------------+-------------------------------------------+
| Operations & HR   | OPS.PROVISION_USER_ACCOUNT         | OPS.SUSPEND_OR_DELETE_ACCOUNT             |
|                   | OPS.ASSIGN_RBAC_ROLE               | OPS.REVOKE_RBAC_ROLE                      |
|                   | OPS.ALLOCATE_HARDWARE_ASSET        | OPS.RELEASE_HARDWARE_ASSET                |
+-------------------+------------------------------------+-------------------------------------------+
```

---

## 2. IRREVERSIBLE ACTIONS & THE PIVOT TRANSACTION CONCEPT

In distributed business processes, certain operations cannot be semantically undone once completed:
- **Physical Events:** Hardware dispatched via courier, physical card printed.
- **External Communications:** Email sent, SMS message delivered, push notification broadcast.
- **Irrevocable Financial Transfers:** Real-time gross settlement (RTGS) or wire transfers to third-party bank accounts.

### The Pivot Transaction Principle
Workflow designers must structure workflows around the **Pivot Step**:
```
[Reversible Steps 1..k-1]  --->  [PIVOT STEP (Irreversible)]  --->  [Retriable Steps k+1..n]
      (Can be compensated)               (Cannot fail)                  (Must succeed / retry)
```

1. **Before the Pivot:** All steps are reversible. If a failure occurs before the pivot, backward compensation rolls back all completed steps cleanly to state `COMPENSATED`.
2. **The Pivot Step:** The decisive business commitment (e.g., placing the binding non-cancellable contract).
3. **After the Pivot:** Steps must be designed as idempotent and retriable until success. They cannot be compensated. If a downstream step fails permanently after the pivot, the saga transitions to `REQUIRES_INTERVENTION`.

---

## 3. IDEMPOTENCY CONTRACT IN COMPENSATION

Compensating actions may be retried multiple times due to temporary network partitions or worker failovers. Therefore, **all compensating actions must be strictly idempotent**:

```typescript
// Example: Idempotent Refund Implementation
async function refundPayment(payload: { chargeId: string; idempotencyKey: string }) {
  // Check if refund already exists for this idempotency key
  const existingRefund = await prisma.refund.findUnique({
    where: { idempotencyKey: payload.idempotencyKey }
  });
  if (existingRefund) {
    return { status: 'ALREADY_REFUNDED', refundId: existingRefund.id };
  }

  // Execute payment gateway refund passing idempotency key to provider (e.g. Stripe)
  const gatewayRefund = await paymentGateway.refunds.create({
    charge: payload.chargeId,
  }, {
    idempotencyKey: payload.idempotencyKey
  });

  return { status: 'REFUNDED', refundId: gatewayRefund.id };
}
```

### Deterministic Key Generation
Stage 8 generates compensation idempotency keys using the standard algorithm:
$$\text{idempotencyKey} = \text{SHA256}(\text{orgId} + ":" + \text{sagaId} + ":" + \text{stepId} + ":" + \text{actionType})$$

---

## 4. HANDLING SECONDARY FAILURES DURING COMPENSATION

When a compensating action itself encounters an error:
1. **Transient Errors (Network, Rate Limit):** The saga worker retries the compensation step using exponential backoff up to 3 times.
2. **Fatal Errors (Invalid credentials, schema mismatch, remote entity missing):**
   - The worker records the failure trace in the saga's `logs` JSON array.
   - The step is flagged with status `COMPENSATION_FAILED`.
   - The saga halts automated progression and immediately transitions to `REQUIRES_INTERVENTION`.
   - An alert is pushed to the operational dashboard and the Dead-Letter Queue for immediate triage.

---

## 5. OPERATIONAL INTERVENTION WORKFLOW

Operators resolving workflows in `REQUIRES_INTERVENTION` follow a strict compliance checklist:
1. Inspect the failed step, payload, and error message in the Distributed Management UI.
2. Execute the required manual action in the external system (e.g., log in to carrier portal and void the shipment).
3. Submit the resolution via the API endpoint:
   `POST /api/v1/enterprise-workflows/distributed/sagas/:sagaId/intervene`
4. Provide the operator ID and an explicit compliance justification note.
5. The saga records the operator audit stamp and updates status to `COMPENSATED` or `PARTIALLY_COMPENSATED`.
