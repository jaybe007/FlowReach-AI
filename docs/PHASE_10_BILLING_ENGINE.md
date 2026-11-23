# PHASE 10: AUTOMATED BILLING ENGINE, INVOICING AND TAXATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  

---

## 1. Automated Invoice Generation

FlowReach AI generates compliant financial invoices for:
1. Subscription cycle activations and automated renewals (`subscription`).
2. Monthly metered usage overages (`usage_overage`).
3. Plan upgrades with proration credits (`plan_upgrade_proration`).
4. Credit notes and refunds (`credit_note`).

### Sequential Invoice Numbering
Every invoice receives an immutable unique identifier:
$$\text{INV-YYYYMM-XXXX}$$
(e.g., `INV-202611-8491`), ensuring chronological auditing for tax compliance.

---

## 2. Multi-Jurisdictional Tax Framework

`SaasTaxService` provides multi-country tax calculations:
- **Nigeria:** 7.50% Value Added Tax (VAT)
- **United Kingdom:** 20.00% VAT
- **United States:** Configurable state/local sales tax (default 7.25%)
- **South Africa:** 15.00% VAT
- **Kenya:** 16.00% VAT
- **Ghana:** 15.00% VAT
- **European Union:** Country-specific VAT rates (e.g. Germany 19.00% MwSt)

Tax can be configured as **Exclusive** (added on top of subtotal) or **Inclusive** (subsumed within plan price).

---

## 3. Financial Calculation Precision Standard

All invoice arithmetic adheres to zero-float Decimal logic:
$$\text{Subtotal} = \sum (\text{Quantity}_i \times \text{UnitPrice}_i)$$
$$\text{Discounted Subtotal} = \max(0, \text{Subtotal} - \text{DiscountAmount})$$
$$\text{Tax Amount} = \text{round}\left(\frac{\text{Discounted Subtotal} \times \text{TaxRate}}{100}, 2\right)$$
$$\text{Total Amount} = \text{Discounted Subtotal} + \text{Tax Amount}$$
$$\text{Balance Due} = \max(0, \text{Total Amount} - \text{PaidAmount})$$
