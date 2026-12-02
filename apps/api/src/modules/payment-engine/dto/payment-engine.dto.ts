// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT ENGINE DTOS
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  IsBoolean,
  IsObject,
  IsArray,
  Min,
  IsIn,
} from 'class-validator';
import {
  PAYMENT_PROVIDER,
  PaymentProviderType,
  PAYMENT_PURPOSE,
  PaymentPurposeType,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
  RECONCILIATION_RESOLUTION_STATUS,
  ReconciliationResolutionStatusType,
} from '@flowreach/shared';

export class InitializePaymentDto {
  @IsIn(SUPPORTED_CURRENCIES)
  @IsNotEmpty()
  currency!: SupportedCurrency;

  @IsString()
  @IsNotEmpty()
  paymentPurpose!: PaymentPurposeType;

  @IsNumber()
  @Min(0.01)
  @IsOptional()
  amountDecimal?: number;

  @IsNumber()
  @IsOptional()
  amountMinor?: number;

  @IsString()
  @IsOptional()
  customerEmail?: string;

  @IsString()
  @IsOptional()
  customerName?: string;

  @IsString()
  @IsOptional()
  customerPhone?: string;

  @IsString()
  @IsOptional()
  customerCountry?: string;

  @IsString()
  @IsOptional()
  subscriptionId?: string;

  @IsString()
  @IsOptional()
  planId?: string;

  @IsString()
  @IsOptional()
  productCode?: string;

  @IsOptional()
  preferredProvider?: PaymentProviderType;

  @IsString()
  @IsOptional()
  callbackUrl?: string;

  @IsString()
  @IsOptional()
  idempotencyKey?: string;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class CancelPaymentDto {
  @IsString()
  @IsNotEmpty()
  reason!: string;
}

export class RefundRequestDto {
  @IsString()
  @IsOptional()
  transactionId?: string;

  @IsString()
  @IsOptional()
  transactionReference?: string;

  @IsNumber()
  @Min(0.01)
  @IsOptional()
  amountDecimal?: number;

  @IsNumber()
  @IsOptional()
  amountMinor?: number;

  @IsString()
  @IsNotEmpty()
  reason!: string;

  @IsBoolean()
  @IsOptional()
  isPartial?: boolean;

  @IsString()
  @IsOptional()
  idempotencyKey?: string;

  @IsBoolean()
  @IsOptional()
  requireApproval?: boolean;
}

export class CreateGatewayConfigDto {
  @IsNotEmpty()
  provider!: PaymentProviderType;

  @IsString()
  @IsNotEmpty()
  displayName!: string;

  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  isLiveMode?: boolean;

  @IsArray()
  @IsOptional()
  supportedCurrencies?: string[];

  @IsArray()
  @IsOptional()
  supportedCountries?: string[];

  @IsString()
  @IsOptional()
  defaultMarket?: string;

  @IsNumber()
  @IsOptional()
  priority?: number;

  @IsString()
  @IsNotEmpty()
  rawCredentialsJson!: string;

  @IsString()
  @IsOptional()
  webhookSecret?: string;
}

export class UpdateGatewayConfigDto {
  @IsString()
  @IsOptional()
  displayName?: string;

  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  isLiveMode?: boolean;

  @IsArray()
  @IsOptional()
  supportedCurrencies?: string[];

  @IsArray()
  @IsOptional()
  supportedCountries?: string[];

  @IsString()
  @IsOptional()
  defaultMarket?: string;

  @IsNumber()
  @IsOptional()
  priority?: number;

  @IsString()
  @IsOptional()
  rawCredentialsJson?: string;

  @IsString()
  @IsOptional()
  webhookSecret?: string;
}

export class RunReconciliationDto {
  @IsOptional()
  provider?: string;

  @IsString()
  @IsOptional()
  periodStart?: string;

  @IsString()
  @IsOptional()
  periodEnd?: string;
}

export class ResolveReconciliationExceptionDto {
  @IsString()
  @IsNotEmpty()
  resolutionStatus!: ReconciliationResolutionStatusType;

  @IsString()
  @IsNotEmpty()
  resolutionNotes!: string;

  @IsString()
  @IsOptional()
  resolutionAction?: 'FORCE_FULFILL' | 'SYNC_STATUS' | 'NONE';
}
