/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Decision Table Data Transfer Objects
 */

import {
  IsString,
  IsOptional,
  IsBoolean,
  IsArray,
  IsObject,
  IsIn,
} from 'class-validator';
import {
  DECISION_TABLE_HIT_POLICY,
  IDecisionTableInputColumn,
  IDecisionTableOutputColumn,
  IDecisionTableRow,
} from '@flowreach/shared';

export class CreateDecisionTableDto {
  @IsString()
  tableKey!: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  category?: string = 'general';

  @IsOptional()
  @IsString()
  @IsIn([
    DECISION_TABLE_HIT_POLICY.FIRST,
    DECISION_TABLE_HIT_POLICY.ALL,
    DECISION_TABLE_HIT_POLICY.PRIORITY,
    DECISION_TABLE_HIT_POLICY.UNIQUE,
  ])
  hitPolicy?: string = DECISION_TABLE_HIT_POLICY.FIRST;

  @IsOptional()
  @IsString()
  workflowId?: string;

  @IsOptional()
  @IsString()
  nodeKey?: string;

  @IsOptional()
  @IsBoolean()
  isReusable?: boolean = true;

  @IsArray()
  inputColumns!: IDecisionTableInputColumn[];

  @IsArray()
  outputColumns!: IDecisionTableOutputColumn[];

  @IsArray()
  rules!: IDecisionTableRow[];

  @IsOptional()
  @IsObject()
  defaultOutput?: Record<string, any>;
}

export class UpdateDecisionTableDto {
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
  @IsString()
  @IsIn([
    DECISION_TABLE_HIT_POLICY.FIRST,
    DECISION_TABLE_HIT_POLICY.ALL,
    DECISION_TABLE_HIT_POLICY.PRIORITY,
    DECISION_TABLE_HIT_POLICY.UNIQUE,
  ])
  hitPolicy?: string;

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
  @IsArray()
  inputColumns?: IDecisionTableInputColumn[];

  @IsOptional()
  @IsArray()
  outputColumns?: IDecisionTableOutputColumn[];

  @IsOptional()
  @IsArray()
  rules?: IDecisionTableRow[];

  @IsOptional()
  @IsObject()
  defaultOutput?: Record<string, any>;
}

export class PublishDecisionTableDto {
  @IsOptional()
  @IsString()
  changeLog?: string;
}

export class EvaluateDecisionTableDto {
  @IsObject()
  context!: Record<string, any>;

  @IsOptional()
  version?: number;
}
