export type AgentCategory =
  | 'discovery'
  | 'qualification'
  | 'crm'
  | 'intelligence'
  | 'communication'
  | 'task'
  | 'analytics'
  | 'telegram';

export type ExecutionStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'waiting_approval'
  | 'cancelled';

export type RiskCategory =
  | 'category_a_readonly'
  | 'category_b_low_risk'
  | 'category_c_high_impact';

export interface IAiAgent {
  id: string;
  organisationId?: string | null;
  key: string;
  name: string;
  description: string;
  category: AgentCategory;
  version: string;
  isEnabled: boolean;
  supportedTasks: string[];
  systemPrompt: string;
  modelConfig: {
    model: string;
    temperature: number;
    maxTokens: number;
  };
  tokenLimitPerRun: number;
  executionTimeoutMs: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAiAgentTool {
  id: string;
  agentId: string;
  toolName: string;
  description: string;
  inputSchema: Record<string, any>;
  outputSchema: Record<string, any>;
  requiredPermission: string;
  riskCategory: RiskCategory;
  timeoutMs: number;
  rateLimitPerMinute: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAiAgentExecution {
  id: string;
  organisationId: string;
  userId: string;
  agentId: string;
  goal: string;
  status: ExecutionStatus;
  plan?: any;
  resultSummary?: string | null;
  resultPayload?: any;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsd: number;
  errorMessage?: string | null;
  startedAt?: Date | null;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAiAgentTask {
  id: string;
  executionId: string;
  taskIndex: number;
  description: string;
  toolName?: string | null;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  dependencies: number[];
  inputPayload: Record<string, any>;
  outputPayload?: Record<string, any> | null;
  errorMessage?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAiConversation {
  id: string;
  organisationId: string;
  userId: string;
  title?: string | null;
  channel: 'web' | 'telegram';
  channelSessionId?: string | null;
  activeAgentKey?: string | null;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAiConversationMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  toolCalls?: any;
  toolCallId?: string | null;
  name?: string | null;
  tokens: number;
  createdAt: Date;
}

export interface IAiContextMemory {
  id: string;
  organisationId: string;
  userId?: string | null;
  memoryKey: string;
  memoryType: 'ephemeral' | 'user_preference' | 'org_context';
  memoryValue: any;
  expiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAiUsageRecord {
  id: string;
  organisationId: string;
  userId: string;
  agentKey?: string | null;
  modelUsed: string;
  requestType: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  executionDurationMs: number;
  status: string;
  createdAt: Date;
}

export interface IAiModelConfig {
  id: string;
  modelKey: string;
  provider: string;
  isDefault: boolean;
  costPerPromptTokenUsd: number;
  costPerCompletionTokenUsd: number;
  maxContextTokens: number;
  maxOutputTokens: number;
  temperature: number;
}
