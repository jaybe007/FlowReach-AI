import { IsString, IsNotEmpty, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TestRunActionDto {
  @ApiProperty({ description: 'Domain adapter key (e.g. crm, sales, finance)', example: 'crm' })
  @IsString()
  @IsNotEmpty()
  adapterKey!: string;

  @ApiProperty({ description: 'Target action name', example: 'update_lead_score' })
  @IsString()
  @IsNotEmpty()
  actionName!: string;

  @ApiProperty({ description: 'Action input parameters', example: { leadId: 'lead_123', scoreDelta: 10 } })
  @IsObject()
  @IsNotEmpty()
  params!: Record<string, any>;

  @ApiPropertyOptional({ description: 'Context store data for variable resolution', example: { trigger: { amount: 500 } } })
  @IsObject()
  @IsOptional()
  contextData?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Optional connector ID for credential injection', example: 'conn_123' })
  @IsString()
  @IsOptional()
  connectorId?: string;
}

export class TriggerCompensationDto {
  @ApiPropertyOptional({ description: 'Reason for triggering compensation rollback', example: 'Upstream payment failed' })
  @IsString()
  @IsOptional()
  reason?: string;
}
