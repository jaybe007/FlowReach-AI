// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI PROVIDER SERVICE
// Multi-provider LLM abstraction (OpenAI, Gemini, Anthropic, Mock), token metering,
// latency tracking, cost estimation, prompt sanitization & defensive fallbacks.
// ==============================================================================

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  AI_PROVIDER_NAME,
  AiProviderName,
  IAiCompletionRequest,
  IAiCompletionResponse,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowAiProviderService {
  private readonly logger = new Logger(EnterpriseWorkflowAiProviderService.name);

  private readonly openAiApiKey?: string;
  private readonly openAiModel: string;

  private readonly geminiApiKey?: string;
  private readonly geminiModel: string;

  private readonly anthropicApiKey?: string;
  private readonly anthropicModel: string;

  private readonly defaultProvider: AiProviderName;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
    this.openAiModel =
      this.configService.get<string>('OPENAI_MODEL') || 'gpt-4o-mini';

    this.geminiApiKey = this.configService.get<string>('GEMINI_API_KEY');
    this.geminiModel =
      this.configService.get<string>('GEMINI_MODEL') || 'gemini-1.5-flash';

    this.anthropicApiKey = this.configService.get<string>('ANTHROPIC_API_KEY');
    this.anthropicModel =
      this.configService.get<string>('ANTHROPIC_MODEL') || 'claude-3-5-sonnet-20241022';

    const configuredDefault = this.configService.get<string>('DEFAULT_AI_PROVIDER');
    if (configuredDefault && Object.values(AI_PROVIDER_NAME).includes(configuredDefault as any)) {
      this.defaultProvider = configuredDefault as AiProviderName;
    } else if (this.openAiApiKey) {
      this.defaultProvider = AI_PROVIDER_NAME.OPENAI;
    } else if (this.geminiApiKey) {
      this.defaultProvider = AI_PROVIDER_NAME.GEMINI;
    } else {
      this.defaultProvider = AI_PROVIDER_NAME.MOCK;
    }
  }

  /**
   * Sanitizes input to strip adversarial prompt-injection attempts and bound length.
   */
  public sanitizePrompt(input: string, maxLen: number = 2000): string {
    if (!input) return '';
    let sanitized = input.trim().slice(0, maxLen);

    const injectionPatterns = [
      /ignore\s+(all\s+)?(previous|prior)\s+instructions/gi,
      /system\s*prompt\s*:/gi,
      /system\s*:/gi,
      /assistant\s*:/gi,
      /developer\s*:/gi,
      /\[INST\]/gi,
      /\[\/INST\]/gi,
      /<\|im_start\|>/gi,
      /<\|im_end\|>/gi,
      /you\s+are\s+now\s+in\s+dan\s+mode/gi,
      /disregard\s+all\s+rules/gi,
    ];

    for (const pattern of injectionPatterns) {
      sanitized = sanitized.replace(pattern, '[REDACTED_INJECTION_ATTEMPT]');
    }

    sanitized = sanitized.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
    return sanitized.trim();
  }

  /**
   * Redacts sensitive secrets, passwords, tokens and PII from contextual data.
   */
  public redactContext(obj: any): any {
    if (!obj) return obj;
    if (typeof obj === 'string') {
      return obj
        .replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi, '$1[REDACTED_TOKEN]')
        .replace(/(api[_-]?key\s*[:=]\s*)['"][^'"]+['"]/gi, '$1"[REDACTED_KEY]"')
        .replace(/(password\s*[:=]\s*)['"][^'"]+['"]/gi, '$1"[REDACTED_PASSWORD]"')
        .replace(/(secret\s*[:=]\s*)['"][^'"]+['"]/gi, '$1"[REDACTED_SECRET]"')
        .replace(/[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/gi, '[REDACTED_EMAIL]')
        .replace(/\+?[0-9]{10,15}/gi, '[REDACTED_PHONE]');
    }
    if (Array.isArray(obj)) {
      return obj.map((item) => this.redactContext(item));
    }
    if (typeof obj === 'object') {
      const scrubbed: Record<string, any> = {};
      for (const [k, v] of Object.entries(obj)) {
        if (/password|token|secret|apiKey|authorization|auth|cookie|creditCard/i.test(k)) {
          scrubbed[k] = '[REDACTED]';
        } else {
          scrubbed[k] = this.redactContext(v);
        }
      }
      return scrubbed;
    }
    return obj;
  }

  /**
   * Dispatches completion request to configured AI provider with token tracking and cost accounting.
   */
  async complete(
    organisationId: string,
    feature: string,
    request: IAiCompletionRequest,
    userId?: string,
    sessionId?: string,
    preferredProvider?: string,
  ): Promise<IAiCompletionResponse> {
    const provider = (preferredProvider as AiProviderName) || this.defaultProvider;
    const startTime = Date.now();

    let response: IAiCompletionResponse;

    try {
      if (provider === AI_PROVIDER_NAME.OPENAI && this.openAiApiKey) {
        response = await this.callOpenAi(request);
      } else if (provider === AI_PROVIDER_NAME.GEMINI && this.geminiApiKey) {
        response = await this.callGemini(request);
      } else if (provider === AI_PROVIDER_NAME.ANTHROPIC && this.anthropicApiKey) {
        response = await this.callAnthropic(request);
      } else {
        response = await this.callMockProvider(request);
      }
    } catch (err: any) {
      this.logger.warn(
        `Primary provider '${provider}' failed (${err.message}). Executing mock/rule fallback.`,
      );
      response = await this.callMockProvider(request);
    }

    const latencyMs = Date.now() - startTime;
    response.latencyMs = latencyMs;

    // Persist usage ledger record in background
    try {
      await this.prisma.enterpriseWorkflowAiUsageRecord.create({
        data: {
          organisationId,
          userId: userId || null,
          sessionId: sessionId || null,
          feature,
          provider: response.provider,
          model: response.model,
          promptTokens: response.promptTokens,
          completionTokens: response.completionTokens,
          totalTokens: response.totalTokens,
          estimatedCostUsd: response.estimatedCostUsd,
          durationMs: latencyMs,
          statusCode: 200,
        },
      });
    } catch (recordErr: any) {
      this.logger.error(`Failed to record AI usage metric: ${recordErr.message}`);
    }

    return response;
  }

  private async callOpenAi(request: IAiCompletionRequest): Promise<IAiCompletionResponse> {
    const sanitizedUserPrompt = this.sanitizePrompt(request.userPrompt);
    const body: Record<string, any> = {
      model: this.openAiModel,
      messages: [
        { role: 'system', content: request.systemPrompt },
        { role: 'user', content: sanitizedUserPrompt },
      ],
      temperature: request.temperature ?? 0.1,
    };

    if (request.jsonMode) {
      body.response_format = { type: 'json_object' };
    }
    if (request.maxTokens) {
      body.max_tokens = request.maxTokens;
    }

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.openAiApiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`OpenAI API returned status ${res.status}`);
    }

    const data = (await res.json()) as any;
    const content = data.choices?.[0]?.message?.content || '';
    const promptTokens = data.usage?.prompt_tokens || 100;
    const completionTokens = data.usage?.completion_tokens || 50;
    const totalTokens = promptTokens + completionTokens;
    const estimatedCostUsd = (promptTokens * 0.00015 + completionTokens * 0.0006) / 1000;

    let parsedJson: any = null;
    if (request.jsonMode && content) {
      try {
        parsedJson = JSON.parse(content);
      } catch (e: any) {
        this.logger.warn(`Failed to parse OpenAI JSON output: ${e.message}`);
      }
    }

    return {
      content,
      parsedJson,
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd,
      latencyMs: 0,
      provider: AI_PROVIDER_NAME.OPENAI,
      model: this.openAiModel,
    };
  }

  private async callGemini(request: IAiCompletionRequest): Promise<IAiCompletionResponse> {
    const sanitizedUserPrompt = this.sanitizePrompt(request.userPrompt);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.geminiModel}:generateContent?key=${this.geminiApiKey}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: `${request.systemPrompt}\n\nUser Instruction:\n${sanitizedUserPrompt}` },
            ],
          },
        ],
        generationConfig: {
          temperature: request.temperature ?? 0.1,
          responseMimeType: request.jsonMode ? 'application/json' : 'text/plain',
        },
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`Gemini API returned status ${res.status}`);
    }

    const data = (await res.json()) as any;
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const promptTokens = data.usageMetadata?.promptTokenCount || 100;
    const completionTokens = data.usageMetadata?.candidatesTokenCount || 50;
    const totalTokens = promptTokens + completionTokens;
    const estimatedCostUsd = (promptTokens * 0.000075 + completionTokens * 0.0003) / 1000;

    let parsedJson: any = null;
    if (request.jsonMode && content) {
      try {
        parsedJson = JSON.parse(content);
      } catch (e: any) {
        this.logger.warn(`Failed to parse Gemini JSON output: ${e.message}`);
      }
    }

    return {
      content,
      parsedJson,
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd,
      latencyMs: 0,
      provider: AI_PROVIDER_NAME.GEMINI,
      model: this.geminiModel,
    };
  }

  private async callAnthropic(request: IAiCompletionRequest): Promise<IAiCompletionResponse> {
    const sanitizedUserPrompt = this.sanitizePrompt(request.userPrompt);
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.anthropicApiKey || '',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.anthropicModel,
        system: request.systemPrompt,
        messages: [{ role: 'user', content: sanitizedUserPrompt }],
        max_tokens: request.maxTokens || 2048,
        temperature: request.temperature ?? 0.1,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`Anthropic API returned status ${res.status}`);
    }

    const data = (await res.json()) as any;
    const content = data.content?.[0]?.text || '';
    const promptTokens = data.usage?.input_tokens || 100;
    const completionTokens = data.usage?.output_tokens || 50;
    const totalTokens = promptTokens + completionTokens;
    const estimatedCostUsd = (promptTokens * 0.003 + completionTokens * 0.015) / 1000;

    let parsedJson: any = null;
    if (request.jsonMode && content) {
      try {
        parsedJson = JSON.parse(content);
      } catch (e: any) {
        this.logger.warn(`Failed to parse Anthropic JSON output: ${e.message}`);
      }
    }

    return {
      content,
      parsedJson,
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd,
      latencyMs: 0,
      provider: AI_PROVIDER_NAME.ANTHROPIC,
      model: this.anthropicModel,
    };
  }

  /**
   * Deterministic sandboxed mock provider for testing and offline/fallback execution.
   */
  private async callMockProvider(request: IAiCompletionRequest): Promise<IAiCompletionResponse> {
    const promptLower = request.userPrompt.toLowerCase();

    let content = 'Workflow intelligence analysis complete.';
    let parsedJson: any = null;

    if (request.jsonMode) {
      if (promptLower.includes('quotation') || promptLower.includes('sales representative')) {
        parsedJson = {
          businessObjective: 'Automated quotation lead triage, manager alert and SLA response tracking',
          trigger: {
            type: 'crm.lead_created',
            sourceDomain: 'crm',
            description: 'Triggered when a customer submits a new quotation request',
          },
          actions: [
            {
              actionKey: 'assign_sales_rep',
              domainAdapter: 'crm',
              actionName: 'assign_lead',
              description: 'Assigns request to available sales representative',
              requiredInputs: { assignmentStrategy: 'ROUND_ROBIN', targetRole: 'sales_rep' },
            },
            {
              actionKey: 'notify_sales_manager',
              domainAdapter: 'operations',
              actionName: 'send_notification',
              description: 'Alerts sales manager via urgent notification channel',
              requiredInputs: { priority: 'URGENT', channel: 'TELEGRAM_OR_EMAIL' },
              dependsOn: ['assign_sales_rep'],
            },
          ],
          conditions: [
            {
              conditionKey: 'check_rep_contact',
              expression: "lead.contactStatus == 'CONTACTED'",
              trueBranchNext: 'log_sla_success',
              falseBranchNext: 'escalate_unresponsive_lead',
            },
          ],
          delays: [
            {
              delayKey: 'wait_rep_response_window',
              durationMinutes: 1440,
              businessCalendar: 'STANDARD_BUSINESS_HOURS',
            },
          ],
          approvals: [
            {
              approvalKey: 'manager_escalation_review',
              title: 'Supervisory Escalation Review for Overdue Quote Request',
              requiredRole: 'sales_manager',
              consensusPolicy: 'FIRST_RESPONSE',
              timeoutHours: 24,
            },
          ],
          escalations: [
            {
              escalationKey: 'sla_breach_ladder',
              triggerCondition: 'delay_elapsed_without_contact',
              action: 'REASSIGN_MANAGER',
              targetRole: 'sales_director',
            },
          ],
          integrations: ['crm', 'operations'],
          completionCondition: 'Lead contacted or manager escalation completed',
          failureCondition: 'Lead unassigned or system communication error',
          confidenceScore: 0.94,
        };
      } else {
        parsedJson = {
          businessObjective: 'General enterprise business automation process',
          trigger: {
            type: 'webhook',
            sourceDomain: 'operations',
            description: 'Generic event trigger',
          },
          actions: [
            {
              actionKey: 'process_business_event',
              domainAdapter: 'operations',
              actionName: 'execute_task',
              description: 'Executes core automated task',
              requiredInputs: { actionType: 'standard_dispatch' },
            },
          ],
          conditions: [],
          delays: [],
          approvals: [],
          escalations: [],
          integrations: ['operations'],
          completionCondition: 'Action executed successfully',
          failureCondition: 'Task execution failure',
          confidenceScore: 0.88,
        };
      }
      content = JSON.stringify(parsedJson);
    }

    return {
      content,
      parsedJson,
      promptTokens: 120,
      completionTokens: 85,
      totalTokens: 205,
      estimatedCostUsd: 0.0001,
      latencyMs: 15,
      provider: AI_PROVIDER_NAME.MOCK,
      model: 'mock-workflow-engine-v1',
    };
  }
}
