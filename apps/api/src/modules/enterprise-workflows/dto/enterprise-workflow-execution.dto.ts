import { IsString, IsOptional, IsInt, Min, Max, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { WORKFLOW_EXECUTION_STATUS, WorkflowExecutionStatus } from '@flowreach/shared';

export class QueryEnterpriseWorkflowExecutionsDto {
  @ApiPropertyOptional({ description: 'Filter by workflow ID' })
  @IsString()
  @IsOptional()
  workflowId?: string;

  @ApiPropertyOptional({
    description: 'Filter by execution status',
    enum: Object.values(WORKFLOW_EXECUTION_STATUS),
  })
  @IsEnum(WORKFLOW_EXECUTION_STATUS)
  @IsOptional()
  status?: WorkflowExecutionStatus;

  @ApiPropertyOptional({ description: 'Pagination page number', default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Number of records per page', default: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 20;
}

export class ExecutionActionReasonDto {
  @ApiPropertyOptional({ description: 'Reason for action (cancellation, pause, retry)' })
  @IsString()
  @IsOptional()
  reason?: string;
}
