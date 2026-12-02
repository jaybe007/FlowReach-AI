// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX ENGINE & GLOBAL VAT/GST TYPES
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  TaxJurisdictionType,
  TaxRateType,
  TaxTreatmentType,
  TaxCustomerType,
  TaxExemptionStatusType,
  TaxRegistrationStatusType,
  TaxCalculationSourceType,
  TaxTransactionStatusType,
  TaxFilingPeriodStatusType,
  TaxAuditActionType,
} from '../constants/tax.constants';

export interface TaxJurisdictionDto {
  code: string; // e.g. 'NG', 'US-CA', 'GB', 'DE'
  name: string;
  type: TaxJurisdictionType;
  countryCode: string; // ISO 3166-1 alpha-2
  stateOrProvince?: string;
  city?: string;
  taxAuthorityName: string;
  currency: string;
  parentId?: string;
  isCompoundSupported?: boolean;
  isActive?: boolean;
  metadata?: Record<string, any>;
}

export interface TaxCategoryDto {
  code: string; // e.g. 'SAAS_SUBSCRIPTION', 'DIGITAL_SERVICES', 'CONSULTING', 'EXEMPT_SUPPLIES'
  name: string;
  description?: string;
  isDefault?: boolean;
  metadata?: Record<string, any>;
}

export interface TaxRateDto {
  code: string; // e.g. 'NG_VAT_STANDARD', 'UK_VAT_20', 'US_CA_SALES_TAX'
  name: string;
  jurisdictionId: string;
  categoryId?: string;
  ratePercentage: number; // e.g. 7.50, 20.00
  rateType?: TaxRateType;
  treatment?: TaxTreatmentType;
  isCompound?: boolean;
  compoundPriority?: number;
  effectiveFrom: Date | string;
  effectiveTo?: Date | string;
  isActive?: boolean;
  description?: string;
  metadata?: Record<string, any>;
}

export interface TaxRuleDto {
  name: string;
  jurisdictionId: string;
  sellerCountryCode: string;
  customerType: TaxCustomerType;
  isDigitalService: boolean;
  isB2BReverseChargeEligible: boolean;
  taxRateId: string;
  priority?: number;
  isActive?: boolean;
  metadata?: Record<string, any>;
}

export interface TaxRegistrationDto {
  organisationId: string;
  taxIdNumber: string;
  taxType: string; // 'VAT', 'GST', 'EIN', 'TIN'
  countryCode: string;
  jurisdictionCode?: string;
  legalEntityName: string;
  registeredAddress?: string;
  status?: TaxRegistrationStatusType;
  verificationEvidence?: Record<string, any>;
}

export interface TaxExemptionDto {
  organisationId: string;
  jurisdictionId: string;
  reason: string;
  exemptionPercentage: number; // 100 for full exemption
  certificateNumber?: string;
  issuingAuthority?: string;
  validFrom: Date | string;
  validTo?: Date | string;
  status?: TaxExemptionStatusType;
}

export interface TaxCalculationLineRequest {
  itemId?: string;
  description: string;
  itemType?: string;
  taxCategoryId?: string;
  isTaxInclusive?: boolean;
  quantity: number;
  unitPriceDecimal: number;
  unitPriceMinorUnits?: bigint | string;
  amountMinorUnits?: bigint | string;
  discountMinorUnits?: bigint | string;
}

export interface TaxCalculationRequest {
  organisationId: string;
  currency: string;
  customerCountryCode: string;
  customerStateOrProvince?: string;
  customerPostalCode?: string;
  customerTaxId?: string;
  customerType?: TaxCustomerType;
  isTaxInclusive?: boolean;
  discountAfterTax?: boolean;
  transactionDate?: Date | string;
  idempotencyKey?: string;
  sourceType: TaxCalculationSourceType;
  sourceId?: string;
  lines: TaxCalculationLineRequest[];
}

export interface TaxCalculationLineResult {
  itemId?: string;
  description: string;
  taxCategoryId?: string;
  taxRateId?: string;
  taxRateCode?: string;
  taxRatePercentage: number;
  taxableBaseMinorUnits: bigint;
  taxableBaseDecimal: number;
  taxMinorUnits: bigint;
  taxDecimal: number;
  isExempt: boolean;
  isReverseCharge: boolean;
}

export interface TaxCalculationResult {
  calculationId?: string;
  currency: string;
  subtotalMinorUnits: bigint;
  subtotalDecimal: number;
  discountMinorUnits: bigint;
  discountDecimal: number;
  taxableBaseMinorUnits?: bigint;
  taxableBaseDecimal?: number;
  taxMinorUnits: bigint;
  taxDecimal: number;
  totalMinorUnits: bigint;
  totalDecimal: number;
  isTaxInclusive: boolean;
  jurisdictionCode?: string;
  applicableRuleName?: string;
  lines: TaxCalculationLineResult[];
  snapshotHash?: string;
}
