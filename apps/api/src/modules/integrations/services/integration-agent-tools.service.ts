import { Injectable, Logger, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConnectorRegistryService } from './connector-registry.service';
import { AiIntegrationAgentActionDto } from '@flowreach/shared';

@Injectable()
export class IntegrationAgentToolsService {
  private readonly logger = new Logger(IntegrationAgentToolsService.name);

  // Permitted tools matrix per agent role
  private readonly agentToolPermissions: Record<string, string[]> = {
    sales_agent: ['crm_get_lead', 'crm_create_opportunity', 'crm_update_deal', 'send_slack_alert'],
    marketing_agent: ['get_campaign_stats', 'sync_newsletter_subscribers', 'send_slack_alert'],
    cs_agent: ['get_support_tickets', 'log_customer_issue', 'send_slack_alert'],
    finance_agent: ['get_invoice_status', 'reconcile_payment'],
    executive_assistant: ['get_calendar_availability', 'schedule_meeting', 'send_slack_alert'],
  };

  constructor(
    private readonly prisma: PrismaService,
    private readonly connectorRegistry: ConnectorRegistryService,
  ) {}

  /**
   * Execute an authorized integration action on behalf of an autonomous AI Agent.
   */
  async executeAgentAction(params: {
    organisationId: string;
    agentCode: string;
    accountId: string;
    actionName: string;
    payload: Record<string, any>;
  }): Promise<AiIntegrationAgentActionDto> {
    const { organisationId, agentCode, accountId, actionName, payload } = params;

    // 1. Verify least-privilege permission
    const allowedTools = this.agentToolPermissions[agentCode] || [];
    if (!allowedTools.includes(actionName)) {
      await this.prisma.aiIntegrationAgentAction.create({
        data: {
          organisationId,
          agentCode,
          accountId,
          providerKey: 'unknown',
          actionName,
          requestPayload: payload,
          executionStatus: 'blocked_permission',
          errorMessage: `Agent ${agentCode} does not possess permission for action "${actionName}".`,
          durationMs: 0,
        },
      });
      throw new ForbiddenException(`Agent ${agentCode} lacks authorization to invoke "${actionName}".`);
    }

    // 2. Retrieve account and verify active status
    const account = await this.prisma.enterpriseIntegrationAccount.findFirst({
      where: { id: accountId, organisationId, status: 'active' },
    });

    if (!account) {
      throw new ForbiddenException(`Integration account ${accountId} is inactive or not found.`);
    }

    const credentials = this.connectorRegistry.decryptCredentials(account.encryptedCredentials);
    const connector = this.connectorRegistry.getConnector(account.providerKey);

    const startTime = Date.now();
    let responsePayload: any = null;
    let executionStatus = 'success';
    let errorMessage: string | null = null;

    try {
      if (connector.executeAction) {
        const result = await connector.executeAction(actionName, payload, credentials);
        responsePayload = result.data;
        if (!result.success) {
          executionStatus = 'failed';
          errorMessage = result.error || 'Execution returned unsuccessful status';
        }
      } else {
        responsePayload = { action: actionName, status: 'executed_generic' };
      }
    } catch (err: any) {
      executionStatus = 'failed';
      errorMessage = err.message;
    }

    const durationMs = Date.now() - startTime;

    const actionRecord = await this.prisma.aiIntegrationAgentAction.create({
      data: {
        organisationId,
        agentCode,
        accountId: account.id,
        providerKey: account.providerKey,
        actionName,
        requestPayload: payload,
        responsePayload: responsePayload || {},
        executionStatus,
        errorMessage,
        durationMs,
      },
    });

    this.logger.log(`Agent ${agentCode} executed ${account.providerKey}.${actionName} (${executionStatus}) in ${durationMs}ms`);

    return {
      id: actionRecord.id,
      organisationId: actionRecord.organisationId,
      agentCode: actionRecord.agentCode,
      accountId: actionRecord.accountId,
      providerKey: actionRecord.providerKey,
      actionName: actionRecord.actionName,
      requestPayload: actionRecord.requestPayload as Record<string, any>,
      responsePayload: (actionRecord.responsePayload as Record<string, any>) || undefined,
      executionStatus: actionRecord.executionStatus as any,
      errorMessage: actionRecord.errorMessage || undefined,
      durationMs: actionRecord.durationMs,
      executedAt: actionRecord.executedAt.toISOString(),
    };
  }

  /**
   * List recent AI agent integration actions.
   */
  async listAgentActions(organisationId: string, agentCode?: string): Promise<AiIntegrationAgentActionDto[]> {
    const actions = await this.prisma.aiIntegrationAgentAction.findMany({
      where: {
        organisationId,
        ...(agentCode ? { agentCode } : {}),
      },
      orderBy: { executedAt: 'desc' },
      take: 50,
    });

    return actions.map((a) => ({
      id: a.id,
      organisationId: a.organisationId,
      agentCode: a.agentCode,
      accountId: a.accountId,
      providerKey: a.providerKey,
      actionName: a.actionName,
      requestPayload: a.requestPayload as Record<string, any>,
      responsePayload: (a.responsePayload as Record<string, any>) || undefined,
      executionStatus: a.executionStatus as any,
      errorMessage: a.errorMessage || undefined,
      durationMs: a.durationMs,
      executedAt: a.executedAt.toISOString(),
    }));
  }
}
