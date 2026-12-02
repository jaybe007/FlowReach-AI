// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX ENGINE DTOS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsObject,
  IsArray,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  TaxJurisdictionType,
  TaxRateType,
  TaxTreatmentType,
  TaxCustomerType,
  TaxExemptionStatusType,
  TaxRegistrationStatusType,
  TaxCalculationSourceType,
} from '@flowreach/shared';

// ------------------------------------------------------------------------------
// JURISDICTION & RATE DTOS
// ------------------------------------------------------------------------------

export class CreateTaxJurisdictionDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  type?: TaxJurisdictionType;

  @IsString()
  @IsNotEmpty()
  countryCode!: string;

  @IsString()
  @IsOptional()
  stateOrProvince?: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsNotEmpty()
  taxAuthorityName!: string;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsString()
  @IsOptional()
  parentId?: string;

  @IsBoolean()
  @IsOptional()
  isCompoundSupported?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateTaxJurisdictionDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  taxAuthorityName?: string;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsBoolean()
  @IsOptional()
  isCompoundSupported?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class CreateTaxCategoryDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}

export class CreateTaxRateDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  jurisdictionId!: string;

  @IsString()
  @IsOptional()
  categoryId?: string;

  @IsNumber()
  @Min(0)
  ratePercentage!: number;

  @IsString()
  @IsOptional()
  rateType?: TaxRateType;

  @IsString()
  @IsOptional()
  treatment?: TaxTreatmentType;

  @IsBoolean()
  @IsOptional()
  isCompound?: boolean;

  @IsNumber()
  @IsOptional()
  compoundPriority?: number;

  @IsNotEmpty()
  effectiveFrom!: string | Date;

  @IsOptional()
  effectiveTo?: string | Date;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsString()
  @IsOptional()
  description?: string;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateTaxRateDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  ratePercentage?: number;

  @IsString()
  @IsOptional()
  treatment?: TaxTreatmentType;

  @IsBoolean()
  @IsOptional()
  isCompound?: boolean;

  @IsNumber()
  @IsOptional()
  compoundPriority?: number;

  @IsOptional()
  effectiveFrom?: string | Date;

  @IsOptional()
  effectiveTo?: string | Date;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  changeReason?: string;
}

export class CreateTaxRuleDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  jurisdictionId!: string;

  @IsString()
  @IsOptional()
  sellerCountryCode?: string;

  @IsString()
  @IsOptional()
  customerType?: TaxCustomerType;

  @IsBoolean()
  @IsOptional()
  isDigitalService?: boolean;

  @IsBoolean()
  @IsOptional()
  isB2BReverseChargeEligible?: boolean;

  @IsString()
  @IsNotEmpty()
  taxRateId!: string;

  @IsNumber()
  @IsOptional()
  priority?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsObject()
  @IsOptional()
  conditions?: Record<string, any>;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateTaxRuleDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  sellerCountryCode?: string;

  @IsString()
  @IsOptional()
  customerType?: TaxCustomerType;

  @IsBoolean()
  @IsOptional()
  isDigitalService?: boolean;

  @IsBoolean()
  @IsOptional()
  isB2BReverseChargeEligible?: boolean;

  @IsString()
  @IsOptional()
  taxRateId?: string;

  @IsNumber()
  @IsOptional()
  priority?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsObject()
  @IsOptional()
  conditions?: Record<string, any>;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

// ------------------------------------------------------------------------------
// REGISTRATION & EXEMPTION DTOS
// ------------------------------------------------------------------------------

export class CreateTaxRegistrationDto {
  @IsString()
  @IsOptional()
  organisationId?: string;

  @IsString()
  @IsNotEmpty()
  taxIdNumber!: string;

  @IsString()
  @IsOptional()
  taxType?: string;

  @IsString()
  @IsNotEmpty()
  countryCode!: string;

  @IsString()
  @IsOptional()
  jurisdictionCode?: string;

