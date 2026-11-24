import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsEnum,
  IsArray,
  IsObject,
  IsNotEmpty,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  AutonomyLevel,
  InsightDomain,
  ForecastType,
  AnomalyDomain,
} from '@flowreach/shared';

export class ExecuteChatDto {
  @ApiProperty({ example: 'What are our top-performing lead channels and what should the sales team focus on today?' })
  @IsString()
  @IsNotEmpty()
  question!: string;

  @ApiPropertyOptional({ enum: ['sales', 'marketing', 'customers', 'operations', 'executive'] })
  @IsString()
  @IsOptional()
  domainContext?: InsightDomain;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  includeEvidence?: boolean;
}

export class UpdateAutonomyPolicyDto {
  @ApiProperty({ example: 'outreach_agent' })
  @IsString()
  @IsNotEmpty()
  agentCode!: string;

  @ApiProperty({ enum: [0, 1, 2, 3, 4], description: '0=Observe, 1=Recommend, 2=Approval, 3=Limited, 4=Supervised' })
  @IsNumber()
  @Min(0)
  @Max(4)
  autonomyLevel!: AutonomyLevel;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsOptional()
  allowedAutonomousActions?: string[];

  @ApiPropertyOptional({ example: 100.0 })
  @IsNumber()
  @IsOptional()
  spendingLimitPerDayUsd?: number;
}

export class CreateRecommendationDecisionDto {
  @ApiProperty({ enum: ['approved', 'rejected'] })
  @IsString()
  @IsNotEmpty()
  decision!: 'approved' | 'rejected';

  @ApiPropertyOptional({ example: 'Approved after verifying margin thresholds with finance director.' })
  @IsString()
  @IsOptional()
  reason?: string;
}

export class TriggerForecastRunDto {
  @ApiProperty({ enum: ['monthly', 'quarterly', 'annual', 'pipeline_velocity'], default: 'monthly' })
  @IsString()
  @IsNotEmpty()
  forecastType!: ForecastType;

  @ApiPropertyOptional({ default: 3, description: 'Forecast horizon in months' })
  @IsNumber()
  @IsOptional()
  horizonMonths?: number;
}

export class RunAnomalyScanDto {
  @ApiPropertyOptional({ enum: ['sales', 'marketing', 'customers', 'ai_operations', 'platform'] })
  @IsString()
  @IsOptional()
  domain?: AnomalyDomain;
}

export class RegisterModelDto {
  @ApiProperty({ default: 'openai' })
  @IsString()
  @IsNotEmpty()
  provider!: string;

  @ApiProperty({ example: 'gpt-4o' })
  @IsString()
  @IsNotEmpty()
  modelIdentifier!: string;

  @ApiProperty({ example: 'GPT-4o Enterprise Reasoning' })
  @IsString()
  @IsNotEmpty()
  displayName!: string;

  @ApiProperty({ enum: ['reasoning', 'classification', 'forecasting', 'embeddings', 'anomaly_detection'] })
  @IsString()
  @IsNotEmpty()
  taskCategory!: string;

  @ApiPropertyOptional({ default: 0.000005 })
  @IsNumber()
  @IsOptional()
  costPerInputToken?: number;

  @ApiPropertyOptional({ default: 0.000015 })
  @IsNumber()
  @IsOptional()
  costPerOutputToken?: number;

  @ApiPropertyOptional({ default: 128000 })
  @IsNumber()
  @IsOptional()
  maxContextWindow?: number;
}

export class CreateExperimentDto {
  @ApiProperty({ example: 'Optimized Telegram CTA Sequence' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'Personalized Telegram CTAs referencing recent funding will increase reply rate by 15%' })
  @IsString()
  @IsNotEmpty()
  hypothesis!: string;

  @ApiProperty({ enum: ['prompt', 'model_routing', 'lead_scoring', 'retention_playbook'] })
  @IsString()
  @IsNotEmpty()
  experimentType!: string;

  @ApiProperty({ description: 'Control variant configuration JSON' })
  @IsObject()
  controlConfig!: Record<string, any>;

  @ApiProperty({ description: 'Test variant configuration JSON' })
  @IsObject()
  testConfig!: Record<string, any>;

  @ApiPropertyOptional({ default: 50, minimum: 10, maximum: 90 })
  @IsNumber()
  @IsOptional()
  trafficSplitPercentage?: number;

  @ApiProperty({ example: 'reply_rate' })
  @IsString()
  @IsNotEmpty()
  primaryMetricName!: string;
}

export class SubmitFeedbackDto {
  @ApiProperty({ enum: ['human_approval', 'human_rejection', 'human_edit', 'verified_deal_win', 'verified_churn'] })
  @IsString()
  @IsNotEmpty()
  feedbackSource!: string;

  @ApiProperty({ example: 'recommendation' })
  @IsString()
  @IsNotEmpty()
  targetEntityType!: string;

  @ApiProperty({ example: 'rec-uuid-123' })
  @IsString()
  @IsNotEmpty()
  targetEntityId!: string;

  @ApiProperty({ description: 'Original AI output or recommendation text' })
  @IsString()
  @IsNotEmpty()
  originalAiOutput!: string;

  @ApiPropertyOptional({ description: 'Human feedback or explanation' })
  @IsString()
  @IsOptional()
  humanFeedbackText?: string;

  @ApiPropertyOptional({ description: 'Human revised output' })
  @IsString()
  @IsOptional()
  revisedOutput?: string;
}
