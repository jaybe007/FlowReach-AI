# FlowReach AI — Phase 18: Auditable Reseller Commission Engine Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_COMMISSION_ENGINE_GUIDE.md`  

---

## 1. Executive Summary

A scalable partner ecosystem requires an indisputably accurate, auditable, and transparent financial commission engine. 

FlowReach AI Phase 18 implements a **Verified-Only Reseller Commission Engine** ensuring:
1. Commissions are computed strictly upon verified receipt of payment from payment gateways.
2. Zero commissions paid on failed, trial, or uncollected transactions.
3. Automatic commission reversals (clawbacks) upon customer refund or credit card chargeback.
4. Comprehensive payout batch generation with tax withholding and payment proofs.

---

## 2. Commission Calculation Lifecycle

```mermaid
flowchart TD
    A["Verified Payment Webhook Received<br/>(Stripe, Paystack, Flutterwave)"] --> B{"Is Customer Assigned to Reseller?"}
    B -- No --> C["Direct Platform Revenue (No Commission)"]
    B -- Yes --> D["Lookup Attribution & Rate<br/>(ResellerCustomerAssignment - Model 226)"]
    
    D --> E["Calculate Commission<br/>Formula: SourceAmount * Rate%"]
    E --> F["Record ResellerCommission<br/>(Model 227 - Status: APPROVED)"]
    F --> G["Increment Reseller totalEarned<br/>(ResellerAccount - Model 224)"]
    
    subgraph Payout Workflow
        G --> H{"Approved Balance >= Min Threshold<br/>(default: $100.00)?"}
        H -- Yes --> I["Create ResellerPayout Batch<br/>(Model 228 - Status: COMPLETED)"]
        I --> J["Mark Commissions as PAID"]
        I --> K["Increment Reseller totalPaid"]
    end
    
    subgraph Reversal Workflow
        L["Refund or Chargeback Occurs"] --> M["Reverse Commission<br/>(Status: REVERSED)"]
        M --> N["Decrement Reseller totalEarned"]
    end
```

---

## 3. Mathematical Formulas & Precision

All financial calculations use **exact decimal arithmetic** (`Decimal.js` / `Prisma.Decimal` with 2 decimal places precision) to avoid floating-point rounding errors:

$$\text{Commission Amount} = \text{round}\left(\frac{\text{Verified Transaction Amount} \times \text{Commission Rate}}{100}, 2\right)$$

### Example Calculation
- Verified Enterprise Customer Annual Invoice: **\$12,000.00**
- Reseller Gold Tier Commission Rate: **25.00%**
- Commission Calculated: **\$3,000.00**
- Status: `approved` (Available in next payout cycle)

---

## 4. Automatic Chargeback & Refund Reversals

In the event of a customer billing dispute, cancellation within statutory cooling-off periods, or chargeback:
1. `ResellerEcosystemService.reverseCommission(commissionId, reason)` is invoked automatically.
2. `ResellerCommission.status` transitions from `approved` to `reversed`.
3. The exact commission amount is deducted from the reseller's `totalEarned` balance.
4. If a commission was already disbursed in a prior payout, the negative adjustment is carried forward against subsequent earnings.

---

## 5. Payout Batching & Tax Withholding

- **Payout Minimum Threshold:** Configurable per reseller (default: \$100.00).
- **Supported Payout Methods:** Bank Wire Transfer, Stripe Connect, PayPal, Flutterwave Transfer.
- **Tax Withholding Support (`taxWithheld`):** Allows automated withholding of statutory withholding taxes (e.g. 5%–10% WHT in applicable jurisdictions).
- **Immutable Receipts:** Every payout batch generates a cryptographically verifiable reference (`PAYOUT-XXXX-2026`).
