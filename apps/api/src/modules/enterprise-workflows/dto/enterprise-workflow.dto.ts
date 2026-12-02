// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW DTOs
// ==============================================================================

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsArray,
  IsInt,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ENTERPRISE_WORKFLOW_DEPARTMENT,
  ENTERPRISE_WORKFLOW_CATEGORY,
  ENTERPRISE_WORKFLOW_STATUS,
  EnterpriseWorkflowDepartment,
  EnterpriseWorkflowCategory,
  EnterpriseWorkflowStatus,
} from '@flowreach/shared';

export class CreateEnterpriseWorkflowDto {
  @ApiProperty({ description: 'Workflow display name', example: 'Enterprise Procurement Approval Pipeline' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ description: 'Detailed functional description' })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({
    description: 'Target enterprise department',
    enum: Object.values(ENTERPRISE_WORKFLOW_DEPARTMENT),
    example: 'procurement',
  })
  @IsEnum(ENTERPRISE_WORKFLOW_DEPARTMENT)
  department!: EnterpriseWorkflowDepartment;

  @ApiPropertyOptional({
    description: 'Functional automation category',
    enum: Object.values(ENTERPRISE_WORKFLOW_CATEGORY),
    default: 'general',
  })
  @IsEnum(ENTERPRISE_WORKFLOW_CATEGORY)
  @IsOptional()
  category?: EnterpriseWorkflowCategory;

  @ApiPropertyOptional({ description: 'Searchable tags and labels', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiPropertyOptional({ description: 'Associated SLA policy ID' })
  @IsString()
  @IsOptional()
  slaPolicyId?: string;

  @ApiPropertyOptional({ description: 'Optional link to legacy Phase 5 AutomationWorkflow' })
  @IsString()
  @IsOptional()
  legacyWorkflowId?: string;
}

export class UpdateEnterpriseWorkflowDto {
  @ApiPropertyOptional({ description: 'Workflow display name' })
  @IsString()
  @IsOptional()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ description: 'Detailed functional description' })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Target enterprise department',
    enum: Object.values(ENTERPRISE_WORKFLOW_DEPARTMENT),
  })
  @IsEnum(ENTERPRISE_WORKFLOW_DEPARTMENT)
  @IsOptional()
  department?: EnterpriseWorkflowDepartment;

  @ApiPropertyOptional({
    description: 'Functional automation category',
    enum: Object.values(ENTERPRISE_WORKFLOW_CATEGORY),
  })
  @IsEnum(ENTERPRISE_WORKFLOW_CATEGORY)
  @IsOptional()
  category?: EnterpriseWorkflowCategory;

  @ApiPropertyOptional({ description: 'Searchable tags and labels', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiPropertyOptional({ description: 'Associated SLA policy ID' })
  @IsString()
  @IsOptional()
  slaPolicyId?: string;

  @ApiPropertyOptional({
    description: 'Operational status (active, paused, deprecated)',
    enum: ['active', 'paused', 'deprecated'],
  })
  @IsString()
  @IsOptional()
  status?: EnterpriseWorkflowStatus;
}

export class QueryEnterpriseWorkflowDto {
  @ApiPropertyOptional({ description: 'Search text matching name or description' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by department',
    enum: Object.values(ENTERPRISE_WORKFLOW_DEPARTMENT),
  })
  @IsEnum(ENTERPRISE_WORKFLOW_DEPARTMENT)
  @IsOptional()
  department?: EnterpriseWorkflowDepartment;

  @ApiPropertyOptional({
    description: 'Filter by category',
    enum: Object.values(ENTERPRISE_WORKFLOW_CATEGORY),
  })
  @IsEnum(ENTERPRISE_WORKFLOW_CATEGORY)
  @IsOptional()
  category?: EnterpriseWorkflowCategory;

  @ApiPropertyOptional({
    description: 'Filter by lifecycle status',
    enum: Object.values(ENTERPRISE_WORKFLOW_STATUS),
  })
  @IsEnum(ENTERPRISE_WORKFLOW_STATUS)
  @IsOptional()
  status?: EnterpriseWorkflowStatus;

  @ApiPropertyOptional({ description: 'Filter by creator user ID' })
  @IsString()
  @IsOptional()
  createdById?: string;

  @ApiPropertyOptional({ description: 'Page number', default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', default: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 20;

  @ApiPropertyOptional({
    description: 'Sort field',
    enum: ['createdAt', 'updatedAt', 'name', 'status', 'department'],
    default: 'updatedAt',
  })
  @IsString()
  @IsOptional()
  sortBy?: 'createdAt' | 'updatedAt' | 'name' | 'status' | 'department' = 'updatedAt';

  @ApiPropertyOptional({ description: 'Sort direction', enum: ['asc', 'desc'], default: 'desc' })
  @IsString()
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}
