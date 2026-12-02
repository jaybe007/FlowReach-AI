// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 11: REVENUE INTELLIGENCE & FINANCIAL REPORTING DTOS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class ComputeDailySnapshotDto {
  @IsOptional()
  @IsString()
  snapshotDate?: string;

  @IsOptional()
  @IsString()
  currency?: string;
}

export class JournalLineInputDto {
  @IsString()
  @IsIn(['DEBIT', 'CREDIT'])
  entryType!: 'DEBIT' | 'CREDIT';

  @IsString()
  @IsIn(['1000', '1100', '2100', '2200', '4000', '4100', '4200', '4900', '5100'])
  accountCode!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  amountMinorUnits!: number;

  @IsOptional()
  @IsString()
  description?: string;
}

export class PostBalancedJournalDto {
  @IsOptional()
  @IsString()
  organisationId?: string;

  @IsOptional()
  @IsString()
  invoiceId?: string;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsString()
  @IsIn(['INVOICE', 'PAYMENT', 'REFUND', 'CREDIT_NOTE', 'TAX_REMITTANCE', 'ADJUSTMENT'])
  referenceType!:
    | 'INVOICE'
    | 'PAYMENT'
    | 'REFUND'
    | 'CREDIT_NOTE'
    | 'TAX_REMITTANCE'
    | 'ADJUSTMENT';

  @IsString()
  @MinLength(2)
  referenceId!: string;

  @IsString()
  @MinLength(4)
  description!: string;

  @IsOptional()
  @IsString()
  fiscalPeriod?: string;

  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => JournalLineInputDto)
  lines!: JournalLineInputDto[];
}

export class GenerateFinancialExportDto {
  @IsString()
  @IsIn([
    'MRR_MOVEMENT',
    'TRIAL_BALANCE',
    'REVENUE_RECOGNITION',
    'COHORT_RETENTION',
    'EXECUTIVE_BOARD_PACK',
  ])
  reportType!:
    | 'MRR_MOVEMENT'
    | 'TRIAL_BALANCE'
    | 'REVENUE_RECOGNITION'
    | 'COHORT_RETENTION'
    | 'EXECUTIVE_BOARD_PACK';

  @IsOptional()
  @IsString()
  @IsIn(['JSON', 'CSV'])
  format?: 'JSON' | 'CSV';

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  periodStart?: string;

  @IsOptional()
  @IsString()
  periodEnd?: string;
}
