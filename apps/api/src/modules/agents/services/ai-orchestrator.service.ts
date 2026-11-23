import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AgentRegistryService } from './agent-registry.service';
import { AgentToolRegistryService } from './agent-tool-registry.service';
import { AiMemoryService } from './ai-memory.service';
import { ApprovalService } from '../../approvals/services/approval.service';
import { ExecuteGoalDto } from '../dto/agent.dto';
import { AGENT_KEYS, TOOL_NAMES, RISK_CATEGORIES } from '@flowreach/shared';

@Injectable()
export class AiOrchestratorService {
  private readonly logger = new Logger(AiOrchestratorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly agentRegistry: AgentRegistryService,
    private readonly toolRegistry: AgentToolRegistryService,
    private readonly memoryService: AiMemoryService,
    private readonly approvalService: ApprovalService,
  ) {}

  async executeGoal(orgId: string, userId: string, dto: ExecuteGoalDto) {
    const { goal, preferredAgentKey } = dto;
    this.logger.log(`Received goal for org ${orgId} from user ${userId}: "${goal}"`);

    // 1. Determine optimal agent
    const agentKey = preferredAgentKey || this.classifyGoalToAgent(goal);
    const agent = await this.agentRegistry.getAgentByKey(agentKey, orgId);

    if (!agent.isEnabled) {
      throw new BadRequestException(`Assigned agent '${agent.name}' is currently disabled.`);
    }

    // 2. Create Execution Record
    const execution = await this.prisma.aiAgentExecution.create({
      data: {
        organisationId: orgId,
        userId,
        agentId: agent.id,
        goal,
        status: 'running',
        startedAt: new Date(),
      },
    });

    // 3. Plan Tasks (Decomposition)
    const plannedTasks = this.decomposeGoal(goal, agentKey);

    await this.prisma.aiAgentExecution.update({
      where: { id: execution.id },
      data: { plan: plannedTasks },
    });

    // Persist tasks in database
    for (let i = 0; i < plannedTasks.length; i++) {
      const t = plannedTasks[i];
      await this.prisma.aiAgentTask.create({
        data: {
          executionId: execution.id,
          taskIndex: i + 1,
          description: t.description,
          toolName: t.toolName,
          status: 'pending',
          dependencies: t.dependencies || [],
          inputPayload: t.inputPayload || {},
        },
      });
    }

    // 4. Execute Tasks Sequentially
    let totalPromptTokens = 150; // Base planning tokens
    let totalCompletionTokens = 80;
    let executionStatus = 'completed';
    let summary = '';
    const results: any[] = [];

    for (let i = 0; i < plannedTasks.length; i++) {
      const task = plannedTasks[i];
      const stepStartTime = Date.now();

      // Check tool definition & risk classification
      if (task.toolName) {
        const tool = this.toolRegistry.getTool(task.toolName);

        if (tool && tool.riskCategory === RISK_CATEGORIES.CATEGORY_C_HIGH_IMPACT) {
          // Gate high-impact action behind Human Approval
          this.logger.log(`Task '${task.description}' requires Category C human approval.`);

          const approval = await this.approvalService.createApproval(orgId, userId, {
            actionType: task.toolName,
            targetEntity: 'agent_task',
            proposedPayload: task.inputPayload,
            agentExecutionId: execution.id,
            riskCategory: RISK_CATEGORIES.CATEGORY_C_HIGH_IMPACT,
          });

          await this.prisma.aiAgentTaskStep.create({
            data: {
              executionId: execution.id,
              stepIndex: i + 1,
              actionType: 'approval_wait',
              toolName: task.toolName,
              inputData: task.inputPayload,
              outputData: { approvalId: approval.id, status: 'pending_approval' },
              durationMs: Date.now() - stepStartTime,
              status: 'waiting_approval',
            },
          });

          executionStatus = 'waiting_approval';
          summary = `Execution paused. Action '${task.toolName}' requires human authorization in Approval Inbox.`;
          break; // Pause further execution until approved
        }

        // Execute approved or Category A/B tool
        try {
          const toolResult = await this.toolRegistry.executeTool(
            task.toolName,
            orgId,
            userId,
            task.inputPayload,
          );

          results.push(toolResult);
          totalPromptTokens += 120;
          totalCompletionTokens += 60;

          await this.prisma.aiAgentTaskStep.create({
            data: {
              executionId: execution.id,
              stepIndex: i + 1,
              actionType: 'tool_call',
              toolName: task.toolName,
              inputData: task.inputPayload,
              outputData: toolResult,
              durationMs: Date.now() - stepStartTime,
              status: 'completed',
            },
          });
        } catch (err: any) {
          this.logger.error(`Error executing task step '${task.description}': ${err.message}`);
          executionStatus = 'failed';
          summary = `Failed at step ${i + 1} (${task.description}): ${err.message}`;

          await this.prisma.aiAgentTaskStep.create({
            data: {
              executionId: execution.id,
              stepIndex: i + 1,
              actionType: 'tool_call',
              toolName: task.toolName,
              inputData: task.inputPayload,
              outputData: { error: err.message },
              durationMs: Date.now() - stepStartTime,
              status: 'failed',
            },
          });
          break;
        }
      }
    }

    if (executionStatus === 'completed') {
      summary = `Goal successfully executed by ${agent.name}. Generated ${results.length} operation outcomes.`;
    }

    // 5. Cost Tracking Calculation
    // gpt-4o-mini pricing: $0.15/1M prompt, $0.60/1M completion
    const costUsd =
      (totalPromptTokens / 1_000_000) * 0.15 + (totalCompletionTokens / 1_000_000) * 0.6;

    // Record AI Usage
    await this.prisma.aiUsageRecord.create({
      data: {
        organisationId: orgId,
        userId,
        agentKey,
        modelUsed: 'gpt-4o-mini',
        requestType: 'agent_task',
        promptTokens: totalPromptTokens,
        completionTokens: totalCompletionTokens,
        totalTokens: totalPromptTokens + totalCompletionTokens,
        estimatedCostUsd: costUsd,
        executionDurationMs: 150,
        status: executionStatus === 'failed' ? 'failed' : 'success',
      },
    });

    // Update execution status
    return this.prisma.aiAgentExecution.update({
      where: { id: execution.id },
      data: {
        status: executionStatus,
        resultSummary: summary,
        resultPayload: results,
        totalTokens: totalPromptTokens + totalCompletionTokens,
        promptTokens: totalPromptTokens,
        completionTokens: totalCompletionTokens,
        estimatedCostUsd: costUsd,
        completedAt: executionStatus !== 'running' ? new Date() : null,
      },
      include: {
        agent: true,
        steps: true,
        approvals: true,
      },
    });
  }

