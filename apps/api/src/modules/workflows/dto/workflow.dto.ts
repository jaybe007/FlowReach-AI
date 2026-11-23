import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsArray, IsObject } from 'class-validator';

export class CreateWorkflowDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @IsNotEmpty()
  triggerType!: string;

  @IsOptional()
  @IsObject()
  triggerConfig?: Record<string, any>;

  @IsArray()
  stepsDefinition!: any[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateWorkflowDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  triggerType?: string;

  @IsOptional()
  @IsObject()
  triggerConfig?: Record<string, any>;

  @IsOptional()
  @IsArray()
  stepsDefinition?: any[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ExecuteWorkflowDto {
  @IsOptional()
  @IsObject()
  payload?: Record<string, any>;
}

export class InstantiateTemplateDto {
  @IsString()
  @IsNotEmpty()
  templateKey!: string;

  @IsOptional()
  @IsString()
  customName?: string;
}
