import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RevenueIntelligenceService } from '../services/revenue-intelligence.service';
import { CustomerLifecycleService } from '../services/customer-lifecycle.service';
import { SalesManagementService } from '../services/sales-management.service';
import { AiSalesClosingService } from '../services/ai-sales-closing.service';
import { NextBestActionService } from '../services/next-best-action.service';
import { CustomerOnboardingService } from '../services/customer-onboarding.service';
import { CustomerEngagementService } from '../services/customer-engagement.service';
import { ExpansionRevenueService } from '../services/expansion-revenue.service';
import { RenewalManagementService } from '../services/renewal-management.service';
import { RevenueLeakageService } from '../services/revenue-leakage.service';
import {
  RecordLifecycleEventDto,
  LogSalesActivityDto,
  CreateSalesTerritoryDto,
  SetSalesTargetDto,
  AnalyzeSalesClosingDto,
  CompleteNextBestActionDto,
  RemediateLeakageAlertDto,
} from '../dto/revenue-growth.dto';

@ApiTags('Enterprise Revenue Intelligence & Customer Growth')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('revenue')
export class RevenueGrowthController {
  constructor(
    private readonly revenueIntel: RevenueIntelligenceService,
    private readonly lifecycleService: CustomerLifecycleService,
    private readonly salesService: SalesManagementService,
    private readonly closingService: AiSalesClosingService,
    private readonly nbaService: NextBestActionService,
    private readonly onboardingService: CustomerOnboardingService,
    private readonly engagementService: CustomerEngagementService,
    private readonly expansionService: ExpansionRevenueService,
    private readonly renewalService: RenewalManagementService,
    private readonly leakageService: RevenueLeakageService,
  ) {}

  // --- REVENUE METRICS ---
  @Get('metrics')
  @ApiOperation({ summary: 'Consolidate MRR, ARR, NRR, GRR, CAC, and LTV from actual financial records' })
  async getMetrics(@Req() req: any) {
    return this.revenueIntel.getRevenueMetrics(req.user.organisationId);
  }

  // --- CUSTOMER LIFECYCLE ---
  @Post('lifecycle/transition')
  @ApiOperation({ summary: 'Record an auditable transition across the 13-stage customer lifecycle' })
  async recordTransition(@Req() req: any, @Body() dto: RecordLifecycleEventDto) {
    return this.lifecycleService.recordTransition(req.user.organisationId, {
      ...dto,
      actorUserId: req.user.id,
    });
  }

  @Get('lifecycle/history')
  @ApiOperation({ summary: 'Retrieve lifecycle transition history for a customer or lead' })
  async getLifecycleHistory(
    @Req() req: any,
    @Query('customerId') customerId?: string,
    @Query('leadId') leadId?: string,
  ) {
    return this.lifecycleService.getLifecycleHistory(req.user.organisationId, customerId, leadId);
  }

  @Get('lifecycle/distribution')
  @ApiOperation({ summary: 'Get current customer count distribution across 13 lifecycle stages' })
  async getLifecycleDistribution(@Req() req: any) {
    return this.lifecycleService.getLifecycleDistribution(req.user.organisationId);
  }

  // --- SALES ACTIVITIES & TERRITORIES ---
  @Post('sales/activities')
  @ApiOperation({ summary: 'Log a structured sales activity (call, meeting, demo, negotiation)' })
  async logActivity(@Req() req: any, @Body() dto: LogSalesActivityDto) {
    return this.salesService.logActivity(req.user.organisationId, req.user.id, dto);
  }

  @Get('sales/activities')
  @ApiOperation({ summary: 'List sales activities for organisation or specific deal' })
  async listActivities(
    @Req() req: any,
    @Query('opportunityId') oppId?: string,
    @Query('userId') userId?: string,
  ) {
    return this.salesService.listActivities(req.user.organisationId, oppId, userId);
  }

  @Get('sales/territories')
  @ApiOperation({ summary: 'List sales territories and assigned targets' })
  async listTerritories(@Req() req: any) {
    return this.salesService.listTerritories(req.user.organisationId);
  }

  @Get('sales/targets')
  @ApiOperation({ summary: 'List sales targets, quotas and attainment percentages' })
  async listTargets(@Req() req: any) {
    return this.salesService.listSalesTargets(req.user.organisationId);
  }

