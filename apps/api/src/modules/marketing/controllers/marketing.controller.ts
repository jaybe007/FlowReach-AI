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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

// Services
import { MarketingCampaignService } from '../services/marketing-campaign.service';
import { MarketingApprovalService } from '../services/marketing-approval.service';
import { BrandProfileService } from '../services/brand-profile.service';
import { AiMarketingStrategyService } from '../services/ai-marketing-strategy.service';
import { AiContentStudioService } from '../services/ai-content-studio.service';
import { MarketingAudienceService } from '../services/marketing-audience.service';
import { MarketingConsentService } from './../services/marketing-consent.service';
import { MarketingRecipientService } from '../services/marketing-recipient.service';
import { MarketingPersonalisationService } from '../services/marketing-personalisation.service';
import { MarketingJourneyService } from '../services/marketing-journey.service';
import { MarketingExperimentService } from '../services/marketing-experiment.service';
import { MultichannelDispatcherService } from '../services/multichannel-dispatcher.service';
import { MarketingQueueService } from '../services/marketing-queue.service';
import { MarketingEventTrackingService } from '../services/marketing-event-tracking.service';
import { MarketingAttributionService } from '../services/marketing-attribution.service';
import { MarketingBudgetService } from '../services/marketing-budget.service';
import { AiMarketingOptimisationService } from '../services/ai-marketing-optimisation.service';

// DTOs
import {
  CreateMarketingCampaignDto,
  UpdateMarketingCampaignDto,
  FilterMarketingCampaignsDto,
  ScheduleCampaignDto,
  DuplicateCampaignDto,
  SubmitCampaignApprovalDto,
  ReviewCampaignApprovalDto,
  CreateBrandProfileDto,
  UpdateBrandProfileDto,
  GenerateAiStrategyDto,
  GenerateAiContentDto,
  RewriteContentDto,
  ApproveContentDto,
  CreateAudienceSegmentDto,
  UpdateAudienceSegmentDto,
  PreviewAudienceSegmentDto,
  CreateContentTemplateDto,
  UpdateContentTemplateDto,
  CreateMarketingJourneyDto,
  UpdateMarketingJourneyDto,
  ExecuteJourneyDto,
  CreateMarketingExperimentDto,
  ConcludeExperimentDto,
  RecordAttributionEventDto,
  CreateBudgetAllocationDto,
  RecordMarketingCostDto,
  GenerateAiRecommendationDto,
  ApplyAiRecommendationDto,
  ProcessWebhookEventDto,
} from '../dto/marketing.dto';
import { MarketingChannel, MarketingAttributionModel } from '@flowreach/shared';

@ApiTags('Enterprise Marketing Automation Platform')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('marketing')
export class MarketingController {
  constructor(
    private readonly campaignService: MarketingCampaignService,
    private readonly approvalService: MarketingApprovalService,
    private readonly brandProfileService: BrandProfileService,
    private readonly strategyService: AiMarketingStrategyService,
    private readonly contentStudioService: AiContentStudioService,
    private readonly audienceService: MarketingAudienceService,
    private readonly consentService: MarketingConsentService,
    private readonly recipientService: MarketingRecipientService,
    private readonly personalisationService: MarketingPersonalisationService,
    private readonly journeyService: MarketingJourneyService,
    private readonly experimentService: MarketingExperimentService,
    private readonly dispatcherService: MultichannelDispatcherService,
    private readonly queueService: MarketingQueueService,
    private readonly eventTrackingService: MarketingEventTrackingService,
    private readonly attributionService: MarketingAttributionService,
    private readonly budgetService: MarketingBudgetService,
    private readonly optimisationService: AiMarketingOptimisationService,
  ) {}

  // ==========================================
  // Campaign Endpoints
  // ==========================================

  @Post('campaigns')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create marketing campaign' })
  async createCampaign(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateMarketingCampaignDto,
  ) {
    return this.campaignService.createCampaign(tenantId, userId, dto);
  }

  @Get('campaigns')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List marketing campaigns with filters' })
  async listCampaigns(
    @CurrentTenant() tenantId: string,
    @Query() filter: FilterMarketingCampaignsDto,
  ) {
    return this.campaignService.listCampaigns(tenantId, filter);
  }

