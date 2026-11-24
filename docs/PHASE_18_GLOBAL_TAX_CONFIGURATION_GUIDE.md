# FlowReach AI — Phase 18: Global Tax & Invoice Configuration Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_GLOBAL_TAX_CONFIGURATION_GUIDE.md`  

---

## 1. Executive Summary

Enterprise SaaS platforms must correctly assess, calculate, collect, and report statutory sales taxes, Value Added Tax (VAT), and Goods & Services Tax (GST) across international jurisdictions without hardcoding rates into application code.

Phase 18 introduces the **Global Tax & Invoice Engine (`GlobalTaxRule` - Model 233)**.

---

## 2. Tax Model & Jurisdiction Rule Schema

```prisma
model GlobalTaxRule {
  id                    String    @id @default(uuid())
  jurisdictionCode      String    @unique @map("jurisdiction_code")
  taxName               String    @map("tax_name")
  taxRate               Decimal   @db.Decimal(5, 2) @map("tax_rate")
  isInclusive           Boolean   @default(false) @map("is_inclusive")
  taxIdType             String?   @map("tax_id_type")
  requiresTaxId         Boolean   @default(false) @map("requires_tax_id")
  isActive              Boolean   @default(true) @map("is_active")
}
```

### Reference Jurisdiction Rules

| Jurisdiction Code | Territory | Tax Name | Standard Rate | Pricing Mode | Tax ID Type |
| :---: | :--- | :---: | :---: | :---: | :---: |
| **NG** | Nigeria | VAT | 7.50% | Exclusive (Added) | TIN |
| **GB** | United Kingdom | VAT | 20.00% | Exclusive (B2B) | VAT Reg No |
| **EU** | European Union | VAT (Cross-Border) | 21.00% avg | Exclusive / Reverse Charge | EU VAT ID |
| **US-NY** | United States (New York) | Sales Tax | 8.875% | Exclusive (Added) | Resale Certificate |
| **AE** | United Arab Emirates | VAT | 5.00% | Inclusive (B2C) / Exclusive (B2B) | TRN |

---

## 3. Calculation Mathematical Models

### 3.1 Tax-Exclusive Pricing (Tax Added on Top)
$$\text{Tax Amount} = \text{round}\left(\text{Subtotal} \times \frac{\text{Tax Rate}}{100}, 2\right)$$
$$\text{Total Invoice Amount} = \text{Subtotal} + \text{Tax Amount}$$

### 3.2 Tax-Inclusive Pricing (Tax Embedded in Price)
$$\text{Tax Amount} = \text{round}\left(\text{Subtotal} - \frac{\text{Subtotal}}{1 + \frac{\text{Tax Rate}}{100}}, 2\right)$$
$$\text{Total Invoice Amount} = \text{Subtotal}$$

---

## 4. B2B Reverse Charge & Exemption Validation

- **Reverse Charge Mechanism (EU/UK B2B):** When a business customer enters a verified, valid VAT registration number, `isExempt` is flagged as `true`. Tax is assessed at **0.00%**, and statutory text is printed on the invoice:  
  *“VAT Reverse Charged under statutory cross-border B2B digital services rules.”*
- **Credit Notes:** When invoices are refunded, credit notes automatically reverse calculated tax liabilities with matching tax rate references.
