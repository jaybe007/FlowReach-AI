import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PrismaService } from '../../../prisma/prisma.service';

// Services
import { CommunicationGatewayService } from '../services/communication-gateway.service';
import { CommunicationCampaignService } from '../services/communication-campaign.service';
import { CommunicationSequenceService } from '../services/communication-sequence.service';
import { CommunicationInboxService } from '../services/communication-inbox.service';
import { CommunicationReplyService } from '../services/communication-reply.service';
import { CommunicationComplianceService } from '../services/communication-compliance.service';
import { CommunicationAnalyticsService } from '../services/communication-analytics.service';
import { SalesOutreachAgentService } from '../services/sales-outreach-agent.service';

// DTOs
import {
  CreateChannelAccountDto,
  UpdateChannelAccountDto,
  CreateCampaignDto,
  UpdateCampaignDto,
  CreateCampaignStepDto,
  EnrollCampaignLeadsDto,
  SendMessageDto,
  CreateInternalNoteDto,
  UpdateConversationStatusDto,
  CreateSuppressionDto,
  RecordConsentDto,
  OutreachAgentGenerateDto,
  ReplyClassifyDto,
  QueryInboxDto,
} from '../dto/communication.dto';

@ApiTags('communication')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('communication')
export class CommunicationController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gatewayService: CommunicationGatewayService,
    private readonly campaignService: CommunicationCampaignService,
    private readonly sequenceService: CommunicationSequenceService,
    private readonly inboxService: CommunicationInboxService,
    private readonly replyService: CommunicationReplyService,
    private readonly complianceService: CommunicationComplianceService,
    private readonly analyticsService: CommunicationAnalyticsService,
    private readonly outreachAgentService: SalesOutreachAgentService,
  ) {}

  // ----------------------------------------------------
  // CHANNEL ACCOUNTS
  // ----------------------------------------------------
  @Get('channels')
  @ApiOperation({ summary: 'List configured communication channels' })
  async getChannels(@CurrentTenant() tenant: { id: string }) {
    return this.prisma.communicationChannelAccount.findMany({
      where: { organisationId: tenant.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('channels')
  @ApiOperation({ summary: 'Configure a new channel account' })
  async createChannel(
    @CurrentTenant() tenant: { id: string },
    @Body() dto: CreateChannelAccountDto,
  ) {
    return this.prisma.communicationChannelAccount.create({
      data: {
        organisationId: tenant.id,
        channel: dto.channel,
        provider: dto.provider,
        accountName: dto.accountName,
        senderIdentifier: dto.senderIdentity || 'FlowReach Default',
        credentialsEncrypted: JSON.stringify(dto.credentials || {}),
        credentialsIv: 'default-iv',
        dailySendingLimit: dto.dailyLimit || 500,
        isActive: true,
        isVerified: true,
      },
    });
  }

  @Patch('channels/:id')
  @ApiOperation({ summary: 'Update a channel account' })
  async updateChannel(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateChannelAccountDto,
  ) {
    return this.prisma.communicationChannelAccount.updateMany({
      where: { id, organisationId: tenant.id },
      data: {
        ...(dto.accountName ? { accountName: dto.accountName } : {}),
        ...(dto.senderIdentity !== undefined ? { senderIdentifier: dto.senderIdentity } : {}),
        ...(dto.credentials ? { credentialsEncrypted: JSON.stringify(dto.credentials) } : {}),
        ...(dto.dailyLimit ? { dailySendingLimit: dto.dailyLimit } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  @Delete('channels/:id')
  @ApiOperation({ summary: 'Delete a channel account' })
  async deleteChannel(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    return this.prisma.communicationChannelAccount.deleteMany({
      where: { id, organisationId: tenant.id },
    });
  }

  // ----------------------------------------------------
  // CAMPAIGNS & SEQUENCES
  // ----------------------------------------------------
  @Get('campaigns')
  @ApiOperation({ summary: 'List outreach campaigns' })
  async getCampaigns(@CurrentTenant() tenant: { id: string }) {
    return this.campaignService.getCampaigns(tenant.id);
  }

  @Post('campaigns')
  @ApiOperation({ summary: 'Create a new outreach campaign' })
  async createCampaign(
    @CurrentTenant() tenant: { id: string },
    @CurrentUser() user: any,
    @Body() dto: CreateCampaignDto,
  ) {
    return this.campaignService.createCampaign(tenant.id, user.id, dto);
  }

  @Get('campaigns/:id')
  @ApiOperation({ summary: 'Get campaign details and progress' })
  async getCampaign(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    return this.campaignService.getCampaignById(tenant.id, id);
  }

  @Patch('campaigns/:id')
  @ApiOperation({ summary: 'Update campaign properties' })
  async updateCampaign(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateCampaignDto,
  ) {
    return this.campaignService.updateCampaign(tenant.id, id, dto);
  }

  @Post('campaigns/:id/steps')
  @ApiOperation({ summary: 'Add a step to a campaign sequence' })
  async addCampaignStep(
    @CurrentTenant() tenant: { id: string },
    @Param('id') campaignId: string,
    @Body() dto: CreateCampaignStepDto,
  ) {
    return this.sequenceService.createStep(tenant.id, campaignId, dto);
  }

  @Patch('campaign-steps/:stepId')
  @ApiOperation({ summary: 'Update a sequence step' })
  async updateCampaignStep(
    @Param('stepId') stepId: string,
    @Body() dto: Partial<CreateCampaignStepDto>,
  ) {
    return this.sequenceService.updateStep(stepId, dto);
  }

  @Delete('campaign-steps/:stepId')
  @ApiOperation({ summary: 'Delete a sequence step' })
  async deleteCampaignStep(@Param('stepId') stepId: string) {
    return this.sequenceService.deleteStep(stepId);
  }

  @Post('campaigns/:id/enroll')
  @ApiOperation({ summary: 'Enroll specific leads into campaign' })
  async enrollLeads(
    @CurrentTenant() tenant: { id: string },
    @Param('id') campaignId: string,
    @Body() dto: EnrollCampaignLeadsDto,
  ) {
    return this.campaignService.enrollLeads(tenant.id, campaignId, dto.leadIds);
  }

  @Post('campaigns/:id/enroll-matching')
  @ApiOperation({ summary: 'Enroll all leads matching campaign target criteria' })
  async enrollMatchingLeads(
    @CurrentTenant() tenant: { id: string },
    @Param('id') campaignId: string,
  ) {
    return this.campaignService.enrollMatchingLeads(tenant.id, campaignId);
  }

  @Post('campaigns/:id/launch')
  @ApiOperation({ summary: 'Launch campaign (Submits for mandatory Human Approval)' })
  async launchCampaign(
    @CurrentTenant() tenant: { id: string },
    @CurrentUser() user: any,
    @Param('id') campaignId: string,
  ) {
    return this.campaignService.launchCampaign(tenant.id, user.id, campaignId);
  }

  @Post('campaigns/:id/activate')
  @ApiOperation({ summary: 'Activate approved campaign' })
  async activateCampaign(
    @CurrentTenant() tenant: { id: string },
    @Param('id') campaignId: string,
  ) {
    return this.campaignService.activateCampaign(tenant.id, campaignId);
  }

  @Post('campaigns/:id/pause')
  @ApiOperation({ summary: 'Pause an active campaign' })
  async pauseCampaign(
    @CurrentTenant() tenant: { id: string },
    @Param('id') campaignId: string,
  ) {
    return this.campaignService.pauseCampaign(tenant.id, campaignId);
  }

  // ----------------------------------------------------
  // UNIFIED INBOX & MESSAGING
  // ----------------------------------------------------
  @Get('inbox')
  @ApiOperation({ summary: 'List unified inbox conversations' })
  async getInbox(
    @CurrentTenant() tenant: { id: string },
    @Query() query: QueryInboxDto,
  ) {
    return this.inboxService.getConversations(tenant.id, query);
  }

  @Get('inbox/:id')
  @ApiOperation({ summary: 'Get conversation details and full thread history' })
  async getConversation(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    return this.inboxService.getConversationDetails(tenant.id, id);
  }

  @Patch('inbox/:id/status')
  @ApiOperation({ summary: 'Update conversation status or assignee' })
  async updateConversationStatus(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateConversationStatusDto,
  ) {
    return this.inboxService.updateConversationStatus(tenant.id, id, dto);
  }

  @Post('inbox/:id/notes')
  @ApiOperation({ summary: 'Add internal collaboration note to conversation' })
  async addInternalNote(
    @CurrentTenant() tenant: { id: string },
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: CreateInternalNoteDto,
  ) {
    return this.inboxService.addInternalNote(tenant.id, id, user.id, dto);
  }

  @Post('send')
  @ApiOperation({ summary: 'Send direct outbound sales message' })
  async sendMessage(
    @CurrentTenant() tenant: { id: string },
    @CurrentUser() user: any,
    @Body() dto: SendMessageDto,
  ) {
    return this.gatewayService.sendMessage(tenant.id, user.id, dto);
  }

  // ----------------------------------------------------
  // AI SALES OUTREACH AGENT & REPLY CLASSIFICATION
  // ----------------------------------------------------
  @Post('ai/generate-outreach')
  @ApiOperation({ summary: 'Generate intelligent multichannel copy via AI Sales Outreach Agent' })
  async generateOutreach(
    @CurrentTenant() tenant: { id: string },
    @Body() dto: OutreachAgentGenerateDto,
  ) {
    return this.outreachAgentService.generateOutreach(tenant.id, dto);
  }

  @Post('ai/classify-reply')
  @ApiOperation({ summary: 'Classify prospect reply into 11 intent classes' })
  async classifyReply(@Body() dto: ReplyClassifyDto) {
    const classification = await this.replyService.classifyReplyIntent(dto.replyText);
    return {
      text: dto.replyText,
      classification,
    };
  }

  // ----------------------------------------------------
  // COMPLIANCE & SUPPRESSION
  // ----------------------------------------------------
  @Get('suppressions')
  @ApiOperation({ summary: 'List suppressed contacts (Do Not Contact)' })
  async getSuppressions(@CurrentTenant() tenant: { id: string }) {
    return this.complianceService.getSuppressions(tenant.id);
  }

  @Post('suppressions')
  @ApiOperation({ summary: 'Add contact to suppression list' })
  async addSuppression(
    @CurrentTenant() tenant: { id: string },
    @Body() dto: CreateSuppressionDto,
  ) {
    return this.complianceService.addSuppression(tenant.id, dto);
  }

  @Delete('suppressions/:id')
  @ApiOperation({ summary: 'Remove contact from suppression list' })
  async removeSuppression(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    return this.complianceService.removeSuppression(tenant.id, id);
  }

  @Post('consent')
  @ApiOperation({ summary: 'Record explicit consent' })
  async recordConsent(
    @CurrentTenant() tenant: { id: string },
    @Body() dto: RecordConsentDto,
  ) {
    return this.complianceService.recordConsent(tenant.id, dto);
  }

  // ----------------------------------------------------
  // ANALYTICS
  // ----------------------------------------------------
  @Get('analytics')
  @ApiOperation({ summary: 'Get multichannel communication analytics' })
  async getAnalytics(@CurrentTenant() tenant: { id: string }) {
    return this.analyticsService.getOverview(tenant.id);
  }
}
