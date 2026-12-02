// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW TRIGGER & SCHEDULE DTOs
// ==============================================================================

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsInt,
  IsBoolean,
  IsObject,
  Min,
  Max,
  IsDateString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  WORKFLOW_TRIGGER_TYPE,
  EnterpriseWorkflowTriggerType,
} from '@flowreach/shared';

export class CreateEnterpriseWorkflowTriggerDto {
  @ApiProperty({
    description: 'Trigger category',
    enum: Object.values(WORKFLOW_TRIGGER_TYPE),
    example: 'domain_event',
  })
  @IsEnum(WORKFLOW_TRIGGER_TYPE)
  triggerType!: EnterpriseWorkflowTriggerType;

  @ApiPropertyOptional({
    description: 'Domain event identifier to subscribe to',
    example: 'crm.deal.won',
  })
  @IsString()
  @IsOptional()
  eventName?: string;

  @ApiPropertyOptional({
    description: 'Filter expression or JSON rule evaluating incoming payload',
    example: 'payload.amount > 50000',
  })
  @IsString()
  @IsOptional()
  filterExpression?: string;

  @ApiPropertyOptional({
    description: 'Debounce window in milliseconds to coalesce burst events (0 to 60000)',
    default: 0,
    example: 1000,
  })
  @IsInt()
  @Min(0)
  @Max(60000)
  @IsOptional()
  debounceWindowMs?: number = 0;

  @ApiPropertyOptional({ description: 'Whether the trigger is actively listening', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;
}

export class UpdateEnterpriseWorkflowTriggerDto {
  @ApiPropertyOptional({ description: 'Domain event identifier to subscribe to' })
  @IsString()
  @IsOptional()
  eventName?: string;

  @ApiPropertyOptional({ description: 'Filter expression' })
  @IsString()
  @IsOptional()
  filterExpression?: string;

  @ApiPropertyOptional({ description: 'Debounce window in milliseconds' })
  @IsInt()
  @Min(0)
  @Max(60000)
  @IsOptional()
  debounceWindowMs?: number;

  @ApiPropertyOptional({ description: 'Active state' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class CreateEnterpriseWorkflowScheduleDto {
  @ApiProperty({
    description: 'Standard 5-part or 6-part Cron expression',
    example: '0 9 * * 1-5',
  })
  @IsString()
  @IsNotEmpty()
  cronExpression!: string;

  @ApiPropertyOptional({
    description: 'IANA Timezone name for schedule execution',
    default: 'UTC',
    example: 'America/New_York',
  })
  @IsString()
  @IsOptional()
  timezone?: string = 'UTC';

  @ApiPropertyOptional({ description: 'Optional activation start time (ISO 8601)' })
  @IsDateString()
  @IsOptional()
  startTime?: string;

  @ApiPropertyOptional({ description: 'Optional expiration end time (ISO 8601)' })
  @IsDateString()
  @IsOptional()
  endTime?: string;

  @ApiPropertyOptional({ description: 'Whether the schedule is actively running', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;
}

export class UpdateEnterpriseWorkflowScheduleDto {
  @ApiPropertyOptional({ description: 'Cron expression' })
  @IsString()
  @IsOptional()
  cronExpression?: string;

  @ApiPropertyOptional({ description: 'IANA Timezone' })
  @IsString()
  @IsOptional()
  timezone?: string;

  @ApiPropertyOptional({ description: 'Start time' })
  @IsDateString()
  @IsOptional()
  startTime?: string;

  @ApiPropertyOptional({ description: 'End time' })
  @IsDateString()
  @IsOptional()
  endTime?: string;

  @ApiPropertyOptional({ description: 'Active status' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class ManualTriggerWorkflowDto {
  @ApiPropertyOptional({
    description: 'Initial payload variables passed to workflow context',
    example: { dealId: 'deal-123', priority: 'high' },
  })
  @IsObject()
  @IsOptional()
  payload?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Optional external correlation ID for end-to-end tracing' })
  @IsString()
  @IsOptional()
  correlationId?: string;

  @ApiPropertyOptional({ description: 'Optional idempotency key to prevent duplicate runs' })
  @IsString()
  @IsOptional()
  idempotencyKey?: string;
}

export class WebhookIngestionResponseDto {
  @ApiProperty({ example: true })
  received!: boolean;

  @ApiProperty({ example: 'Execution dispatched' })
  status!: string;

  @ApiPropertyOptional({ example: 'exec-849c-491a' })
  executionId?: string;

  @ApiProperty({ example: '2026-11-25T14:50:00.000Z' })
  timestamp!: string;
}
