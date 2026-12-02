// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL CATALOGUE TYPES & DTOS
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  CommercialStatus,
  CommercialBillingInterval,
  SupportedCurrency,
  AddonCategory,
  AddonPricingType,
  FeatureCategory,
  FeatureValueType,
} from '../constants/commercial-catalogue.constants';

export interface ICommercialProduct {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  category: string;
  status: CommercialStatus;
  isPublic: boolean;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCommercialProductDto {
  code: string;
  name: string;
  description?: string;
  category?: string;
  status?: CommercialStatus;
  isPublic?: boolean;
  metadata?: Record<string, any>;
}

export interface UpdateCommercialProductDto {
  name?: string;
  description?: string;
  category?: string;
  status?: CommercialStatus;
  isPublic?: boolean;
  metadata?: Record<string, any>;
}

export interface ICommercialPrice {
  id: string;
  planId?: string | null;
  addonId?: string | null;
  currency: SupportedCurrency;
  billingInterval: CommercialBillingInterval;
  amountMinorUnits: string | number | bigint;
  amountDecimal: number | string;
  displayFormatted?: string | null;
  status: CommercialStatus;
  market: string;
  effectiveFrom?: Date | null;
  effectiveTo?: Date | null;
  version: number;
  isPublic: boolean;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCommercialPriceDto {
  planId?: string;
  addonId?: string;
  currency: SupportedCurrency;
  billingInterval: CommercialBillingInterval;
  amountDecimal: number;
  displayFormatted?: string;
  status?: CommercialStatus;
  market?: string;
  effectiveFrom?: string | Date;
  effectiveTo?: string | Date;
  isPublic?: boolean;
  metadata?: Record<string, any>;
}

export interface UpdateCommercialPriceDto {
  amountDecimal?: number;
  displayFormatted?: string;
  status?: CommercialStatus;
  effectiveTo?: string | Date;
  isPublic?: boolean;
  metadata?: Record<string, any>;
}

export interface ICommercialAddon {
  id: string;
  productId?: string | null;
  code: string;
  name: string;
  description?: string | null;
  category: AddonCategory;
  pricingType: AddonPricingType;
  unitName: string;
  minQuantity: number;
  maxQuantity?: number | null;
  status: CommercialStatus;
  isPublic: boolean;
  entitlementEffects: {
    quotaIncrement?: Record<string, number>;
    grantedFeatures?: string[];
    [key: string]: any;
  };
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  prices?: ICommercialPrice[];
}

export interface CreateCommercialAddonDto {
  productId?: string;
  code: string;
  name: string;
  description?: string;
  category: AddonCategory;
  pricingType?: AddonPricingType;
  unitName?: string;
  minQuantity?: number;
  maxQuantity?: number;
  status?: CommercialStatus;
  isPublic?: boolean;
  entitlementEffects?: {
    quotaIncrement?: Record<string, number>;
    grantedFeatures?: string[];
    [key: string]: any;
  };
  metadata?: Record<string, any>;
  initialPrices?: CreateCommercialPriceDto[];
}

export interface UpdateCommercialAddonDto {
  name?: string;
  description?: string;
  category?: AddonCategory;
  pricingType?: AddonPricingType;
  unitName?: string;
  minQuantity?: number;
  maxQuantity?: number;
  status?: CommercialStatus;
  isPublic?: boolean;
  entitlementEffects?: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface ICommercialFeature {
  id: string;
  featureKey: string;
  name: string;
  description?: string | null;
  category: FeatureCategory;
  valueType: FeatureValueType;
  defaultValue: any;
  isPublic: boolean;
  status: CommercialStatus;
  dependencies: string[];
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCommercialFeatureDto {
  featureKey: string;
  name: string;
  description?: string;
  category: FeatureCategory;
  valueType?: FeatureValueType;
  defaultValue?: any;
  isPublic?: boolean;
  status?: CommercialStatus;
  dependencies?: string[];
  metadata?: Record<string, any>;
}

export interface UpdateCommercialFeatureDto {
  name?: string;
  description?: string;
  category?: FeatureCategory;
  valueType?: FeatureValueType;
  defaultValue?: any;
  isPublic?: boolean;
  status?: CommercialStatus;
  dependencies?: string[];
  metadata?: Record<string, any>;
}

export interface ICommercialPlanVersion {
  id: string;
  planId: string;
  version: number;
  changeReason?: string | null;
  snapshot: Record<string, any>;
  publishedByUserId?: string | null;
  publishedAt: Date;
  effectiveFrom?: Date | null;
  effectiveTo?: Date | null;
}

export interface PublishPlanVersionDto {
  changeReason?: string;
  effectiveFrom?: string | Date;
  effectiveTo?: string | Date;
}

export interface ICommercialPlanDetails {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  category: string;
  pricingModel: string;
  status: CommercialStatus;
  version: number;
  currency: string;
  monthlyPrice: number;
  annualPrice: number;
  isPublic: boolean;
  isActive: boolean;
  sortOrder: number;
  features: string[];
  limits: Record<string, any>;
  prices: ICommercialPrice[];
  eligibleAddons: Array<{
    addon: ICommercialAddon;
    isIncludedDefault: boolean;
    maxAllowed?: number | null;
  }>;
  activeVersion?: ICommercialPlanVersion | null;
}

export interface IPlanFeatureMatrix {
  plans: Array<{
    id: string;
    code: string;
    name: string;
    category: string;
    sortOrder: number;
  }>;
  features: Array<{
    featureKey: string;
    name: string;
    category: string;
    valueType: string;
    planValues: Record<string, boolean | number | string>;
  }>;
  quotas: Array<{
    quotaKey: string;
    label: string;
    unit: string;
    planValues: Record<string, number | string>;
  }>;
}

export interface AttachPlanAddonDto {
  addonId: string;
  isIncludedDefault?: boolean;
  maxAllowed?: number;
}
