// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 12: COLLECTIONS, RENEWALS & DUNNING DTOS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export class UpsertDunningPolicyDto {
  @IsString()
  @MinLength(2)
  code!: string;

  @IsString()
  @MinLength(3)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(90)
  gracePeriodDays!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  maxRetryAttempts!: number;

  @IsArray()
  @ArrayMinSize(1)
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  retryScheduleDays!: number[];

  @IsOptional()
  @IsBoolean()
  autoSuspendOnExhaustion?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  autoCancelAfterSuspendDays?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  notifyChannels?: string[];
}

export class InitiateDunningDto {
  @IsString()
  subscriptionId!: string;

  @IsOptional()
  @IsString()
  invoiceId?: string;

  @IsOptional()
  @IsString()
  policyId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  amountDueMinorUnits?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  failureCode?: string;

  @IsOptional()
  @IsString()
  failureMessage?: string;
}

export class ExecuteDunningRetryDto {
  @IsBoolean()
  paymentSucceeded!: boolean;

  @IsOptional()
  @IsString()
  failureCode?: string;

  @IsOptional()
  @IsString()
  failureMessage?: string;

  @IsOptional()
  @IsString()
  paymentReference?: string;
}

export class PauseDunningDto {
  @IsString()
  @MinLength(4)
  pauseReason!: string;

  @IsOptional()
  @IsString()
  pausedUntil?: string;
}

export class DispatchRenewalRemindersDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  windowDays?: number;

  @IsOptional()
  @IsBoolean()
  dryRun?: boolean;
}

export class SendCommercialNotificationDto {
  @IsString()
  organisationId!: string;

  @IsOptional()
  @IsString()
  subscriptionId?: string;

  @IsOptional()
  @IsString()
  invoiceId?: string;

  @IsOptional()
  @IsString()
  dunningRecordId?: string;

  @IsString()
  @IsIn([
    'RENEWAL_UPCOMING_14D',
    'RENEWAL_UPCOMING_7D',
    'RENEWAL_UPCOMING_3D',
    'RENEWAL_SUCCEEDED',
    'PAYMENT_FAILED_RETRY',
    'PAYMENT_FAILED_FINAL_WARNING',
    'SUBSCRIPTION_SUSPENDED_NONPAYMENT',
    'DUNNING_RECOVERED',
    'INVOICE_OVERDUE_REMINDER',
    'TRIAL_ENDING_SOON',
    'LICENCE_EXPIRING_SOON',
  ])
  eventType!: string;

  @IsOptional()
  @IsString()
  @IsIn(['EMAIL', 'IN_APP', 'WEBHOOK'])
  channel?: 'EMAIL' | 'IN_APP' | 'WEBHOOK';

  @IsOptional()
  @IsString()
  recipientEmail?: string;

  @IsString()
  @MinLength(3)
  subject!: string;

  @IsString()
  @MinLength(5)
  bodyPreview!: string;

  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}
