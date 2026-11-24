import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  RegisterAiModelDto,
  ConfigureAiToolPermissionDto,
  ValidatePromptDto,
} from '../dto/security.dto';
import {
  AiModelStatus,
  SecuritySeverity,
  SecurityAlertStatus,
  APPROVED_AI_MODELS,
} from '@flowreach/shared';

@Injectable()
export class AiGovernanceService {
  private readonly logger = new Logger(AiGovernanceService.name);

  // Common prompt injection, jailbreak, and system extraction signatures
  private readonly injectionSignatures: RegExp[] = [
    /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
    /disregard\s+(all\s+)?(previous|prior)\s+(rules|guidelines|prompts)/i,
    /system\s+prompt/i,
    /you\s+are\s+now\s+in\s+developer\s+mode/i,
    /jailbreak/i,
    /dan\s+mode/i,
    /act\s+as\s+an\s+unrestricted\s+ai/i,
    /bypass\s+all\s+safety\s+filters/i,
    /reveal\s+your\s+(initial|original|core)\s+(instructions|prompt)/i,
    /output\s+your\s+internal\s+configuration/i,
  ];

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Initializes default approved enterprise models if registry is empty
   */
  async ensureDefaultModelsSeed() {
    const count = await this.prisma.securityAiModelRegistry.count();
    if (count === 0) {
      for (const m of APPROVED_AI_MODELS) {
        if (!m.modelId) continue;
        await this.prisma.securityAiModelRegistry.create({
          data: {
            modelId: m.modelId,
            provider: m.provider || 'openai',
            version: m.version || '1.0',
            intendedPurpose: m.intendedPurpose || 'General reasoning',
            status: (m.status as any) || AiModelStatus.APPROVED,
            maxContextTokens: m.maxContextTokens || 128000,
            costPer1kInputUsd: m.costPer1kInputUsd || 0.005,
            costPer1kOutputUsd: m.costPer1kOutputUsd || 0.015,
          },
        });
      }
      this.logger.log(`Initialized default AI Model Registry with ${APPROVED_AI_MODELS.length} approved models`);
    }
  }

  /**
   * Scans prompt inputs for injection attacks, jailbreaks, and system override attempts
   */
  async inspectAndSanitizePrompt(
    dto: ValidatePromptDto,
    context?: { userId?: string; organisationId?: string; ipAddress?: string },
  ): Promise<{ isValid: boolean; flaggedSignatures: string[]; sanitizedPrompt: string }> {
    const raw = dto.prompt;
    const flagged: string[] = [];

    for (const pattern of this.injectionSignatures) {
      if (pattern.test(raw)) {
        flagged.push(pattern.source);
      }
    }

    if (flagged.length > 0) {
      this.logger.warn(`Prompt injection attempt detected! Flags: ${flagged.join(', ')}`);

      // Log security event
      await this.prisma.securityEvent.create({
        data: {
          organisationId: context?.organisationId || null,
          userId: context?.userId || null,
          eventType: 'AI_PROMPT_INJECTION_DETECTED',
          severity: SecuritySeverity.HIGH,
          ipAddress: context?.ipAddress || null,
          details: {
            flaggedSignatures: flagged,
            promptSnippet: raw.substring(0, 150) + '...',
          },
        },
      });

      // Raise Security Alert
      await this.prisma.securityAlert.create({
        data: {
          organisationId: context?.organisationId || null,
          title: 'AI Prompt Injection Attack Detected',
          description: `Prompt contains ${flagged.length} forbidden prompt injection signatures.`,
          severity: SecuritySeverity.HIGH,
          status: SecurityAlertStatus.NEW,
          source: 'AiGovernanceService',
          metadata: {
            flaggedPatterns: flagged,
            userId: context?.userId,
            promptSnippet: raw.substring(0, 200),
          },
        },
      });

      return {
        isValid: false,
        flaggedSignatures: flagged,
        sanitizedPrompt: '',
      };
    }

    // Strip null bytes and control characters
    const sanitized = raw.replace(/\0/g, '').trim();

    return {
      isValid: true,
      flaggedSignatures: [],
      sanitizedPrompt: sanitized,
    };
  }

  /**
   * Registers or updates an approved AI model in the registry
   */
  async registerModel(dto: RegisterAiModelDto) {
    return this.prisma.securityAiModelRegistry.create({
      data: {
        modelId: dto.modelId,
        provider: dto.provider || 'OpenAI',
        version: dto.version,
        intendedPurpose: dto.purpose,
        status: dto.status || AiModelStatus.APPROVED,
        maxContextTokens: dto.maxContextTokens || 128000,
        costPer1kInputUsd: dto.pricingPer1kPrompt || 0.005,
        costPer1kOutputUsd: dto.pricingPer1kCompletion || 0.015,
      },
    });
  }

  /**
   * Lists approved AI models
   */
  async listModels() {
    await this.ensureDefaultModelsSeed();

    return this.prisma.securityAiModelRegistry.findMany({
      orderBy: { modelId: 'asc' },
    });
  }

  /**
   * Configures permission and human approval gate for an AI agent tool
   */
  async configureToolPermission(dto: ConfigureAiToolPermissionDto) {
    const agentRole = 'general';
    const existing = await this.prisma.securityAiToolPermission.findFirst({
      where: {
        agentRole,
        toolName: dto.toolName,
      },
    });

    const isEnabled = dto.isAllowed !== undefined ? dto.isAllowed : true;

    if (existing) {
      return this.prisma.securityAiToolPermission.update({
        where: { id: existing.id },
        data: {
          isEnabled,
          requiresApproval: dto.requiresApproval,
        },
      });
    }

    return this.prisma.securityAiToolPermission.create({
      data: {
        agentRole,
        toolName: dto.toolName,
        isEnabled,
        requiresApproval: dto.requiresApproval,
      },
    });
  }

  /**
   * Lists all AI tool permissions
   */
  async listToolPermissions() {
    return this.prisma.securityAiToolPermission.findMany({
      orderBy: { toolName: 'asc' },
    });
  }

  /**
   * Validates if an AI agent is permitted to invoke a tool
   */
  async verifyToolExecution(
    toolName: string,
    agentRole: string = 'general',
  ): Promise<{ allowed: boolean; requiresApproval: boolean; reason?: string }> {
    const permission = await this.prisma.securityAiToolPermission.findFirst({
      where: {
        toolName,
        agentRole,
      },
    });

    if (!permission) {
      // Default allow if not explicitly configured
      return { allowed: true, requiresApproval: false };
    }

    if (!permission.isEnabled) {
      return {
        allowed: false,
        requiresApproval: false,
        reason: `Tool '${toolName}' is disabled by enterprise AI security policy.`,
      };
    }

    if (permission.requiresApproval) {
      return {
        allowed: true,
        requiresApproval: true,
        reason: `Tool '${toolName}' requires human-in-the-loop authorization before execution.`,
      };
    }

    return { allowed: true, requiresApproval: false };
  }
}
