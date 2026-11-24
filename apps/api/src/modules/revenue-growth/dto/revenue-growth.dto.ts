import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsBoolean,
  IsDateString,
  IsObject,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CustomerLifecycleStage,
  NextBestActionPriority,
  NextBestActionType,
  RevenueLeakageType,
} from '@flowreach/shared';

export class RecordLifecycleEventDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  leadId?: string;

  @ApiProperty({ description: 'Target 13-stage lifecycle stage' })
  @IsString()
  toStage!: CustomerLifecycleStage;

  @ApiProperty({ description: 'Business reason or trigger event for stage transition' })
  @IsString()
  triggerReason!: string;

  @ApiPropertyOptional({ description: 'Supplementary context or audit metadata' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class LogSalesActivityDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  opportunityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  leadId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({ enum: ['call', 'email', 'meeting', 'demo', 'proposal_review', 'negotiation_session'] })
  @IsString()
  type!: 'call' | 'email' | 'meeting' | 'demo' | 'proposal_review' | 'negotiation_session';

  @ApiProperty()
  @IsString()
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  outcome?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  durationMinutes?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  completedAt?: string;
}

export class CreateSalesTerritoryDto {
  @ApiProperty()
  @IsString()
  name!: string;

  @ApiProperty()
  @IsString()
  code!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'EMEA' })
  @IsString()
  region!: string;

  @ApiPropertyOptional({ example: 'technology' })
  @IsOptional()
  @IsString()
  vertical?: string;

  @ApiProperty({ example: 500000 })
  @IsNumber()
  @Min(0)
  targetArr!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  managerUserId?: string;
}

export class SetSalesTargetDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  territoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  teamName?: string;

  @ApiProperty({ enum: ['monthly', 'quarterly', 'annual'] })
  @IsString()
  periodType!: 'monthly' | 'quarterly' | 'annual';

  @ApiProperty()
  @IsDateString()
  startDate!: string;

  @ApiProperty()
  @IsDateString()
  endDate!: string;

  @ApiProperty({ example: 120000 })
  @IsNumber()
  @Min(0)
  targetRevenue!: number;
}

export class AnalyzeSalesClosingDto {
  @ApiProperty({ description: 'Sales Opportunity ID to evaluate for closing readiness' })
  @IsString()
  opportunityId!: string;

  @ApiPropertyOptional({ description: 'Additional buyer notes or meeting transcript context' })
  @IsOptional()
  @IsString()
  supplementaryContext?: string;
}

export class CompleteNextBestActionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  executionNotes?: string;

  @ApiPropertyOptional({ description: 'Actual outcome rating or status' })
  @IsOptional()
  @IsString()
  outcome?: string;
}

export class RemediateLeakageAlertDto {
  @ApiProperty({ enum: ['remediated', 'dismissed'] })
  @IsString()
  status!: 'remediated' | 'dismissed';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