  private classifyGoalToAgent(goal: string): string {
    const lower = goal.toLowerCase();
    if (/find|search|discover|companies|agencies|businesses|hotels|restaurants/i.test(lower)) {
      return AGENT_KEYS.BUSINESS_DISCOVERY;
    }
    if (/score|qualif|bant|icp|evaluate/i.test(lower)) {
      return AGENT_KEYS.LEAD_QUALIFICATION;
    }
    if (/pipeline|deal|stage|crm|opp/i.test(lower)) {
      return AGENT_KEYS.CRM_MANAGEMENT;
    }
    if (/research|intelligence|competitor|needs|background/i.test(lower)) {
      return AGENT_KEYS.SALES_INTELLIGENCE;
    }
    if (/email|draft|proposal|intro|message|letter/i.test(lower)) {
      return AGENT_KEYS.SALES_COMMUNICATION;
    }
    if (/task|followup|follow-up|reminder|agenda|overdue/i.test(lower)) {
      return AGENT_KEYS.FOLLOWUP_TASK;
    }
    if (/report|analytic|metrics|revenue|summary|performance/i.test(lower)) {
      return AGENT_KEYS.REPORTING_ANALYTICS;
    }
    return AGENT_KEYS.CRM_MANAGEMENT;
  }

  private decomposeGoal(goal: string, agentKey: string): any[] {
    const lower = goal.toLowerCase();

    switch (agentKey) {
      case AGENT_KEYS.BUSINESS_DISCOVERY:
        return [
          {
            description: `Execute business search for: "${goal}"`,
            toolName: TOOL_NAMES.SEARCH_BUSINESSES,
            inputPayload: { query: goal, limit: 15 },
          },
        ];

      case AGENT_KEYS.LEAD_QUALIFICATION:
        return [
          {
            description: 'Fetch lead profile to evaluate',
            toolName: TOOL_NAMES.SEARCH_LEADS,
            inputPayload: { query: goal, limit: 1 },
          },
        ];

      case AGENT_KEYS.CRM_MANAGEMENT:
        return [
          {
            description: 'Retrieve current sales pipeline and deal distribution',
            toolName: TOOL_NAMES.GET_PIPELINE,
            inputPayload: {},
          },
        ];

      case AGENT_KEYS.SALES_INTELLIGENCE:
        return [
          {
            description: 'Search lead records to compile company intelligence',
            toolName: TOOL_NAMES.SEARCH_LEADS,
            inputPayload: { query: goal, limit: 1 },
          },
        ];

      case AGENT_KEYS.SALES_COMMUNICATION:
        return [
          {
            description: 'Generate tailored sales communication draft',
            toolName: TOOL_NAMES.GENERATE_EMAIL_DRAFT,
            inputPayload: {
              leadId: 'demo-lead',
              subject: `Introduction to Cloud Current Solutions - ${goal.slice(0, 30)}`,
              body: `Hello,\n\nWe noticed your operations and would love to connect regarding FlowReach AI solutions.\n\nBest regards,\nSales Team`,
            },
          },
        ];

      case AGENT_KEYS.FOLLOWUP_TASK:
        return [
          {
            description: 'Check pending and overdue sales tasks',
            toolName: TOOL_NAMES.GET_TASKS,
            inputPayload: { status: 'pending' },
          },
        ];

      case AGENT_KEYS.REPORTING_ANALYTICS:
        return [
          {
            description: 'Compile real-time sales pipeline and revenue report',
            toolName: TOOL_NAMES.GENERATE_REPORT,
            inputPayload: {},
          },
        ];

      default:
        return [
          {
            description: 'Analyze request and inspect current CRM records',
            toolName: TOOL_NAMES.GET_PIPELINE,
            inputPayload: {},
          },
        ];
    }
  }

  async getExecutionById(orgId: string, executionId: string) {
    return this.prisma.aiAgentExecution.findFirst({
      where: { id: executionId, organisationId: orgId },
      include: {
        agent: true,
        tasks: true,
        steps: true,
        approvals: true,
      },
    });
  }

  async getRecentExecutions(orgId: string, limit = 20) {
    return this.prisma.aiAgentExecution.findMany({
      where: { organisationId: orgId },
      include: {
        agent: true,
        _count: { select: { steps: true, approvals: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async getUsageAnalytics(orgId: string) {
    const records = await this.prisma.aiUsageRecord.findMany({
      where: { organisationId: orgId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const totalTokens = records.reduce((acc, r) => acc + r.totalTokens, 0);
    const totalCostUsd = records.reduce((acc, r) => acc + Number(r.estimatedCostUsd), 0);

    return {
      totalInvocations: records.length,
      totalTokens,
      totalCostUsd: Number(totalCostUsd.toFixed(4)),
      recentRecords: records.slice(0, 10),
    };
  }
}
