import { Injectable, Logger, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { DiscoveryService } from '../../discovery/discovery.service';
import { LeadsService } from '../../crm/leads/leads.service';
import { PipelinesService } from '../../crm/pipelines/pipelines.service';
import { TasksService } from '../../crm/tasks/tasks.service';
import { CrmAnalyticsService } from '../../crm/analytics/crm-analytics.service';
import { TelegramNotificationService } from '../../telegram/services/telegram-notification.service';
import { TOOL_NAMES, RISK_CATEGORIES } from '@flowreach/shared';

export interface IToolDefinition {
  name: string;
  description: string;
  requiredPermission: string;
  riskCategory: string;
  inputSchema: Record<string, any>;
  outputSchema: Record<string, any>;
  handler: (orgId: string, userId: string, params: any) => Promise<any>;
}

@Injectable()
export class AgentToolRegistryService {
  private readonly logger = new Logger(AgentToolRegistryService.name);
  private readonly tools = new Map<string, IToolDefinition>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly discoveryService: DiscoveryService,
    private readonly leadsService: LeadsService,
    private readonly pipelinesService: PipelinesService,
    private readonly tasksService: TasksService,
    private readonly crmAnalyticsService: CrmAnalyticsService,
    private readonly telegramNotificationService: TelegramNotificationService,
  ) {
    this.registerStandardTools();
  }

  private registerStandardTools() {
    // 1. SearchBusinesses
    this.registerTool({
      name: TOOL_NAMES.SEARCH_BUSINESSES,
      description: 'Search prospective businesses using natural language criteria, location, and industry.',
      requiredPermission: 'discovery:read',
      riskCategory: RISK_CATEGORIES.CATEGORY_A_READONLY,
      inputSchema: { query: 'string', location: 'string?', countryCode: 'string?', limit: 'number?' },
      outputSchema: { businesses: 'array', total: 'number' },
      handler: async (orgId, userId, params) => {
        return this.discoveryService.executeSearch(orgId, userId, {
          naturalQuery: params.query || `${params.category || ''} in ${params.location || ''}`.trim(),
          countryCode: params.countryCode,
        });
      },
    });

    // 2. GetBusinessDetails
    this.registerTool({
      name: TOOL_NAMES.GET_BUSINESS_DETAILS,
      description: 'Retrieve detailed information for a verified business profile.',
      requiredPermission: 'discovery:read',
      riskCategory: RISK_CATEGORIES.CATEGORY_A_READONLY,
      inputSchema: { profileId: 'string' },
      outputSchema: { profile: 'object' },
      handler: async (orgId, userId, params) => {
        return this.prisma.businessProfile.findFirst({
          where: { id: params.profileId, organisationId: orgId },
        });
      },
    });

    // 3. CreateDiscoveryJob
    this.registerTool({
      name: TOOL_NAMES.CREATE_DISCOVERY_JOB,
      description: 'Create an asynchronous batch discovery search job.',
      requiredPermission: 'discovery:create',
      riskCategory: RISK_CATEGORIES.CATEGORY_B_LOW_RISK,
      inputSchema: { query: 'string', countryCode: 'string?' },
      outputSchema: { searchId: 'string', status: 'string' },
      handler: async (orgId, userId, params) => {
        return this.discoveryService.executeSearch(orgId, userId, {
          naturalQuery: params.query,
          countryCode: params.countryCode,
        });
      },
    });

    // 4. GetDiscoveryResults
    this.registerTool({
      name: TOOL_NAMES.GET_DISCOVERY_RESULTS,
      description: 'Fetch results of a previous business discovery run.',
      requiredPermission: 'discovery:read',
      riskCategory: RISK_CATEGORIES.CATEGORY_A_READONLY,
      inputSchema: { searchId: 'string' },
      outputSchema: { candidates: 'array' },
      handler: async (orgId, userId, params) => {
        return this.prisma.discoverySearchResult.findMany({
          where: { searchId: params.searchId },
          include: { business: true },
          take: 20,
        });
      },
    });

    // 5. GetLead
    this.registerTool({
      name: TOOL_NAMES.GET_LEAD,
      description: 'Fetch complete 360-degree information for a CRM lead.',
      requiredPermission: 'leads:read',
      riskCategory: RISK_CATEGORIES.CATEGORY_A_READONLY,
      inputSchema: { leadId: 'string' },
      outputSchema: { lead: 'object' },
      handler: async (orgId, userId, params) => {
        return this.leadsService.findById(orgId, params.leadId);
      },
    });

    // 6. SearchLeads
    this.registerTool({
      name: TOOL_NAMES.SEARCH_LEADS,
      description: 'Search leads in the CRM by keyword, stage, or qualification score.',
      requiredPermission: 'leads:read',
      riskCategory: RISK_CATEGORIES.CATEGORY_A_READONLY,
      inputSchema: { query: 'string?', page: 'number?', limit: 'number?' },
      outputSchema: { leads: 'array', total: 'number' },
      handler: async (orgId, userId, params) => {
        return this.leadsService.findAll(orgId, {
          search: params.query,
          page: params.page || 1,
          limit: params.limit || 10,
        });
      },
    });

    // 7. ScoreLead
    this.registerTool({
      name: TOOL_NAMES.SCORE_LEAD,
      description: 'Trigger AI ICP scoring and qualification for a target lead.',
      requiredPermission: 'leads:write',
      riskCategory: RISK_CATEGORIES.CATEGORY_B_LOW_RISK,
      inputSchema: { leadId: 'string' },
      outputSchema: { score: 'number', qualificationLevel: 'string' },
      handler: async (orgId, userId, params) => {
        const lead = await this.leadsService.findById(orgId, params.leadId);
        return {
          leadId: lead.id,
          leadScore: lead.leadScore,
          qualificationLevel: lead.scoreClassification,
          scoreReasoning: lead.scoreReasoning,
        };
      },
    });

    // 8. UpdateLead
    this.registerTool({
      name: TOOL_NAMES.UPDATE_LEAD,
      description: 'Update authorized fields on a CRM lead.',
      requiredPermission: 'leads:write',
      riskCategory: RISK_CATEGORIES.CATEGORY_B_LOW_RISK,
      inputSchema: { leadId: 'string', data: 'object' },
      outputSchema: { lead: 'object' },
      handler: async (orgId, userId, params) => {
        return this.leadsService.update(orgId, params.leadId, params.data);
      },
    });

    // 9. GetPipeline
    this.registerTool({
      name: TOOL_NAMES.GET_PIPELINE,
      description: 'Retrieve sales pipeline stages, deal volumes, and win probabilities.',
      requiredPermission: 'pipelines:read',
      riskCategory: RISK_CATEGORIES.CATEGORY_A_READONLY,
      inputSchema: {},
      outputSchema: { pipeline: 'object', stages: 'array' },
      handler: async (orgId, userId, params) => {
        const pipeline = await this.pipelinesService.ensureDefaultPipeline(orgId);
        const stages = await this.prisma.pipelineStage.findMany({
          where: { pipelineId: pipeline.id },
          include: { _count: { select: { leads: true } } },
          orderBy: { orderIndex: 'asc' },
        });
        return { pipeline, stages };
      },
    });

    // 10. CreateTask
    this.registerTool({
      name: TOOL_NAMES.CREATE_TASK,
      description: 'Create an internal sales task or follow-up reminder.',
      requiredPermission: 'tasks:write',
      riskCategory: RISK_CATEGORIES.CATEGORY_B_LOW_RISK,
      inputSchema: { title: 'string', leadId: 'string?', dueInHours: 'number?', priority: 'string?' },
      outputSchema: { task: 'object' },
      handler: async (orgId, userId, params) => {
        const dueDate = new Date(Date.now() + (params.dueInHours || 24) * 3600 * 1000);
        return this.tasksService.create(orgId, userId, {
          title: params.title,
          leadId: params.leadId,
          dueDate: dueDate.toISOString(),
          priority: params.priority || 'medium',
        });
      },
    });

    // 11. GetTasks
    this.registerTool({
      name: TOOL_NAMES.GET_TASKS,
      description: 'List pending or overdue tasks in the organization.',
      requiredPermission: 'tasks:read',
      riskCategory: RISK_CATEGORIES.CATEGORY_A_READONLY,
      inputSchema: { status: 'string?' },
      outputSchema: { tasks: 'array' },
      handler: async (orgId, userId, params) => {
        return this.tasksService.findAll(orgId, { status: params.status || 'pending' });
      },
    });

    // 12. GetFollowUps
    this.registerTool({
      name: TOOL_NAMES.GET_FOLLOWUPS,
      description: 'List upcoming sales follow-ups and meetings for the active user.',
      requiredPermission: 'tasks:read',
      riskCategory: RISK_CATEGORIES.CATEGORY_A_READONLY,
      inputSchema: {},
      outputSchema: { followups: 'array' },
      handler: async (orgId, userId, params) => {
        return this.tasksService.findAll(orgId, { assignedUserId: userId, status: 'pending' });
      },
    });

    // 13. GenerateEmailDraft
    this.registerTool({
      name: TOOL_NAMES.GENERATE_EMAIL_DRAFT,
      description: 'Draft a personalized sales email saved to CRM drafts for mandatory human review.',
      requiredPermission: 'leads:write',
      riskCategory: RISK_CATEGORIES.CATEGORY_B_LOW_RISK,
      inputSchema: { leadId: 'string', subject: 'string', body: 'string' },
      outputSchema: { draft: 'object' },
      handler: async (orgId, userId, params) => {
        return this.prisma.salesMessageDraft.create({
          data: {
            organisationId: orgId,
            leadId: params.leadId,
            messageType: 'intro_email',
            tone: 'professional',
            subject: params.subject,
            bodyHtml: params.body,
            bodyText: params.body,
            status: 'draft',
            createdById: userId,
          },
        });
      },
    });

    // 14. GenerateProposalDraft
    this.registerTool({
      name: TOOL_NAMES.GENERATE_PROPOSAL_DRAFT,
      description: 'Draft a proposal outline based on lead specifications for review.',
      requiredPermission: 'leads:write',
      riskCategory: RISK_CATEGORIES.CATEGORY_B_LOW_RISK,
      inputSchema: { leadId: 'string', title: 'string', content: 'string' },
      outputSchema: { proposal: 'object' },
      handler: async (orgId, userId, params) => {
        return this.prisma.salesDocument.create({
          data: {
            organisationId: orgId,
            leadId: params.leadId,
            fileName: params.title || 'Proposal.pdf',
            fileKey: `proposals/${params.leadId}-${Date.now()}.pdf`,
            fileUrl: 'https://flowreach.ai/documents/demo.pdf',
            documentType: 'proposal',
            fileSize: 1024,
            mimeType: 'application/pdf',
            uploadedById: userId,
          },
        });
      },
    });

    // 15. GenerateReport
    this.registerTool({
      name: TOOL_NAMES.GENERATE_REPORT,
      description: 'Compile an executive sales and conversion report from actual database records.',
      requiredPermission: 'reports:read',
      riskCategory: RISK_CATEGORIES.CATEGORY_A_READONLY,
      inputSchema: {},
      outputSchema: { metrics: 'object' },
      handler: async (orgId, userId, params) => {
        return this.crmAnalyticsService.getMetrics(orgId);
      },
    });

    // 16. SendTelegramNotification
    this.registerTool({
      name: TOOL_NAMES.SEND_TELEGRAM_NOTIFICATION,
      description: 'Deliver an internal alert or task reminder to a linked team member on Telegram.',
      requiredPermission: 'notifications:write',
      riskCategory: RISK_CATEGORIES.CATEGORY_B_LOW_RISK,
      inputSchema: { message: 'string' },
      outputSchema: { delivered: 'boolean' },
      handler: async (orgId, userId, params) => {
        await this.telegramNotificationService.dispatchNotification({
          userId,
          organisationId: orgId,
          title: 'AI Notification',
          message: params.message,
          category: 'lead_assigned',
        });
        return { delivered: true };
      },
    });

    // 17. CreateWorkflow
    this.registerTool({
      name: TOOL_NAMES.CREATE_WORKFLOW,
      description: 'Create an automated workflow definition.',
      requiredPermission: 'workflows:write',
      riskCategory: RISK_CATEGORIES.CATEGORY_B_LOW_RISK,
      inputSchema: { name: 'string', triggerType: 'string', steps: 'array' },
      outputSchema: { workflow: 'object' },
      handler: async (orgId, userId, params) => {
        return this.prisma.automationWorkflow.create({
          data: {
            organisationId: orgId,
            name: params.name,
            triggerType: params.triggerType,
            stepsDefinition: params.steps || [],
            isActive: true,
          },
        });
      },
    });

    // 18. ExecuteWorkflow
    this.registerTool({
      name: TOOL_NAMES.EXECUTE_WORKFLOW,
      description: 'Trigger an execution run of an active workflow.',
      requiredPermission: 'workflows:execute',
      riskCategory: RISK_CATEGORIES.CATEGORY_B_LOW_RISK,
      inputSchema: { workflowId: 'string', payload: 'object?' },
      outputSchema: { execution: 'object' },
      handler: async (orgId, userId, params) => {
        return this.prisma.automationExecution.create({
          data: {
            organisationId: orgId,
            workflowId: params.workflowId,
            triggerType: 'manual',
            triggerPayload: params.payload || {},
            status: 'pending',
          },
        });
      },
    });

    // 19. GetAutomationStatus
    this.registerTool({
      name: TOOL_NAMES.GET_AUTOMATION_STATUS,
      description: 'Inspect execution status and recent run logs of automated workflows.',
      requiredPermission: 'workflows:read',
      riskCategory: RISK_CATEGORIES.CATEGORY_A_READONLY,
      inputSchema: {},
      outputSchema: { executions: 'array' },
      handler: async (orgId, userId, params) => {
        return this.prisma.automationExecution.findMany({
          where: { organisationId: orgId },
          take: 10,
          orderBy: { createdAt: 'desc' },
        });
      },
    });

    this.logger.log(`Registered ${this.tools.size} strongly typed tools in Tool Registry.`);
  }

  registerTool(tool: IToolDefinition) {
    this.tools.set(tool.name, tool);
  }

  getTool(name: string): IToolDefinition | undefined {
    return this.tools.get(name);
  }

  getAllTools(): IToolDefinition[] {
    return Array.from(this.tools.values());
  }

  async executeTool(name: string, orgId: string, userId: string, params: any): Promise<any> {
    const tool = this.tools.get(name);
    if (!tool) {
      throw new BadRequestException(`Tool '${name}' is not registered in Agent Tool Registry.`);
    }

    this.logger.log(`Executing tool '${name}' for org ${orgId} (Risk: ${tool.riskCategory})`);

    const startTime = Date.now();
    try {
      const result = await tool.handler(orgId, userId, params);
      const durationMs = Date.now() - startTime;
      this.logger.log(`Tool '${name}' completed in ${durationMs}ms`);
      return result;
    } catch (err: any) {
      this.logger.error(`Error executing tool '${name}': ${err.message}`, err.stack);
      throw err;
    }
  }
}
