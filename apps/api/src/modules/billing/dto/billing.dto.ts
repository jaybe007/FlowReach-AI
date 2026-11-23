import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  Min,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  BillingCycle,
  PricingModel,
  PlanTier,
  PaymentGateway,
  UsageMetricType,
  FeatureKey,
} from '@flowreach/shared';

// ==================== PLAN DTOS ====================

export class CreatePlanDto {
  @ApiProperty({ description: 'Human-readable name of plan' })
  @IsString()
  name!: string;

  @ApiProperty({ description: 'Unique code identifier e.g. PRO_V1' })
  @IsString()
  code!: string;

  @ApiProperty({ enum: ['free', 'starter', 'professional', 'business', 'enterprise', 'custom'] })
  @IsString()
  tier!: PlanTier;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: ['fixed', 'tiered', 'usage_based', 'hybrid', 'custom'] })
  @IsString()
  pricingModel!: PricingModel;

  @ApiProperty({ default: 'USD' })
  @IsString()
  currency: string = 'USD';

  @ApiProperty({ description: 'Monthly price in currency' })
  @IsNumber()
  @Min(0)
  monthlyPrice: number = 0;

  @ApiProperty({ description: 'Annual price in currency' })
  @IsNumber()
  @Min(0)
  annualPrice: number = 0;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  quarterlyPrice?: number;

  @ApiPropertyOptional({ default: 14 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  trialDays?: number = 14;

  @ApiPropertyOptional({ default: 3 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  gracePeriodDays?: number = 3;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean = true;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber()
  sortOrder?: number = 0;

  @ApiProperty({ description: 'List of enabled feature keys' })
  @IsArray()
  @IsString({ each: true })
  features!: FeatureKey[];

  @ApiProperty({ description: 'Plan resource limits map' })
  @IsObject()
  limits!: Record<string, any>;

  @ApiPropertyOptional({ description: 'Support level' })
  @IsOptional()
  @IsString()
  supportLevel?: string = 'standard';

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class UpdatePlanDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  annualPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  quarterlyPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  trialDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: FeatureKey[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  limits?: Record<string, any>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  supportLevel?: string;
}

export class QueryPlansDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isPublicOnly?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  currency?: string;
}

// ==================== SUBSCRIPTION DTOS ====================

export class SubscribeDto {
  @ApiProperty({ description: 'Target plan ID' })
  @IsString()
  planId!: string;

  @ApiProperty({ enum: ['monthly', 'quarterly', 'annual', 'custom'] })
  @IsString()
  billingCycle: BillingCycle = 'monthly';

  @ApiProperty({ enum: ['paystack', 'stripe', 'manual_bank_transfer'] })
  @IsString()
  preferredGateway: PaymentGateway = 'stripe';

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  seatCount?: number = 1;

  @ApiPropertyOptional({ description: 'Coupon code for discount' })
  @IsOptional()
  @IsString()
  couponCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  callbackUrl?: string;
}

export class ChangePlanDto {
  @ApiProperty({ description: 'New target plan ID' })
  @IsString()
  newPlanId!: string;

  @ApiPropertyOptional({ enum: ['monthly', 'quarterly', 'annual', 'custom'] })
  @IsOptional()
  @IsString()
  billingCycle?: BillingCycle;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  immediate?: boolean = false;
}

export class CancelSubscriptionDto {
  @ApiPropertyOptional({ description: 'Reason for cancellation' })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ default: false, description: 'Cancel immediately vs end of current billing period' })
  @IsOptional()
  @IsBoolean()
  immediate?: boolean = false;
}

export class BillingPreviewDto {
  @ApiProperty({ description: 'Target plan ID to calculate proration and taxes for' })
  @IsString()
  planId!: string;

  @ApiPropertyOptional({ enum: ['monthly', 'quarterly', 'annual', 'custom'] })
  @IsOptional()
  @IsString()
  billingCycle?: BillingCycle = 'monthly';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  couponCode?: string;
}

// ==================== USAGE METERING DTOS ====================

export class RecordUsageDto {
  @ApiProperty({ enum: [
    'discovery_searches',
    'leads_generated',
    'ai_tokens',
    'ai_agent_executions',
    'emails_sent',
    'whatsapp_sent',
    'telegram_messages',
    'workflow_runs',
    'storage_mb',
    'api_calls',
  ] })
  @IsString()
  metric!: UsageMetricType;

  @ApiProperty({ description: 'Increment quantity' })
  @IsNumber()
  @Min(1)
  quantity: number = 1;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  idempotencyKey?: string;

  @ApiPropertyOptional({ default: 'core' })
  @IsOptional()
  @IsString()
  category?: string = 'core';

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class QueryUsageDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  period?: string; // YYYY-MM
}

// ==================== INVOICE & PAYMENT DTOS ====================

export class QueryInvoicesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  limit?: number = 20;
}