  @Get('campaigns/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get campaign details by ID' })
  async getCampaign(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.campaignService.getCampaign(tenantId, id);
  }

  @Patch('campaigns/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update marketing campaign' })
  async updateCampaign(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateMarketingCampaignDto,
  ) {
    return this.campaignService.updateCampaign(tenantId, id, dto);
  }

  @Delete('campaigns/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a marketing campaign' })
  async deleteCampaign(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.campaignService.deleteCampaign(tenantId, id);
  }

  @Post('campaigns/:id/duplicate')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Duplicate campaign without stale recipients' })
  async duplicateCampaign(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: DuplicateCampaignDto,
  ) {
    return this.campaignService.duplicateCampaign(tenantId, userId, id, dto);
  }

  @Post('campaigns/:id/schedule')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Schedule campaign for future execution' })
  async scheduleCampaign(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: ScheduleCampaignDto,
  ) {
    return this.campaignService.scheduleCampaign(tenantId, id, dto);
  }

  @Post('campaigns/:id/pause')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Pause a running campaign' })
  async pauseCampaign(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.campaignService.pauseCampaign(tenantId, id);
  }

  @Post('campaigns/:id/resume')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Resume a paused campaign' })
  async resumeCampaign(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.campaignService.resumeCampaign(tenantId, id);
  }

  @Post('campaigns/:id/cancel')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel a marketing campaign' })
  async cancelCampaign(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body('reason') reason?: string,
  ) {
    return this.campaignService.cancelCampaign(tenantId, id, reason);
  }

  @Get('campaigns/:id/analytics')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get campaign funnel analytics and ROMI' })
  async getCampaignAnalytics(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.campaignService.getCampaignAnalytics(tenantId, id);
  }

  // ==========================================
  // Approval Governance
  // ==========================================

  @Post('campaigns/:id/approvals/submit')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit campaign for enterprise governance approval' })
  async submitApproval(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: SubmitCampaignApprovalDto,
  ) {
    return this.approvalService.submitForApproval(tenantId, id, userId, dto);
  }

  @Post('campaigns/:id/approvals/review')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Review and decide on campaign approval' })
  async reviewApproval(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: ReviewCampaignApprovalDto,
  ) {
    return this.approvalService.reviewApproval(tenantId, id, userId, dto);
  }

  @Get('campaigns/:id/approvals')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get campaign approval history audit log' })
  async getApprovalHistory(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.approvalService.getApprovalHistory(tenantId, id);
  }

  // ==========================================
  // Brand Profile & Voice
  // ==========================================

  @Get('brand-profiles/default')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get or create default brand profile for organisation' })
  async getDefaultBrandProfile(@CurrentTenant() tenantId: string) {
    return this.brandProfileService.getOrCreateBrandProfile(tenantId);
  }

  @Post('brand-profiles')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create brand voice profile' })
  async createBrandProfile(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateBrandProfileDto,
  ) {
    return this.brandProfileService.createProfile(tenantId, dto);
  }

  @Get('brand-profiles')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List brand profiles' })
  async listBrandProfiles(@CurrentTenant() tenantId: string) {
    return this.brandProfileService.listProfiles(tenantId);
  }

  @Patch('brand-profiles/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update brand profile' })
  async updateBrandProfile(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateBrandProfileDto,
  ) {
    return this.brandProfileService.updateProfile(tenantId, id, dto);
  }

  // ==========================================
  // AI Strategy & Content Studio
  // ==========================================

  @Post('ai/strategy')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate enterprise AI marketing strategy brief' })
  async generateStrategy(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: GenerateAiStrategyDto,
  ) {
    return this.strategyService.generateStrategy(tenantId, userId, dto);
  }

  @Post('ai/content/generate')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate multichannel marketing copy variations' })
  async generateContent(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: GenerateAiContentDto,
  ) {
    return this.contentStudioService.generateContent(tenantId, userId, dto);
  }

  @Post('ai/content/rewrite')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Rewrite, shorten, expand, or improve tone of copy' })
  async rewriteContent(
    @CurrentTenant() tenantId: string,
    @Body() dto: RewriteContentDto,
  ) {
    return this.contentStudioService.rewriteContent(tenantId, dto);
  }

  @Post('ai/content/:id/review')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Review and approve/reject AI generated content' })
  async reviewContent(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: ApproveContentDto,
  ) {
    return this.contentStudioService.reviewContent(tenantId, id, dto);
  }

  @Get('ai/content')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List generated marketing content' })
  async listGeneratedContent(
    @CurrentTenant() tenantId: string,
    @Query('campaignId') campaignId?: string,
  ) {
    return this.contentStudioService.listGeneratedContents(tenantId, campaignId);
  }

  // ==========================================
  // Audience Segmentation
  // ==========================================

  @Post('audiences')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create audience segment with rules' })
  async createAudience(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateAudienceSegmentDto,
  ) {
    return this.audienceService.createSegment(tenantId, dto);
  }

  @Get('audiences')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List audience segments' })
  async listAudiences(@CurrentTenant() tenantId: string) {
    return this.audienceService.listSegments(tenantId);
  }

  @Patch('audiences/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update audience segment rules' })
  async updateAudience(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateAudienceSegmentDto,
  ) {
    return this.audienceService.updateSegment(tenantId, id, dto);
  }

  @Post('audiences/preview')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Preview audience size and suppression breakdown' })
  async previewAudience(
    @CurrentTenant() tenantId: string,
    @Body() dto: PreviewAudienceSegmentDto,
  ) {
    return this.audienceService.previewSegment(tenantId, dto);
  }

  // ==========================================
  // Recipient Preparation & Dispatch
  // ==========================================

  @Post('campaigns/:id/recipients/prepare')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Prepare and enroll eligible recipients for campaign' })
  async prepareRecipients(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Query('batchSize') batchSize?: number,
  ) {
    return this.recipientService.prepareCampaignRecipients(tenantId, id, batchSize ? Number(batchSize) : 500);
  }

  @Get('campaigns/:id/recipients')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List enrolled campaign recipients with status' })
  async listRecipients(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
  ) {
    return this.recipientService.listRecipients(tenantId, id, page ? Number(page) : 1, limit ? Number(limit) : 50, status);
  }

  @Post('campaigns/:id/dispatch/batch')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Dispatch enrolled batch for running campaign' })
  async dispatchBatch(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Query('limit') limit?: number,
  ) {
    return this.dispatcherService.dispatchCampaignBatch(tenantId, id, limit ? Number(limit) : 100);
  }

  // ==========================================
  // Templates
  // ==========================================

  @Post('templates')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create reusable content template' })
  async createTemplate(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateContentTemplateDto,
  ) {
    return this.personalisationService.createTemplate(tenantId, dto);
  }

  @Get('templates')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List reusable content templates' })
  async listTemplates(
    @CurrentTenant() tenantId: string,
    @Query('channel') channel?: MarketingChannel,
  ) {
    return this.personalisationService.listTemplates(tenantId, channel);
  }

  @Patch('templates/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update content template' })
  async updateTemplate(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateContentTemplateDto,
  ) {
    return this.personalisationService.updateTemplate(tenantId, id, dto);
  }

  // ==========================================
  // Journeys
  // ==========================================

  @Post('journeys')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create marketing customer journey' })
  async createJourney(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateMarketingJourneyDto,
  ) {
    return this.journeyService.createJourney(tenantId, dto);
  }

  @Get('journeys')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List marketing journeys' })
  async listJourneys(@CurrentTenant() tenantId: string) {
    return this.journeyService.listJourneys(tenantId);
  }

  @Patch('journeys/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update marketing journey graph' })
  async updateJourney(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateMarketingJourneyDto,
  ) {
    return this.journeyService.updateJourney(tenantId, id, dto);
  }

  @Post('journeys/:id/activate')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate marketing journey' })
  async activateJourney(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.journeyService.activateJourney(tenantId, id);
  }

  @Post('journeys/:id/pause')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Pause marketing journey' })
  async pauseJourney(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.journeyService.pauseJourney(tenantId, id);
  }

  @Post('journeys/execute')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Trigger journey execution instance for lead' })
  async triggerJourneyExecution(
    @CurrentTenant() tenantId: string,
    @Body() dto: ExecuteJourneyDto,
  ) {
    return this.journeyService.triggerJourneyExecution(tenantId, dto);
  }

  // ==========================================
  // A/B Experiments
  // ==========================================

  @Get('experiments')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List A/B experiments for active organisation' })
  async listExperiments(@CurrentTenant() tenantId: string) {
    return this.experimentService.listExperiments(tenantId);
  }

  @Post('experiments')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create A/B or multivariate experiment' })
  async createExperiment(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateMarketingExperimentDto,
  ) {
    return this.experimentService.createExperiment(tenantId, dto);
  }

  @Get('experiments/:id/results')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Calculate experiment statistical significance and winner' })
  async getExperimentResults(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.experimentService.calculateExperimentResults(id, tenantId);
  }

  @Post('experiments/:id/conclude')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Conclude experiment and optionally apply winner' })
  async concludeExperiment(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: ConcludeExperimentDto,
  ) {
    return this.experimentService.concludeExperiment(tenantId, id, dto);
  }

  // ==========================================
  // Webhook Event Ingestion
  // ==========================================

  @Post('events/webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ingest communication provider delivery and engagement events' })
  async handleWebhookEvent(@Body() dto: ProcessWebhookEventDto) {
    return this.eventTrackingService.processEvent(dto);
  }

  @Get('campaigns/:id/events')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List campaign delivery and engagement audit events' })
  async listCampaignEvents(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Query('take') take?: number,
  ) {
    return this.eventTrackingService.listCampaignEvents(tenantId, id, take ? Number(take) : 50);
  }

  // ==========================================
  // Attribution & Budgets
  // ==========================================

  @Post('attribution/touchpoints')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Record marketing attribution touchpoint' })
  async recordTouchpoint(
    @CurrentTenant() tenantId: string,
    @Body() dto: RecordAttributionEventDto,
  ) {
    return this.attributionService.recordTouchpoint(tenantId, dto);
  }

  @Get('attribution/summary')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get marketing attribution and ROMI summary' })
  async getAttributionSummary(@CurrentTenant() tenantId: string) {
    return this.attributionService.getAttributionSummary(tenantId);
  }

  @Get('attribution/opportunity/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get multi-touch revenue breakdown for sales opportunity' })
  async getOpportunityAttribution(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Query('model') model?: MarketingAttributionModel,
  ) {
    return this.attributionService.calculateOpportunityAttribution(tenantId, id, model);
  }

  @Post('budgets/allocations')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create fiscal marketing budget allocation' })
  async createBudgetAllocation(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateBudgetAllocationDto,
  ) {
    return this.budgetService.createBudgetAllocation(tenantId, dto);
  }

  @Post('budgets/costs')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Record marketing expenditure' })
  async recordCost(
    @CurrentTenant() tenantId: string,
    @Body() dto: RecordMarketingCostDto,
  ) {
    return this.budgetService.recordCost(tenantId, dto);
  }

  @Get('budgets/utilization')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get marketing budget utilization with alert checks' })
  async getBudgetUtilization(
    @CurrentTenant() tenantId: string,
    @Query('fiscalPeriod') fiscalPeriod?: string,
  ) {
    return this.budgetService.getBudgetUtilization(tenantId, fiscalPeriod);
  }

  // ==========================================
  // AI Optimisation Recommendations
  // ==========================================

  @Post('ai/recommendations/generate')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate explainable AI marketing optimization recommendations' })
  async generateRecommendations(
    @CurrentTenant() tenantId: string,
    @Body() dto: GenerateAiRecommendationDto,
  ) {
    return this.optimisationService.generateOptimizationRecommendations(tenantId, dto);
  }

  @Get('ai/recommendations')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List AI marketing optimization recommendations' })
  async listRecommendations(
    @CurrentTenant() tenantId: string,
    @Query('status') status?: string,
  ) {
    return this.optimisationService.listRecommendations(tenantId, status);
  }

  @Post('ai/recommendations/:id/apply')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Apply or dismiss an AI marketing recommendation' })
  async applyRecommendation(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: ApplyAiRecommendationDto,
  ) {
    return this.optimisationService.applyRecommendation(tenantId, id, userId, dto);
  }
}
