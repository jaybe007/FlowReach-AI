import { Injectable, Logger, OnModuleInit, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { STANDARD_AGENTS } from '@flowreach/shared';
import { UpdateAgentConfigDto } from '../dto/agent.dto';

@Injectable()
export class AgentRegistryService implements OnModuleInit {
  private readonly logger = new Logger(AgentRegistryService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.seedStandardAgents();
  }

  private async seedStandardAgents() {
    for (const agent of STANDARD_AGENTS) {
      try {
        await this.prisma.aiAgent.upsert({
          where: { key: agent.key },
          update: {
            name: agent.name,
            description: agent.description,
            category: agent.category,
            supportedTasks: agent.supportedTasks,
            systemPrompt: agent.systemPrompt,
          },
          create: {
            key: agent.key,
            name: agent.name,
            description: agent.description,
            category: agent.category,
            version: '1.0.0',
            isEnabled: true,
            supportedTasks: agent.supportedTasks,
            systemPrompt: agent.systemPrompt,
            modelConfig: {
              model: 'gpt-4o-mini',
              temperature: 0.2,
              maxTokens: 2000,
            },
            tokenLimitPerRun: 4000,
            executionTimeoutMs: 60000,
          },
        });
      } catch (err: any) {
        this.logger.warn(`Could not seed agent ${agent.key}: ${err.message}`);
      }
    }
    this.logger.log('Agent Registry initialized with 8 standard specialized agents.');
  }

  async getAllAgents(organisationId?: string) {
    return this.prisma.aiAgent.findMany({
      where: organisationId
        ? { OR: [{ organisationId }, { organisationId: null }] }
        : {},
      include: {
        tools: true,
        _count: { select: { executions: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getAgentByKey(key: string, organisationId?: string) {
    const agent = await this.prisma.aiAgent.findFirst({
      where: {
        key,
        ...(organisationId ? { OR: [{ organisationId }, { organisationId: null }] } : {}),
      },
      include: {
        tools: true,
      },
    });

    if (!agent) {
      throw new NotFoundException(`Agent with key '${key}' not found.`);
    }

    return agent;
  }

  async updateAgentConfig(key: string, dto: UpdateAgentConfigDto) {
    const agent = await this.prisma.aiAgent.findUnique({ where: { key } });
    if (!agent) {
      throw new NotFoundException(`Agent with key '${key}' not found.`);
    }

    return this.prisma.aiAgent.update({
      where: { key },
      data: {
        ...(dto.isEnabled !== undefined ? { isEnabled: dto.isEnabled } : {}),
        ...(dto.modelConfig ? { modelConfig: dto.modelConfig as any } : {}),
        ...(dto.tokenLimitPerRun ? { tokenLimitPerRun: dto.tokenLimitPerRun } : {}),
        ...(dto.executionTimeoutMs ? { executionTimeoutMs: dto.executionTimeoutMs } : {}),
      },
    });
  }

  async toggleAgentStatus(key: string, isEnabled: boolean) {
    return this.prisma.aiAgent.update({
      where: { key },
      data: { isEnabled },
    });
  }
}
