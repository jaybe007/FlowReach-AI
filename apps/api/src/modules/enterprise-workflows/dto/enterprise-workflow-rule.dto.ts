/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Enterprise Workflow Rule Data Transfer Objects
 */

import {
  IsString,
  IsOptional,
  IsInt,
  IsBoolean,
  IsObject,
  IsIn,
  Min,
  Max,
} from 'class-validator';
import {
  RULE_STATUS,
  RULE_CATEGORY,
  CONDITION_TYPE,
  IRuleActionConfig,
} from '@flowreach/shared';

export class CreateRuleDto {
  @IsString()
  ruleKey!: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  category?: string = RULE_CATEGORY.GENERAL;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  priority?: number = 100;

  @IsOptional()
  @IsString()
  workflowId?: string;

  @IsOptional()
  @IsString()
  nodeKey?: string;

  @IsOptional()
  @IsBoolean()
  isReusable?: boolean = true;

  @IsOptional()
  @IsString()
  ruleGroup?: string;

  @IsString()
  expression!: string;

  @IsOptional()
  @IsObject()
  actionConfig?: IRuleActionConfig;

  @IsOptional()
  @IsString()
  @IsIn([CONDITION_TYPE.EXPRESSION, CONDITION_TYPE.DECISION_TREE])
  conditionType?: string = CONDITION_TYPE.EXPRESSION;

  @IsOptional()
  @IsObject()
  decisionTree?: Record<string, any>;
}

export class UpdateRuleDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  priority?: number;

  @IsOptional()
  @IsString()
  workflowId?: string;

  @IsOptional()
  @IsString()
  nodeKey?: string;

  @IsOptional()
  @IsBoolean()
  isReusable?: boolean;

  @IsOptional()
  @IsString()
  ruleGroup?: string;

  @IsOptional()
  @IsString()
  expression?: string;

  @IsOptional()
  @IsObject()
  actionConfig?: IRuleActionConfig;

  @IsOptional()
  @IsString()
  @IsIn([CONDITION_TYPE.EXPRESSION, CONDITION_TYPE.DECISION_TREE])
  conditionType?: string;

  @IsOptional()
  @IsObject()
  decisionTree?: Record<string, any>;
}

export class PublishRuleDto {
  @IsOptional()
  @IsString()
  changeLog?: string;
}

export class RollbackRuleDto {
  @IsInt()
  @Min(1)
  targetVersion!: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class EvaluateRuleDto {
  @IsObject()
  context!: Record<string, any>;

  @IsOptional()
  @IsInt()
  version?: number;
}
