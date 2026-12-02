// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX ENGINE & GLOBAL VAT/GST CONSTANTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

export const TAX_JURISDICTION_TYPE = {
  COUNTRY: 'COUNTRY',
  STATE_PROVINCE: 'STATE_PROVINCE',
  COUNTY: 'COUNTY',
  CITY: 'CITY',
  SPECIAL_DISTRICT: 'SPECIAL_DISTRICT',
} as const;

export type TaxJurisdictionType = (typeof TAX_JURISDICTION_TYPE)[keyof typeof TAX_JURISDICTION_TYPE];

export const TAX_RATE_TYPE = {
  PERCENTAGE: 'PERCENTAGE',
  FIXED_AMOUNT: 'FIXED_AMOUNT',
} as const;

export type TaxRateType = (typeof TAX_RATE_TYPE)[keyof typeof TAX_RATE_TYPE];

export const TAX_TREATMENT = {
  EXCLUSIVE: 'EXCLUSIVE',
  INCLUSIVE: 'INCLUSIVE',
  COMPOUND: 'COMPOUND',
} as const;

export type TaxTreatmentType = (typeof TAX_TREATMENT)[keyof typeof TAX_TREATMENT];

export const TAX_CUSTOMER_TYPE = {
  BUSINESS_B2B: 'BUSINESS_B2B',
  INDIVIDUAL_B2C: 'INDIVIDUAL_B2C',
} as const;

export type TaxCustomerType = (typeof TAX_CUSTOMER_TYPE)[keyof typeof TAX_CUSTOMER_TYPE];

export const TAX_EXEMPTION_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
} as const;

export type TaxExemptionStatusType = (typeof TAX_EXEMPTION_STATUS)[keyof typeof TAX_EXEMPTION_STATUS];

export const TAX_REGISTRATION_STATUS = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
} as const;

export type TaxRegistrationStatusType = (typeof TAX_REGISTRATION_STATUS)[keyof typeof TAX_REGISTRATION_STATUS];

export const TAX_CALCULATION_SOURCE = {
  INVOICE_INITIAL: 'INVOICE_INITIAL',
  INVOICE_RENEWAL: 'INVOICE_RENEWAL',
  MANUAL_INVOICE: 'MANUAL_INVOICE',
  CREDIT_NOTE_REVERSAL: 'CREDIT_NOTE_REVERSAL',
  API_SIMULATION: 'API_SIMULATION',
} as const;

export type TaxCalculationSourceType = (typeof TAX_CALCULATION_SOURCE)[keyof typeof TAX_CALCULATION_SOURCE];

export const TAX_TRANSACTION_STATUS = {
  CALCULATED: 'CALCULATED',
  INVOICED: 'INVOICED',
  COLLECTED: 'COLLECTED',
  REVERSED: 'REVERSED',
  EXEMPT: 'EXEMPT',
} as const;

export type TaxTransactionStatusType = (typeof TAX_TRANSACTION_STATUS)[keyof typeof TAX_TRANSACTION_STATUS];

export const TAX_FILING_PERIOD_STATUS = {
  OPEN: 'OPEN',
  LOCKED: 'LOCKED',
  FILED: 'FILED',
  AMENDED: 'AMENDED',
} as const;

export type TaxFilingPeriodStatusType = (typeof TAX_FILING_PERIOD_STATUS)[keyof typeof TAX_FILING_PERIOD_STATUS];

export const TAX_AUDIT_ACTION = {
  RATE_CREATED: 'tax.rate_created',
  RATE_UPDATED: 'tax.rate_updated',
  RATE_VERSIONED: 'tax.rate_versioned',
  JURISDICTION_CREATED: 'tax.jurisdiction_created',
  JURISDICTION_UPDATED: 'tax.jurisdiction_updated',
  RULE_CREATED: 'tax.rule_created',
  RULE_UPDATED: 'tax.rule_updated',
  TAX_CALCULATED: 'tax.calculated',
  REGISTRATION_CREATED: 'tax.registration_created',
  REGISTRATION_VERIFIED: 'tax.registration_verified',
  EXEMPTION_SUBMITTED: 'tax.exemption_submitted',
  EXEMPTION_APPROVED: 'tax.exemption_approved',
  EXEMPTION_REJECTED: 'tax.exemption_rejected',
  REVERSAL_APPLIED: 'tax.reversal_applied',
  REPORT_GENERATED: 'tax.report_generated',
} as const;

export type TaxAuditActionType = (typeof TAX_AUDIT_ACTION)[keyof typeof TAX_AUDIT_ACTION];
