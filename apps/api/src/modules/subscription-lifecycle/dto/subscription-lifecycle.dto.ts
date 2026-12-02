// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION LIFECYCLE DTOS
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
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  SUBSCRIPTION_STATUS,
  SubscriptionStatusType,
  CANCELLATION_TYPE,
  CancellationType,
  CHURN_CATEGORY,
  ChurnCategory,
  COMMERCIAL_BILLING_INTERVAL,
  CommercialBillingInterval,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from '@flowreach/shared';

export class SelectedAddonDto {
  @IsString()
  @IsNotEmpty()
  addonId!: string;

  @IsNumber()
  @Min(1)
  quantity!: number;
}

export class CreateSubscriptionRequestDto {
  @IsString()
  @IsNotEmpty()
  planId!: string;

  @IsEnum(COMMERCIAL_BILLING_INTERVAL)
  @IsOptional()
  billingCycle?: CommercialBillingInterval;

  @IsEnum(SUPPORTED_CURRENCIES)
  @IsOptional()
  currency?: SupportedCurrency;

  @IsBoolean()
  @IsOptional()
  withTrial?: boolean;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => SelectedAddonDto)
  selectedAddons?: SelectedAddonDto[];

  @IsString()
  @IsOptional()
  preferredGateway?: string;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class PlanUpgradeRequestDto {
  @IsString()
  @IsNotEmpty()
  targetPlanId!: string;

  @IsEnum(COMMERCIAL_BILLING_INTERVAL)
  @IsOptional()
  targetBillingInterval?: CommercialBillingInterval;

  @IsBoolean()
  @IsOptional()
  isImmediate?: boolean;
}

export class PlanDowngradeRequestDto {
  @IsString()
  @IsNotEmpty()
  targetPlanId!: string;

  @IsEnum(COMMERCIAL_BILLING_INTERVAL)
  @IsOptional()
  targetBillingInterval?: CommercialBillingInterval;

  @IsBoolean()
  @IsOptional()
  confirmUsageLossAcknowledgement?: boolean;
}

export class CancelSubscriptionRequestDto {
  @IsString()
  @IsNotEmpty()
  reason!: string;

  @IsBoolean()
  @IsOptional()
  immediate?: boolean;

  @IsString()
  @IsOptional()
  customerFeedback?: string;

  @IsEnum(CHURN_CATEGORY)
  @IsOptional()
  churnCategory?: ChurnCategory;
}

export class SuspendSubscriptionRequestDto {
  @IsString()
  @IsNotEmpty()
  reason!: string;

  @IsArray()
  @IsOptional()
  suspensionRestrictions?: string[];

  @IsString()
  @IsOptional()
  expectedReviewDate?: string;
}

export class ReactivateSubscriptionRequestDto {
  @IsString()
  @IsNotEmpty()
  reason!: string;
}

export class AddonPurchaseRequestDto {
  @IsString()
  @IsNotEmpty()
  addonId!: string;

  @IsNumber()
  @Min(1)
  @IsOptional()
  quantity?: number;
}
