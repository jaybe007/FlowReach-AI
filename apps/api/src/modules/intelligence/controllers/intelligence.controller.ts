import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PredictiveAnalyticsService } from '../services/predictive-analytics.service';
import { SalesForecastingService } from '../services/sales-forecasting.service';
import { BusinessDecisionService } from '../services/business-decision.service';
import { AutonomousExecutionService } from '../services/autonomous-execution.service';
import { AnomalyDetectionService } from '../services/anomaly-detection.service';
import { AgentOptimizationService } from '../services/agent-optimization.service';
import { ExecutiveAssistantService } from '../services/executive-assistant.service';
import { ModelGovernanceService } from '../services/model-governance.service';
import {
  ExecuteChatDto,
  UpdateAutonomyPolicyDto,
  CreateRecommendationDecisionDto,
  TriggerForecastRunDto,
  RunAnomalyScanDto,
  RegisterModelDto,
  CreateExperimentDto,
  SubmitFeedbackDto,
} from '../dto/intelligence.dto';
import { RecommendationStatus, AnomalyDomain } from '@flowreach/shared';

@ApiTags('Enterprise AI Intelligence & Decision Support')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('intelligence')
export class IntelligenceController {
  constructor(
    private readonly predictiveService: PredictiveAnalyticsService,
    private readonly forecastService: SalesForecastingService,
    private readonly decisionService: BusinessDecisionService,
    private readonly autonomyService: AutonomousExecutionService,
    private readonly anomalyService: AnomalyDetectionService,
    private readonly optimizationService: AgentOptimizationService,
    private readonly executiveService: ExecutiveAssistantService,
    private readonly modelGovernanceService: ModelGovernanceService,
  ) {}

  // --------------------------------------------------------------------------
  // EXECUTIVE AI OVERVIEW
  // --------------------------------------------------------------------------
  @ApiOperation({ summary: 'Aggregated Enterprise AI Command Center Overview' })
  @Get('overview')
  async getOverview(@Req() req: any) {
    const orgId = req.user.activeOrganisationId || 'default-org';

    const [forecast, recommendations, anomalies, agentSummaries, costBreakdown] = await Promise.all([
      this.forecastService.getLatestForecast(orgId),
      this.decisionService.listRecommendations(orgId, 'pending'),
      this.anomalyService.listAnomalies(orgId, 'detected'),
      this.optimizationService.getAgentPerformanceSummaries(orgId),
      this.modelGovernanceService.getCostBreakdown(orgId),
    ]);

    return {
      forecast,
      pendingRecommendationsCount: recommendations.length,
      activeAnomaliesCount: anomalies.length,
      topRecommendations: recommendations.slice(0, 3),
      activeAnomalies: anomalies.slice(0, 2),
      agentSummaries,
      costBreakdown,
    };
  }