  @Post('sales/targets')
  @ApiOperation({ summary: 'Set a sales target or quota allocation' })
  async setTarget(@Req() req: any, @Body() dto: SetSalesTargetDto) {
    return this.salesService.setSalesTarget(req.user.organisationId, dto);
  }

  // --- AI SALES CLOSING AGENT ---
  @Post('sales/closing/analyze')
  @ApiOperation({ summary: 'Trigger AI Sales Closing Agent analysis for buying signals & objections' })
  async analyzeSalesClosing(@Req() req: any, @Body() dto: AnalyzeSalesClosingDto) {
    return this.closingService.analyzeOpportunity(
      req.user.organisationId,
      dto.opportunityId,
      dto.supplementaryContext,
    );
  }

  @Get('sales/closing/:opportunityId')
  @ApiOperation({ summary: 'Get latest closing analysis and negotiation strategy for an opportunity' })
  async getClosingAnalysis(@Req() req: any, @Param('opportunityId') oppId: string) {
    return this.closingService.getLatestAnalysis(req.user.organisationId, oppId);
  }

  // --- NEXT BEST ACTION ENGINE ---
  @Get('next-best-actions')
  @ApiOperation({ summary: 'Retrieve prioritized Next Best Actions with evidence citations' })
  async getNextBestActions(
    @Req() req: any,
    @Query('entityType') entityType?: 'lead' | 'opportunity' | 'customer',
  ) {
    return this.nbaService.getNextBestActions(req.user.organisationId, entityType);
  }

  @Post('next-best-actions/:id/complete')
  @ApiOperation({ summary: 'Mark Next Best Action as completed with outcome notes' })
  async completeNextBestAction(
    @Req() req: any,
    @Param('id') actionId: string,
    @Body() dto: CompleteNextBestActionDto,
  ) {
    return this.nbaService.completeAction(req.user.organisationId, actionId, dto.executionNotes);
  }

  @Post('next-best-actions/:id/dismiss')
  @ApiOperation({ summary: 'Dismiss a Next Best Action' })
  async dismissNextBestAction(@Req() req: any, @Param('id') actionId: string) {
    return this.nbaService.dismissAction(req.user.organisationId, actionId);
  }

  // --- CUSTOMER ONBOARDING ---
  @Get('onboarding/projects')
  @ApiOperation({ summary: 'List onboarding projects, progress percentages, and delay flags' })
  async listOnboardingProjects(@Req() req: any) {
    return this.onboardingService.listOnboardingProjects(req.user.organisationId);
  }

  @Post('onboarding/tasks/:id/complete')
  @ApiOperation({ summary: 'Complete an onboarding checklist milestone task' })
  async completeOnboardingTask(@Req() req: any, @Param('id') taskId: string) {
    return this.onboardingService.completeTask(req.user.organisationId, taskId);
  }

  // --- CUSTOMER ENGAGEMENT ---
  @Get('engagement/timeline')
  @ApiOperation({ summary: 'Retrieve omnichannel customer interaction timeline and scores' })
  async getEngagementTimeline(@Req() req: any, @Query('customerId') customerId?: string) {
    return this.engagementService.getEngagementTimeline(req.user.organisationId, customerId);
  }

  // --- EXPANSION REVENUE ---
  @Get('expansion/proposals')
  @ApiOperation({ summary: 'List AI-detected upselling and cross-selling proposals with evidence' })
  async listExpansionProposals(@Req() req: any) {
    return this.expansionService.listExpansionOpportunities(req.user.organisationId);
  }

  // --- RENEWALS ---
  @Get('renewals')
  @ApiOperation({ summary: 'List subscription renewal pipeline and early intervention alerts' })
  async listRenewals(@Req() req: any) {
    return this.renewalService.listRenewals(req.user.organisationId);
  }

  // --- REVENUE LEAKAGE ---
  @Get('leakage/alerts')
  @ApiOperation({ summary: 'Scan and list evidence-based revenue leakage alerts' })
  async listLeakageAlerts(@Req() req: any) {
    return this.leakageService.scanRevenueLeakage(req.user.organisationId);
  }

  @Post('leakage/alerts/:id/remediate')
  @ApiOperation({ summary: 'Remediate or dismiss a revenue leakage alert' })
  async remediateLeakageAlert(
    @Req() req: any,
    @Param('id') alertId: string,
    @Body() dto: RemediateLeakageAlertDto,
  ) {
    return this.leakageService.remediateAlert(
      req.user.organisationId,
      alertId,
      req.user.id,
      dto.status,
    );
  }
}