  @IsString()
  @IsNotEmpty()
  legalEntityName!: string;

  @IsString()
  @IsOptional()
  registeredAddress?: string;

  @IsString()
  @IsOptional()
  billingProfileId?: string;
}

export class VerifyTaxRegistrationDto {
  @IsString()
  @IsNotEmpty()
  status!: TaxRegistrationStatusType;

  @IsString()
  @IsOptional()
  verificationProvider?: string;

  @IsObject()
  @IsOptional()
  verificationEvidence?: Record<string, any>;
}

export class CreateTaxExemptionDto {
  @IsString()
  @IsOptional()
  organisationId?: string;

  @IsString()
  @IsNotEmpty()
  jurisdictionId!: string;

  @IsString()
  @IsNotEmpty()
  reason!: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  exemptionPercentage?: number;

  @IsString()
  @IsOptional()
  certificateNumber?: string;

  @IsString()
  @IsOptional()
  issuingAuthority?: string;

  @IsNotEmpty()
  validFrom!: string | Date;

  @IsOptional()
  validTo?: string | Date;

  @IsString()
  @IsOptional()
  billingProfileId?: string;
}

export class ReviewTaxExemptionDto {
  @IsString()
  @IsNotEmpty()
  status!: TaxExemptionStatusType; // 'APPROVED' or 'REJECTED'

  @IsString()
  @IsOptional()
  reviewNotes?: string;
}

export class UploadExemptionCertificateDto {
  @IsString()
  @IsNotEmpty()
  certificateNumber!: string;

  @IsString()
  @IsNotEmpty()
  documentUrl!: string;

  @IsString()
  @IsNotEmpty()
  filename!: string;

  @IsNumber()
  @Min(1)
  fileSize!: number;

  @IsString()
  @IsOptional()
  mimeType?: string;

  @IsString()
  @IsNotEmpty()
  contentHash!: string;
}

// ------------------------------------------------------------------------------
// CALCULATION DTOS
// ------------------------------------------------------------------------------

export class CalculateTaxLineDto {
  @IsString()
  @IsOptional()
  itemId?: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsString()
  @IsOptional()
  itemType?: string;

  @IsString()
  @IsOptional()
  taxCategoryId?: string;

  @IsNumber()
  @Min(0.01)
  quantity!: number;

  @IsNumber()
  @Min(0)
  unitPriceDecimal!: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  discountDecimal?: number;
}

export class CalculateTaxDto {
  @IsString()
  @IsOptional()
  organisationId?: string;

  @IsString()
  @IsNotEmpty()
  currency!: string;

  @IsString()
  @IsNotEmpty()
  customerCountryCode!: string;

  @IsString()
  @IsOptional()
  customerStateOrProvince?: string;

  @IsString()
  @IsOptional()
  customerPostalCode?: string;

  @IsString()
  @IsOptional()
  customerTaxId?: string;

  @IsString()
  @IsOptional()
  customerType?: TaxCustomerType;

  @IsBoolean()
  @IsOptional()
  isTaxInclusive?: boolean;

  @IsString()
  @IsOptional()
  sourceType?: TaxCalculationSourceType;

  @IsString()
  @IsOptional()
  sourceId?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CalculateTaxLineDto)
  lines!: CalculateTaxLineDto[];
}

export class SimulateTaxCalculationDto {
  @IsString()
  @IsOptional()
  currency?: string;

  @IsString()
  @IsNotEmpty()
  customerCountryCode!: string;

  @IsString()
  @IsOptional()
  customerStateOrProvince?: string;

  @IsString()
  @IsOptional()
  customerPostalCode?: string;

  @IsString()
  @IsOptional()
  customerTaxId?: string;

  @IsString()
  @IsOptional()
  customerType?: TaxCustomerType;

  @IsBoolean()
  @IsOptional()
  isTaxInclusive?: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CalculateTaxLineDto)
  lines!: CalculateTaxLineDto[];
}
