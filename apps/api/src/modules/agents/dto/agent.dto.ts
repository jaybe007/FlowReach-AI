import { IsString, IsNotEmpty, IsOptional, IsObject, IsArray, IsNumber, Min, Max, IsBoolean } from 'class-validator';

export class ExecuteGoalDto {
  @IsString()
  @IsNotEmpty()
  goal!: string;

  @IsOptional()
  @IsString()
  preferredAgentKey?: string;

  @IsOptional()
  @IsObject()
  context?: Record<string, any>;
}

export class UpdateAgentConfigDto {
  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;

  @IsOptional()
  @IsObject()
  modelConfig?: {
    model: string;
    temperature: number;
    maxTokens: number;
  };

  @IsOptional()
  @IsNumber()
  @Min(500)
  @Max(16000)
  tokenLimitPerRun?: number;

  @IsOptional()
  @IsNumber()
  @Min(5000)
  @Max(300000)
  executionTimeoutMs?: number;
}

export class ChatMessageDto {
  @IsString()
  @IsNotEmpty()
  message!: string;

  @IsOptional()
  @IsString()
  agentKey?: string;

  @IsOptional()
  @IsString()
  conversationId?: string;
}
