import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Headers,
  Req,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { EnterpriseIntegrationHubService } from '../services/enterprise-integration-hub.service';
import { OAuthClientManagerService } from '../services/oauth-client-manager.service';
import { IntelligentSyncEngineService } from '../services/intelligent-sync-engine.service';
import { InboundWebhookService } from '../services/inbound-webhook.service';
import { AiIntegrationAssistantService } from '../services/ai-integration-assistant.service';
import { IntegrationAgentToolsService } from '../services/integration-agent-tools.service';
import { IntegrationGovernanceService } from '../services/integration-governance.service';
import { IntegrationUsageBillingService } from '../services/integration-usage-billing.service';
import { ENTERPRISE_PROVIDERS, INTEGRATION_CATEGORIES, ConnectIntegrationAccountDto } from '@flowreach/shared';

@Controller('integrations')
export class EnterpriseIntegrationHubController {
  constructor(
    private readonly hubService: EnterpriseIntegrationHubService,
    private readonly oauthManager: OAuthClientManagerService,
    private readonly syncEngine: IntelligentSyncEngineService,
    private readonly inboundWebhookService: InboundWebhookService,
    private readonly assistantService: AiIntegrationAssistantService,
    private readonly agentToolsService: IntegrationAgentToolsService,
    private readonly governanceService: IntegrationGovernanceService,
    private readonly usageBillingService: IntegrationUsageBillingService,
  ) {}

  // --- CATALOG & DISCOVERY ---
  @Get('catalog')
  getCatalog() {
    return {
      success: true,
      data: {
        categories: INTEGRATION_CATEGORIES,
        providers: ENTERPRISE_PROVIDERS,
      },
    };
  }

  // --- ACCOUNT VAULT & CONNECTIONS ---
  @UseGuards(JwtAuthGuard, TenantGuard)
  @Get('accounts')
  async listAccounts(@Req() req: any, @Query('providerKey') providerKey?: string) {
    const orgId = req.user.organisationId;
    const accounts = await this.hubService.listAccounts(orgId, providerKey);
    return { success: true, data: accounts };
  }

  @UseGuards(JwtAuthGuard, TenantGuard)
  @Post('accounts')
  async connectAccount(@Req() req: any, @Body() dto: ConnectIntegrationAccountDto) {
    const orgId = req.user.organisationId;
    const userId = req.user.id;
    const account = await this.hubService.connectAccount(orgId, dto, userId);
    return { success: true, data: account };
  }

  @UseGuards(JwtAuthGuard, TenantGuard)
  @Get('accounts/:id')
  async getAccount(@Req() req: any, @Param('id') id: string) {
    const orgId = req.user.organisationId;
    const account = await this.hubService.getAccount(orgId, id);
    return { success: true, data: account };
  }

  @UseGuards(JwtAuthGuard, TenantGuard)
  @Delete('accounts/:id')
  async disconnectAccount(@Req() req: any, @Param('id') id: string) {
    const orgId = req.user.organisationId;
    const res = await this.hubService.disconnectAccount(orgId, id, req.user?.id);
    return res;
  }

  @UseGuards(JwtAuthGuard, TenantGuard)
  @Post('accounts/:id/health')
  async checkHealth(@Req() req: any, @Param('id') id: string) {
    const orgId = req.user.organisationId;
    const metric = await this.hubService.checkAccountHealth(orgId, id);
    return { success: true, data: metric };
  }

  // --- DATA SYNCHRONISATION ---
  @UseGuards(JwtAuthGuard, TenantGuard)
  @Post('accounts/:id/sync')
  async triggerSync(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { entityType: string; direction?: 'inbound' | 'outbound'; conflictPolicy?: any },
  ) {
    const orgId = req.user.organisationId;
    const result = await this.syncEngine.executeSync({
      organisationId: orgId,
      accountId: id,
      entityType: body.entityType || 'lead',
      direction: body.direction || 'inbound',
      conflictPolicy: body.conflictPolicy || 'source_wins',
    });
    return { success: true, data: result };
  }

  // --- THIRD-PARTY OAUTH PKCE ---
  @UseGuards(JwtAuthGuard, TenantGuard)
  @Get('oauth/pkce')
  getPkce() {
    const pkce = this.oauthManager.generatePkce();
    return { success: true, data: pkce };
  }

  @UseGuards(JwtAuthGuard, TenantGuard)
  @Post('oauth/exchange')
  async exchangeCode(@Body() body: any) {
    const tokens = await this.oauthManager.exchangeCode(body);
    return { success: true, data: tokens };
  }

