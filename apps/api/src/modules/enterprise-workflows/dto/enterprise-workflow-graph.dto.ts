// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW GRAPH DTOs
// ==============================================================================

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsObject,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EnterpriseWorkflowNodeDto {
  @ApiProperty({ description: 'Stable unique node key on canvas', example: 'node_trigger_1' })
  @IsString()
  @IsNotEmpty()
  nodeKey!: string;

  @ApiProperty({ description: 'Node archetype', example: 'trigger' })
  @IsString()
  @IsNotEmpty()
  nodeType!: string;

  @ApiProperty({ description: 'Display label on canvas', example: 'Customer Onboarding Trigger' })
  @IsString()
  @IsNotEmpty()
  label!: string;

  @ApiPropertyOptional({ description: 'Human-readable description of node intent' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'X coordinate on canvas', example: 100 })
  @IsNumber()
  positionX!: number;

  @ApiProperty({ description: 'Y coordinate on canvas', example: 250 })
  @IsNumber()
  positionY!: number;

  @ApiPropertyOptional({ description: 'Domain adapter (e.g. sales, crm, finance, support)' })
  @IsString()
  @IsOptional()
  domainAdapter?: string;

  @ApiPropertyOptional({ description: 'Specific action name within domain' })
  @IsString()
  @IsOptional()
  actionName?: string;

  @ApiProperty({ description: 'Archetype-specific JSON configuration', default: {} })
  @IsObject()
  config!: Record<string, any>;

  @ApiPropertyOptional({ description: 'JSON schema for input validation', default: {} })
  @IsObject()
  @IsOptional()
  inputSchema?: Record<string, any>;

  @ApiPropertyOptional({ description: 'JSON schema for step outputs', default: {} })
  @IsObject()
  @IsOptional()
  outputSchema?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Step retry policy configuration' })
  @IsObject()
  @IsOptional()
  retryPolicy?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Timeout in seconds before step fails', default: 300 })
  @IsNumber()
  @IsOptional()
  timeoutSeconds?: number;

  @ApiPropertyOptional({ description: 'Whether this node acts as a Saga compensation action', default: false })
  @IsBoolean()
  @IsOptional()
  isCompensation?: boolean;
}

export class EnterpriseWorkflowEdgeDto {
  @ApiProperty({ description: 'Stable unique edge key on canvas', example: 'edge_trig_to_cond' })
  @IsString()
  @IsNotEmpty()
  edgeKey!: string;

  @ApiProperty({ description: 'Source node key', example: 'node_trigger_1' })
  @IsString()
  @IsNotEmpty()
  sourceNodeKey!: string;

  @ApiProperty({ description: 'Target node key', example: 'node_condition_1' })
  @IsString()
  @IsNotEmpty()
  targetNodeKey!: string;

  @ApiPropertyOptional({ description: 'Source output port identifier', default: 'default' })
  @IsString()
  @IsOptional()
  sourcePort?: string;

  @ApiPropertyOptional({ description: 'Target input port identifier', default: 'default' })
  @IsString()
  @IsOptional()
  targetPort?: string;

  @ApiPropertyOptional({ description: 'Conditional branch expression' })
  @IsString()
  @IsOptional()
  conditionExpression?: string;

  @ApiPropertyOptional({ description: 'Edge display label' })
  @IsString()
  @IsOptional()
  label?: string;
}

export class ViewportDto {
  @ApiProperty({ description: 'X offset', example: 0 })
  @IsNumber()
  x!: number;

  @ApiProperty({ description: 'Y offset', example: 0 })
  @IsNumber()
  y!: number;

  @ApiProperty({ description: 'Zoom level', example: 1.0 })
  @IsNumber()
  zoom!: number;
}

export class SaveEnterpriseWorkflowGraphDto {
  @ApiProperty({ description: 'Array of workflow nodes', type: [EnterpriseWorkflowNodeDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EnterpriseWorkflowNodeDto)
  nodes!: EnterpriseWorkflowNodeDto[];

  @ApiProperty({ description: 'Array of workflow directed edges', type: [EnterpriseWorkflowEdgeDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EnterpriseWorkflowEdgeDto)
  edges!: EnterpriseWorkflowEdgeDto[];

  @ApiPropertyOptional({ description: 'Canvas viewport coordinates and zoom' })
  @IsObject()
  @IsOptional()
  viewport?: ViewportDto;

  @ApiPropertyOptional({ description: 'Optional summary of changes made in this draft update' })
  @IsString()
  @IsOptional()
  changeSummary?: string;
}

export class UpdateEnterpriseWorkflowNodeDto {
  @ApiPropertyOptional({ description: 'Display label' })
  @IsString()
  @IsOptional()
  label?: string;

  @ApiPropertyOptional({ description: 'Node description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'X position' })
  @IsNumber()
  @IsOptional()
  positionX?: number;

  @ApiPropertyOptional({ description: 'Y position' })
  @IsNumber()
  @IsOptional()
  positionY?: number;

  @ApiPropertyOptional({ description: 'Archetype configuration' })
  @IsObject()
  @IsOptional()
  config?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Retry policy' })
  @IsObject()
  @IsOptional()
  retryPolicy?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Timeout in seconds' })
  @IsNumber()
  @IsOptional()
  timeoutSeconds?: number;
}

export class UpdateEnterpriseWorkflowEdgeDto {
  @ApiPropertyOptional({ description: 'Source port identifier' })
  @IsString()
  @IsOptional()
  sourcePort?: string;

  @ApiPropertyOptional({ description: 'Target port identifier' })
  @IsString()
  @IsOptional()
  targetPort?: string;

  @ApiPropertyOptional({ description: 'Conditional expression' })
  @IsString()
  @IsOptional()
  conditionExpression?: string;

  @ApiPropertyOptional({ description: 'Edge label' })
  @IsString()
  @IsOptional()
  label?: string;
}