  // --------------------------------------------------------------------------
  // PREDICTIVE ANALYTICS
  // --------------------------------------------------------------------------
  @ApiOperation({ summary: 'Predict lead conversion probability' })
  @Get('predictions/leads/:leadId')
  async predictLead(@Req() req: any, @Param('leadId') leadId: string) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.predictiveService.predictLeadConversion(orgId, leadId);
  }

  @ApiOperation({ summary: 'Predict deal win probability' })
  @Get('predictions/deals/:dealId')
  async predictDeal(@Req() req: any, @Param('dealId') dealId: string) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.predictiveService.predictDealWinProbability(orgId, dealId);
  }

  @ApiOperation({ summary: 'Predict customer churn risk across active accounts' })
  @Get('predictions/churn')
  async predictChurn(@Req() req: any) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.predictiveService.predictChurnRisk(orgId);
  }

  // --------------------------------------------------------------------------
  // SALES & REVENUE FORECASTING
  // --------------------------------------------------------------------------
  @ApiOperation({ summary: 'Get latest multi-scenario sales forecast' })
  @Get('forecasts')
  async getForecast(@Req() req: any) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.forecastService.getLatestForecast(orgId);
  }

  @ApiOperation({ summary: 'Trigger a new multi-scenario sales forecast run' })
  @Post('forecasts/trigger')
  async triggerForecast(@Req() req: any, @Body() dto: TriggerForecastRunDto) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.forecastService.runForecast(orgId, dto.forecastType, dto.horizonMonths || 3);
  }

  // --------------------------------------------------------------------------
  // BUSINESS DECISION SUPPORT & RECOMMENDATIONS
  // --------------------------------------------------------------------------
  @ApiOperation({ summary: 'List strategic recommendations with supporting evidence' })
  @Get('recommendations')
  async listRecommendations(
    @Req() req: any,
    @Query('status') status?: RecommendationStatus,
    @Query('businessArea') businessArea?: string,
  ) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.decisionService.listRecommendations(orgId, status, businessArea);
  }

  @ApiOperation({ summary: 'Approve or reject a recommendation' })
  @Post('recommendations/:id/decide')
  async decideRecommendation(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: CreateRecommendationDecisionDto,
  ) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    const userId = req.user.id;
    return this.decisionService.decide(orgId, id, userId, dto.decision, dto.reason);
  }

  // --------------------------------------------------------------------------
  // CONTROLLED AUTONOMY ENGINE
  // --------------------------------------------------------------------------
  @ApiOperation({ summary: 'Get autonomy policy for an agent' })
  @Get('autonomy/policies/:agentCode')
  async getAutonomyPolicy(@Req() req: any, @Param('agentCode') agentCode: string) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.autonomyService.getPolicy(orgId, agentCode);
  }

  @ApiOperation({ summary: 'Update autonomy policy (Admin only)' })
  @Put('autonomy/policies')
  async updateAutonomyPolicy(@Req() req: any, @Body() dto: UpdateAutonomyPolicyDto) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    const userId = req.user.id;
    return this.autonomyService.updatePolicy(
      orgId,
      dto.agentCode,
      dto.autonomyLevel,
      dto.allowedAutonomousActions,
      dto.spendingLimitPerDayUsd,
      userId,
    );
  }

  @ApiOperation({ summary: 'List autonomous action execution ledger' })
  @Get('autonomy/actions')
  async listAutonomousActions(@Req() req: any, @Query('agentCode') agentCode?: string) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.autonomyService.listActions(orgId, agentCode);
  }

  // --------------------------------------------------------------------------
  // ANOMALY DETECTION
  // --------------------------------------------------------------------------
  @ApiOperation({ summary: 'List detected operational anomalies' })
  @Get('anomalies')
  async listAnomalies(@Req() req: any, @Query('status') status?: string) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.anomalyService.listAnomalies(orgId, status);
  }

  @ApiOperation({ summary: 'Trigger operational anomaly scan' })
  @Post('anomalies/scan')
  async triggerAnomalyScan(@Req() req: any, @Body() dto: RunAnomalyScanDto) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.anomalyService.runScan(orgId, dto.domain);
  }

  @ApiOperation({ summary: 'Resolve an anomaly' })
  @Post('anomalies/:id/resolve')
  async resolveAnomaly(@Req() req: any, @Param('id') id: string) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.anomalyService.resolveAnomaly(orgId, id, 'resolved');
  }

  // --------------------------------------------------------------------------
  // AGENT PERFORMANCE & EXPERIMENTATION
  // --------------------------------------------------------------------------
  @ApiOperation({ summary: 'Get autonomous agent performance metrics' })
  @Get('agents/performance')
  async getAgentPerformance(@Req() req: any) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.optimizationService.getAgentPerformanceSummaries(orgId);
  }

  @ApiOperation({ summary: 'List A/B experiments' })
  @Get('experiments')
  async listExperiments(@Req() req: any) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.optimizationService.listExperiments(orgId);
  }

  @ApiOperation({ summary: 'Create A/B experiment' })
  @Post('experiments')
  async createExperiment(@Req() req: any, @Body() dto: CreateExperimentDto) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.optimizationService.createExperiment(orgId, dto);
  }

  @ApiOperation({ summary: 'Submit feedback into continuous learning loop' })
  @Post('feedback')
  async submitFeedback(@Req() req: any, @Body() dto: SubmitFeedbackDto) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.optimizationService.submitFeedback(orgId, dto);
  }

  // --------------------------------------------------------------------------
  // MODEL REGISTRY & COST MANAGEMENT
  // --------------------------------------------------------------------------
  @ApiOperation({ summary: 'List models in Enterprise Model Registry' })
  @Get('models')
  async listModels() {
    return this.modelGovernanceService.listModels();
  }

  @ApiOperation({ summary: 'Register or update model specification' })
  @Post('models')
  async registerModel(@Body() dto: RegisterModelDto) {
    return this.modelGovernanceService.registerModel(dto);
  }

  @ApiOperation({ summary: 'Get AI cost, token consumption and savings breakdown' })
  @Get('cost-analytics')
  async getCostAnalytics(@Req() req: any) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.modelGovernanceService.getCostBreakdown(orgId);
  }

  // --------------------------------------------------------------------------
  // EXECUTIVE CONVERSATIONAL BI ASSISTANT
  // --------------------------------------------------------------------------
  @ApiOperation({ summary: 'Executive Conversational BI Assistant' })
  @Post('chat')
  async askExecutiveAssistant(@Req() req: any, @Body() dto: ExecuteChatDto) {
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.executiveService.ask(orgId, dto);
  }
}
