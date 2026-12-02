// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL CATALOGUE DTOS
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsEnum,
  IsArray,
  IsObject,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  COMMERCIAL_STATUS,
  CommercialStatus,
  COMMERCIAL_BILLING_INTERVAL,
  CommercialBillingInterval,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
  ADDON_CATEGORY,
  AddonCategory,
  ADDON_PRICING_TYPE,
  AddonPricingType,
  FEATURE_CATEGORY,
  FeatureCategory,
  FEATURE_VALUE_TYPE,
  FeatureValueType,
} from '@flowreach/shared';

// ============================================================================
// PRODUCT DTOS
// ============================================================================
export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsEnum(COMMERCIAL_STATUS)
  @IsOptional()
  status?: CommercialStatus;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateProductDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsEnum(COMMERCIAL_STATUS)
  @IsOptional()
  status?: CommercialStatus;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

// ============================================================================
// PRICE BOOK DTOS
// ============================================================================
export class CreatePriceDto {
  @IsString()
  @IsOptional()
  planId?: string;

  @IsString()
  @IsOptional()
  addonId?: string;

  @IsEnum(SUPPORTED_CURRENCIES)
  currency!: SupportedCurrency;

  @IsEnum(COMMERCIAL_BILLING_INTERVAL)
  billingInterval!: CommercialBillingInterval;

  @IsNumber()
  @Min(0)
  amountDecimal!: number;

  @IsString()
  @IsOptional()
  displayFormatted?: string;

  @IsEnum(COMMERCIAL_STATUS)
  @IsOptional()
  status?: CommercialStatus;

  @IsString()
  @IsOptional()
  market?: string;

  @IsString()
  @IsOptional()
  effectiveFrom?: string;

  @IsString()
  @IsOptional()
  effectiveTo?: string;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdatePriceDto {
  @IsNumber()
  @Min(0)
  @IsOptional()
  amountDecimal?: number;

  @IsString()
  @IsOptional()
  displayFormatted?: string;

  @IsEnum(COMMERCIAL_STATUS)
  @IsOptional()
  status?: CommercialStatus;

  @IsString()
  @IsOptional()
  effectiveTo?: string;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

// ============================================================================
// ADDON DTOS
// ============================================================================
export class CreateAddonDto {
  @IsString()
  @IsOptional()
  productId?: string;

  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(ADDON_CATEGORY)
  @IsOptional()
  category?: AddonCategory;

  @IsEnum(ADDON_PRICING_TYPE)
  @IsOptional()
  pricingType?: AddonPricingType;

  @IsString()
  @IsOptional()
  unitName?: string;

  @IsNumber()
  @Min(1)
  @IsOptional()
  minQuantity?: number;

  @IsNumber()
  @IsOptional()
  maxQuantity?: number;

  @IsEnum(COMMERCIAL_STATUS)
  @IsOptional()
  status?: CommercialStatus;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsObject()
  @IsOptional()
  entitlementEffects?: Record<string, any>;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @IsArray()
  @IsOptional()
  @Type(() => CreatePriceDto)
  initialPrices?: CreatePriceDto[];
}

export class UpdateAddonDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(ADDON_CATEGORY)
  @IsOptional()
  category?: AddonCategory;

  @IsEnum(ADDON_PRICING_TYPE)
  @IsOptional()
  pricingType?: AddonPricingType;

  @IsString()
  @IsOptional()
  unitName?: string;

  @IsNumber()
  @Min(1)
  @IsOptional()
  minQuantity?: number;

  @IsNumber()
  @IsOptional()
  maxQuantity?: number;

  @IsEnum(COMMERCIAL_STATUS)
  @IsOptional()
  status?: CommercialStatus;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsObject()
  @IsOptional()
  entitlementEffects?: Record<string, any>;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class AttachPlanAddonDto {
  @IsString()
  @IsNotEmpty()
  addonId!: string;

  @IsBoolean()
  @IsOptional()
  isIncludedDefault?: boolean;

  @IsNumber()
  @IsOptional()
  maxAllowed?: number;
}

// ============================================================================
// PLAN DTOS
// ============================================================================
export class CreateCommercialPlanDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  pricingModel?: string;

  @IsString()
  @IsOptional()
  productId?: string;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsNumber()
  @IsOptional()
  sortOrder?: number;

  @IsArray()
  @IsOptional()
  features?: string[];

  @IsObject()
  @IsOptional()
  limits?: Record<string, any>;

  @IsString()
  @IsOptional()
  supportLevel?: string;

  @IsNumber()
  @IsOptional()
  trialDurationDays?: number;

  @IsNumber()
  @IsOptional()
  gracePeriodDays?: number;

  @IsString()
  @IsOptional()
  market?: string;

  @IsBoolean()
  @IsOptional()
  isCustom?: boolean;

  @IsArray()
  @IsOptional()
  @Type(() => CreatePriceDto)
  prices?: CreatePriceDto[];
}

export class UpdateCommercialPlanDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsEnum(COMMERCIAL_STATUS)
  @IsOptional()
  status?: CommercialStatus;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsNumber()
  @IsOptional()
  sortOrder?: number;

  @IsArray()
  @IsOptional()
  features?: string[];

  @IsObject()
  @IsOptional()
  limits?: Record<string, any>;

  @IsString()
  @IsOptional()
  supportLevel?: string;

  @IsString()
  @IsOptional()
  market?: string;

  @IsBoolean()
  @IsOptional()
  isCustom?: boolean;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class PublishPlanVersionDto {
  @IsString()
  @IsOptional()
  changeReason?: string;

  @IsString()
  @IsOptional()
  effectiveFrom?: string;

  @IsString()
  @IsOptional()
  effectiveTo?: string;
}

// ============================================================================
// FEATURE DTOS
// ============================================================================
export class CreateFeatureDto {
  @IsString()
  @IsNotEmpty()
  featureKey!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(FEATURE_CATEGORY)
  @IsOptional()
  category?: FeatureCategory;

  @IsEnum(FEATURE_VALUE_TYPE)
  @IsOptional()
  valueType?: FeatureValueType;

  @IsOptional()
  defaultValue?: any;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsEnum(COMMERCIAL_STATUS)
  @IsOptional()
  status?: CommercialStatus;

  @IsArray()
  @IsOptional()
  dependencies?: string[];

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateFeatureDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(FEATURE_CATEGORY)
  @IsOptional()
  category?: FeatureCategory;

  @IsEnum(FEATURE_VALUE_TYPE)
  @IsOptional()
  valueType?: FeatureValueType;

  @IsOptional()
  defaultValue?: any;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsEnum(COMMERCIAL_STATUS)
  @IsOptional()
  status?: CommercialStatus;

  @IsArray()
  @IsOptional()
  dependencies?: string[];

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

// ============================================================================
// QUERY DTOS
// ============================================================================
export class CatalogueQueryDto {
  @IsString()
  @IsOptional()
  currency?: string;

  @IsString()
  @IsOptional()
  market?: string;

  @IsString()
  @IsOptional()
  interval?: string;

  @IsBoolean()
  @IsOptional()
  includeAddons?: boolean;
}