export class InitializePaymentDto {
  @ApiPropertyOptional({ description: 'Specific invoice ID to settle' })
  @IsOptional()
  @IsString()
  invoiceId?: string;

  @ApiProperty({ enum: ['paystack', 'stripe', 'manual'] })
  @IsString()
  gateway!: PaymentGateway;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  callbackUrl?: string;
}

export class VerifyPaymentDto {
  @ApiProperty({ description: 'Gateway transaction reference or session ID' })
  @IsString()
  reference!: string;

  @ApiProperty({ enum: ['paystack', 'stripe', 'manual'] })
  @IsString()
  gateway!: PaymentGateway;
}

// ==================== COUPON DTOS ====================

export class CreateCouponDto {
  @ApiProperty({ description: 'Voucher code e.g. BLACKFRIDAY20' })
  @IsString()
  code!: string;

  @ApiProperty()
  @IsString()
  name!: string;

  @ApiProperty({ enum: ['percentage', 'fixed_amount', 'trial_extension'] })
  @IsString()
  discountType: 'percentage' | 'fixed_amount' | 'trial_extension' = 'percentage';

  @ApiProperty({ description: 'Percentage (0-100) or fixed currency amount' })
  @IsNumber()
  @Min(0)
  discountValue: number = 0;

  @ApiPropertyOptional({ default: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string = 'USD';

  @ApiPropertyOptional({ default: 'once' })
  @IsOptional()
  @IsString()
  duration?: string = 'once';

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  maxRedemptions?: number;

  @ApiProperty({ description: 'ISO start date' })
  @IsString()
  validFrom: string = new Date().toISOString();

  @ApiPropertyOptional({ description: 'ISO expiry date' })
  @IsOptional()
  @IsString()
  validUntil?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  applicablePlanCodes?: string[];
}

export class ApplyCouponDto {
  @ApiProperty({ description: 'Voucher code' })
  @IsString()
  code!: string;

  @ApiProperty({ description: 'Plan ID being subscribed to' })
  @IsString()
  planId!: string;
}

// ==================== TAX CONFIG DTOS ====================

export class CreateTaxConfigDto {
  @ApiProperty({ description: '2-letter country code e.g. NG, US, GB' })
  @IsString()
  countryCode!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stateOrProvince?: string;

  @ApiProperty({ description: 'Tax display name e.g. VAT, GST' })
  @IsString()
  taxName!: string;

  @ApiProperty({ description: 'Rate percentage e.g. 7.5 for Nigeria VAT' })
  @IsNumber()
  @Min(0)
  taxRate: number = 7.5;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isInclusive?: boolean = false;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  taxRegistrationNumber?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

// ==================== OPERATING COST DTOS ====================

export class RecordOperatingCostDto {
  @ApiProperty({ description: 'Cost category e.g. ai_tokens, infrastructure_aws, communication_meta' })
  @IsString()
  costCategory!: string;

  @ApiProperty({ description: 'Period YYYY-MM' })
  @IsString()
  period!: string;

  @ApiProperty({ description: 'Measured cost amount in USD' })
  @IsNumber()
  @Min(0)
  measuredCost: number = 0;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedCost?: number = 0;

  @ApiPropertyOptional({ default: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string = 'USD';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

// ==================== SUPER ADMIN OVERRIDE DTOS ====================

export class AdminOverrideEntitlementDto {
  @ApiProperty()
  @IsString()
  organisationId!: string;

  @ApiProperty()
  @IsString()
  featureKey!: string;

  @ApiProperty()
  @IsBoolean()
  isEnabled: boolean = true;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  overrideReason?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  expiresAt?: string;
}