  // --- UNIVERSAL INBOUND WEBHOOKS ---
  @Post('webhooks/inbound/:provider')
  @HttpCode(HttpStatus.OK)
  async handleInboundWebhook(
    @Param('provider') provider: string,
    @Headers() headers: Record<string, string>,
    @Body() body: any,
    @Query('orgId') orgId?: string,
  ) {
    const rawPayload = typeof body === 'string' ? body : JSON.stringify(body);
    const signature =
      headers['x-shopify-hmac-sha256'] ||
      headers['stripe-signature'] ||
      headers['x-slack-signature'] ||
      headers['x-hubspot-signature-v3'] ||
      headers['x-signature'] ||
      headers['x-hub-signature-256'];

    const eventId = headers['x-webhook-id'] || `evt_${Date.now()}`;
    const eventType = headers['x-shopify-topic'] || headers['x-event-type'] || 'generic.event';

    const receipt = await this.inboundWebhookService.processInboundWebhook({
      organisationId: orgId || 'global-webhook-ingest',
      providerKey: provider,
      eventIdentifier: eventId,
      eventType,
      signatureHeader: signature,
      rawPayload,
    });

    return { received: true, id: receipt.id, verified: receipt.isSignatureVerified };
  }

  // --- AI INTEGRATION ASSISTANT ---
  @UseGuards(JwtAuthGuard, TenantGuard)
  @Post('assistant/session')
  async createAssistantSession(@Req() req: any, @Body() body: { providerKey?: string }) {
    const orgId = req.user.organisationId;
    const userId = req.user.id;
    const session = await this.assistantService.createSession(orgId, userId, body.providerKey);
    return { success: true, data: session };
  }

  @UseGuards(JwtAuthGuard, TenantGuard)
  @Post('assistant/message')
  async sendAssistantMessage(@Req() req: any, @Body() body: { sessionId: string; message: string }) {
    const orgId = req.user.organisationId;
    const session = await this.assistantService.sendSessionMessage(orgId, body.sessionId, body.message);
    return { success: true, data: session };
  }

  // --- INTEGRATION-POWERED AI AGENTS ---
  @UseGuards(JwtAuthGuard, TenantGuard)
  @Post('agent/execute')
  async executeAgentTool(
    @Req() req: any,
    @Body() body: { agentCode: string; accountId: string; actionName: string; payload: Record<string, any> },
  ) {
    const orgId = req.user.organisationId;
    const action = await this.agentToolsService.executeAgentAction({
      organisationId: orgId,
      agentCode: body.agentCode,
      accountId: body.accountId,
      actionName: body.actionName,
      payload: body.payload || {},
    });
    return { success: true, data: action };
  }

  @UseGuards(JwtAuthGuard, TenantGuard)
  @Get('agent/actions')
  async listAgentActions(@Req() req: any, @Query('agentCode') agentCode?: string) {
    const orgId = req.user.organisationId;
    const actions = await this.agentToolsService.listAgentActions(orgId, agentCode);
    return { success: true, data: actions };
  }

  // --- GOVERNANCE & POLICY ---
  @UseGuards(JwtAuthGuard, TenantGuard)
  @Get('governance/policy')
  async getPolicy(@Req() req: any) {
    const orgId = req.user.organisationId;
    const policy = await this.governanceService.getPolicy(orgId);
    return { success: true, data: policy };
  }

  @UseGuards(JwtAuthGuard, TenantGuard)
  @Put('governance/policy')
  async updatePolicy(@Req() req: any, @Body() body: any) {
    const orgId = req.user.organisationId;
    const policy = await this.governanceService.updatePolicy(orgId, body);
    return { success: true, data: policy };
  }

  @UseGuards(JwtAuthGuard, TenantGuard)
  @Post('governance/approvals')
  async submitApproval(@Req() req: any, @Body() body: any) {
    const orgId = req.user.organisationId;
    const userId = req.user.id;
    const request = await this.governanceService.submitApprovalRequest(orgId, userId, body);
    return { success: true, data: request };
  }

  @UseGuards(JwtAuthGuard, TenantGuard)
  @Put('governance/approvals/:id')
  async reviewApproval(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { status: 'approved' | 'rejected'; notes?: string },
  ) {
    const orgId = req.user.organisationId;
    const reviewerId = req.user.id;
    const reviewed = await this.governanceService.reviewApprovalRequest(orgId, id, reviewerId, body.status, body.notes);
    return { success: true, data: reviewed };
  }

  // --- USAGE & BILLING ---
  @UseGuards(JwtAuthGuard, TenantGuard)
  @Get('usage/summary')
  async getUsageSummary(@Req() req: any) {
    const orgId = req.user.organisationId;
    const summary = await this.usageBillingService.getUsageSummary(orgId);
    return { success: true, data: summary };
  }
}
