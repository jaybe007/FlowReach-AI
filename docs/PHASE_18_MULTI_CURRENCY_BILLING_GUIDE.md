# FlowReach AI — Phase 18: Global Multi-Currency Financial Engine Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_MULTI_CURRENCY_BILLING_GUIDE.md`  

---

## 1. Executive Summary

Operating internationally requires robust multi-currency capabilities. When transactions occur across Nigeria (NGN), the United Kingdom (GBP), Europe (EUR), North America (USD, CAD), and the Middle East (AED), exchange-rate volatility and currency conversion must be handled with strict auditability.

Phase 18 introduces the **Global Multi-Currency Financial Engine** designed around financial immutability.

---

## 2. Core Currency Principles

1. **Transaction Currency Immutability:** The original currency and original gross amount of every invoice, payment, and refund are permanently recorded. They are **never** silently overwritten or altered when exchange rates change.
2. **Three-Tier Currency Separation:**
   - **Transaction Currency:** The currency charged to the customer (e.g. NGN on Paystack, GBP on Stripe).
   - **Settlement Currency:** The currency deposited into Cloud Current International Limited's bank accounts.
   - **Reporting Currency:** The consolidated currency (USD standard) used for platform financial dashboards.
3. **Timestamped FX Rate Ledger (`ExchangeRateRecord` - Model 230):** Every conversion cites the exact rate, source, and timestamp used at the moment of conversion.

---

## 3. Supported Global Currencies (`GlobalCurrencySetting` - Model 229)

```prisma
model GlobalCurrencySetting {
  id                    String    @id @default(uuid())
  currencyCode          String    @unique @map("currency_code")
  currencyName          String    @map("currency_name")
  currencySymbol        String    @map("currency_symbol")
  decimalPlaces         Int       @default(2) @map("decimal_places")
  isBillingEnabled      Boolean   @default(true) @map("is_billing_enabled")
  isSettlementSupported Boolean   @default(true) @map("is_settlement_supported")
}
```

### Initial Currency Roster

| Currency Code | Currency Name | Symbol | Decimal Places | Billing Active | Settlement Active |
| :---: | :--- | :---: | :---: | :---: | :---: |
| **USD** | US Dollar | \$ | 2 | Yes | Yes |
| **EUR** | Euro | € | 2 | Yes | Yes |
| **GBP** | British Pound | £ | 2 | Yes | Yes |
| **NGN** | Nigerian Naira | ₦ | 2 | Yes | Yes |
| **CAD** | Canadian Dollar | CA\$ | 2 | Yes | Yes |
| **AUD** | Australian Dollar | A\$ | 2 | Yes | Yes |
| **GHS** | Ghanaian Cedi | GH₵ | 2 | Yes | Yes |
| **ZAR** | South African Rand | R | 2 | Yes | Yes |
| **KES** | Kenyan Shilling | KSh | 2 | Yes | Yes |
| **AED** | UAE Dirham | د.إ | 2 | Yes | Yes |

---

## 4. Conversion Algorithm & Auditable Evidence

```typescript
// Example: Converting $100.00 USD to GBP with Rate Evidence
const result = await globalCurrencyPricingService.convertCurrency(100.0, 'USD', 'GBP');
/*
Output:
{
  originalAmount: 100.0,
  originalCurrency: 'USD',
  convertedAmount: 79.0,
  targetCurrency: 'GBP',
  exchangeRate: 0.79,
  rateTimestamp: '2026-11-24T12:00:00Z'
}
*/
```

All reporting conversions display the source rate and timestamp on executive dashboards, providing full compliance with international accounting standards (IFRS 21 / US GAAP ASC 830).
