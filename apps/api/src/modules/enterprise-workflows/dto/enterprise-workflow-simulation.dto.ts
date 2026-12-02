/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Rule Simulation & Testing DTOs
 */

import {
  IsString,
  IsOptional,
  IsObject,
  IsIn,
  IsInt,
} from 'class-validator';

export class SimulateExpressionDto {
  @IsString()
  expression!: string;

  @IsObject()
  context!: Record<string, any>;
}

export class SimulateRuleDto {
  @IsObject()
  context!: Record<string, any>;

  @IsOptional()
  @IsInt()
  version?: number;
}

export class CreateTestScenarioDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @IsIn(['RULE', 'DECISION_TABLE', 'EXPRESSION'])
  targetType!: string;

  @IsOptional()
  @IsString()
  targetId?: string;

  @IsOptional()
  @IsInt()
  targetVersion?: number;

  @IsObject()
  inputContext!: Record<string, any>;

  @IsObject()
  expectedOutcome!: Record<string, any>;
}
