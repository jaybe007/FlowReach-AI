import { IsString, IsNotEmpty, IsOptional, IsObject, IsEnum } from 'class-validator';

export class CreateApprovalDto {
  @IsString()
  @IsNotEmpty()
  actionType!: string;

  @IsString()
  @IsNotEmpty()
  targetEntity!: string;

  @IsOptional()
  @IsString()
  targetEntityId?: string;

  @IsObject()
  proposedPayload!: Record<string, any>;

  @IsOptional()
  @IsString()
  riskCategory?: string;

  @IsOptional()
  @IsString()
  agentExecutionId?: string;

  @IsOptional()
  @IsString()
  workflowExecutionId?: string;

  @IsOptional()
  @IsString()
  stepKey?: string;
}

export class ReviewApprovalDto {
  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsObject()
  editedPayload?: Record<string, any>;
}
