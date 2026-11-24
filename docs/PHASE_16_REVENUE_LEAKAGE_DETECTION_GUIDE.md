# Phase 16: Revenue Leakage Detection & Remediation Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Revenue Leakage Service (`RevenueLeakageService`)  
**Database Table:** `revenue_leakage_alerts`  

---

## 1. Objective & Scope of Revenue Leakage

Revenue leakage occurs when delivered software services, API compute, or user entitlements fail to be properly billed, collected, or renewed. The `RevenueLeakageService` acts as an automated forensic auditor across billing and usage ledgers.

---

## 2. Core Detection Categories

The scanner evaluates four primary sources of enterprise revenue leakage:

```
+--------------------------------------------------------------+
|               REVENUE LEAKAGE AUDIT SCANNER                  |
+--------------------------------------------------------------+
       │                     │                 │             │
       v                     v                 v             v
[Past-Due Invoices]   [Failed Payments]  [Unbilled Overage] [Rogue Discounts]
  Overdue > 30 Days    Active Sub with     Compute / API       Discount > Tier
  Net-30 / Net-60      Failed Webhook      Exceeds Quota       Cap Authorized
```

### 2.1 Past-Due Invoices (`failed_payment` / `past_due_invoice`)
- Scans `SaasInvoice` for records where `status IN ('past_due', 'issued')` and `dueDate < CurrentTimestamp`.
- Calculates total uncollected receivables and flags severity as `critical` if overdue $> 30$ days.

### 2.2 Unreconciled Subscriptions (`unreconciled_invoice`)
- Scans `SaasSubscription` for accounts where `status = 'active'` but `lastPaymentStatus = 'failed'`.
- Prevents customers from enjoying continued premium access without successful recurring settlement.

### 2.3 Unbilled Usage & Overage (`unbilled_usage`)
- Compares metered telemetry from `UserActionAudit` and API gateways against plan entitlement thresholds.
- Flags unbilled compute or extra lead discovery credits that were consumed without an invoice line item.

### 2.4 Rogue Discount Anomalies (`discount_anomaly`)
- Audits signed contracts where manual discounts exceeded authorized tier limits (e.g. rep gave 25% discount when policy max is 15%).

---

## 3. Data Model (`RevenueLeakageAlert`)

```prisma
model RevenueLeakageAlert {
  id                  String    @id @default(uuid())
  organisationId      String    @map("organisation_id")
  leakageType         String    @map("leakage_type")
  severity            String    @default("warning") // info, warning, critical
  estimatedAmountLost Decimal   @db.Decimal(10, 2) @map("estimated_amount_lost")
  currency            String    @default("USD")
  description         String    @db.Text
  evidenceDetails     Json      @default("{}") @map("evidence_details")
  status              String    @default("open") // open, investigated, remediated, dismissed
  remediatedAt        DateTime? @map("remediated_at")
  remediatedByUserId  String?   @map("remediated_by_user_id")
  createdAt           DateTime  @default(now()) @map("created_at")
  updatedAt           DateTime  @updatedAt @map("updated_at")

  @@index([organisationId, status])
  @@index([organisationId, leakageType])
  @@map("revenue_leakage_alerts")
}
```

---

## 4. Remediation Workflow

1. **Detection & Ingestion:** The scanner identifies an anomaly and idempotently creates a `RevenueLeakageAlert`.
2. **Notification & Surfacing:** The alert appears on both the Web Revenue Command Centre and Mobile Screen.
3. **Investigation:** Finance or operations personnel review the verified evidence payload.
4. **Remediation Action:**
   - **Invoice Correction:** Billing clerk re-triggers payment webhook or issues revised invoice.
   - **Resolution:** Calling `remediateAlert(id, userId, 'remediated')` commits an audit record with user stamp and timestamp.
   - **Dismissal:** False positives or authorized exceptions can be marked `dismissed` with required reason notes.
