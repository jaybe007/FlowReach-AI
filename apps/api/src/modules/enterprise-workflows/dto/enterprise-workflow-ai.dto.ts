// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI DTOs
// Request validation schemas for sessions, natural language prompts, clarifications,
// synthesis, optimizations, simulations, explanations & repair proposals.
// ==============================================================================

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsObject,
  MaxLength,
  MinLength,
  IsIn,
} from 'class-validator';
import {
  ICreateAiSessionDto,
  IInterpretPromptDto,
  ISubmitClarificationAnswerDto,
  ISynthesizeWorkflowDto,
  IRequestOptimizationDto,
  IRunAiSimulationDto,
  IAskWorkflowQuestionDto,
  IDiagnoseExecutionDto,
  IApplyRepairPatchDto,
  AI_PROVIDER_NAME,
} from '@flowreach/shared';

export class CreateAiSessionDto implements ICreateAiSessionDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  @MaxLength(2000)
  initialPrompt!: string;

  @IsString()
  @IsOptional()
  workflowId?: string;

  @IsString()
  @IsOptional()
  @IsIn(Object.values(AI_PROVIDER_NAME))
  provider?: string;

  @IsString()
  @IsOptional()
  model?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  title?: string;

  @IsObject()
  @IsOptional()
  contextMetadata?: Record<string, any>;
}

export class InterpretPromptDto implements IInterpretPromptDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  @MaxLength(2000)
  prompt!: string;

  @IsObject()
  @IsOptional()
  contextMetadata?: Record<string, any>;
}

export class SubmitClarificationAnswerDto implements ISubmitClarificationAnswerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  answer!: string;
}

export class SynthesizeWorkflowDto implements ISynthesizeWorkflowDto {
  @IsString()
  @IsOptional()
  @MaxLength(100)
  workflowName?: string;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @IsOptional()
  category?: string;
}

export class RequestOptimizationDto implements IRequestOptimizationDto {
  @IsNumber()
  @IsOptional()
  versionNumber?: number;

  @IsString()
  @IsOptional()
  focusArea?: string;
}

export class RunAiSimulationDto implements IRunAiSimulationDto {
  @IsString()
  @IsOptional()
  scenarioName?: string;

  @IsObject()
  @IsOptional()
  inputPayload?: Record<string, any>;

  @IsNumber()
  @IsOptional()
  versionNumber?: number;
}

export class AskWorkflowQuestionDto implements IAskWorkflowQuestionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  question!: string;

  @IsString()
  @IsOptional()
  executionId?: string;

  @IsNumber()
  @IsOptional()
  versionNumber?: number;
}

export class DiagnoseExecutionDto implements IDiagnoseExecutionDto {
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  additionalContext?: string;
}

export class ApplyRepairPatchDto implements IApplyRepairPatchDto {
  @IsBoolean()
  approved!: boolean;

  @IsString()
  @IsOptional()
  reviewNotes?: string;
}
