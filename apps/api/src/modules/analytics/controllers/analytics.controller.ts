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
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

// Services
import { ExecutiveIntelligenceService } from '../services/executive-intelligence.service';
import { SalesCrmAnalyticsService } from '../services/sales-crm-analytics.service';
import { MarketingCampaignAnalyticsService } from '../services/marketing-campaign-analytics.service';
import { CustomerSuccessAnalyticsService } from '../services/customer-success-analytics.service';
import { FinancialIntelligenceService } from '../services/financial-intelligence.service';
import { AiOperationsAnalyticsService } from '../services/ai-operations-analytics.service';
import { PredictiveForecastingService } from '../services/predictive-forecasting.service';
import { AiBiAnalystService } from '../services/ai-bi-analyst.service';
import { AnalyticsKpiRegistryService } from '../services/analytics-kpi-registry.service';
import { ReportBuilderService } from '../services/report-builder.service';
import { DataQualityMonitorService } from '../services/data-quality-monitor.service';

// DTOs
import {
  DateRangeQueryDto,
  AttributionQueryDto,
  ForecastingQueryDto,
  CreateMetricDefinitionDto,
  UpdateMetricDefinitionDto,
  CreateReportDefinitionDto,
  CreateReportScheduleDto,
  AiBiQueryDto,
} from '../dto/analytics.dto';

@ApiTags('Enterprise Business Intelligence & Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(
    private readonly executiveService: ExecutiveIntelligenceService,
    private readonly salesService: SalesCrmAnalyticsService,
    private readonly marketingService: MarketingCampaignAnalyticsService,
    private readonly csService: CustomerSuccessAnalyticsService,
    private readonly financialService: FinancialIntelligenceService,
    private readonly aiOperationsService: AiOperationsAnalyticsService,
    private readonly forecastingService: PredictiveForecastingService,
    private readonly aiAnalystService: AiBiAnalystService,
    private readonly kpiRegistryService: AnalyticsKpiRegistryService,
    private readonly reportBuilderService: ReportBuilderService,
    private readonly dataQualityService: DataQualityMonitorService,
  ) {}

  // ============================================================================
  // 1. EXECUTIVE INTELLIGENCE DASHBOARD
  // ============================================================================

  @Get('executive')
  @ApiOperation({ summary: 'Get unified Executive 360 overview and grounded insights' })
  async getExecutiveSummary(
    @CurrentTenant() orgId: string,
    @Query() query: DateRangeQueryDto,
  ) {
    return this.executiveService.getExecutiveSummary(orgId, query.startDate, query.endDate);
  }

  // ============================================================================
  // 2. DOMAIN-SPECIFIC ANALYTICS
  // ============================================================================

  @Get('sales')
  @ApiOperation({ summary: 'Get Sales, CRM & pipeline funnel analytics' })
  async getSalesAnalytics(
    @CurrentTenant() orgId: string,
    @Query() query: DateRangeQueryDto,
  ) {
    return this.salesService.getSalesCrmAnalytics(orgId, query.startDate, query.endDate);
  }

  @Get('marketing')
  @ApiOperation({ summary: 'Get Marketing, outreach & multi-touch attribution analytics' })
  async getMarketingAnalytics(
    @CurrentTenant() orgId: string,
    @Query() query: AttributionQueryDto,
  ) {
    return this.marketingService.getMarketingCampaignAnalytics(
      orgId,
      (query.model as any) || 'linear',
      query.startDate,
      query.endDate,
    );
  }

  @Get('customer-success')
  @ApiOperation({ summary: 'Get Customer Success, health radar, and retention analytics' })
  async getCustomerSuccessAnalytics(
    @CurrentTenant() orgId: string,
    @Query() query: DateRangeQueryDto,
  ) {
    return this.csService.getCustomerSuccessAnalytics(orgId, query.startDate, query.endDate);
  }

  @Get('financial')
  @ApiOperation({ summary: 'Get Financial intelligence, ARR/MRR & currency audits' })
  async getFinancialAnalytics(
    @CurrentTenant() orgId: string,
    @Query() query: DateRangeQueryDto,
  ) {
    return this.financialService.getFinancialIntelligence(orgId, query.startDate, query.endDate);
  }

  @Get('ai-operations')
  @ApiOperation({ summary: 'Get AI agent performance, token consumption & cost audit' })
  async getAiOperationsAnalytics(
    @CurrentTenant() orgId: string,
    @Query() query: DateRangeQueryDto,
  ) {
    return this.aiOperationsService.getAiOperationsAnalytics(orgId, query.startDate, query.endDate);
  }

  // ============================================================================
  // 3. STATISTICAL PREDICTIVE FORECASTING
  // ============================================================================

  @Get('forecasting')
  @ApiOperation({ summary: 'Generate linear trend forecasts with confidence intervals' })
  async getForecasting(
    @CurrentTenant() orgId: string,
    @Query() query: ForecastingQueryDto,
  ) {
    return this.forecastingService.forecastMetric(
      orgId,
      query.metricKey || 'TOTAL_REVENUE',
      query.periodsAhead || 3,
    );
  }

  // ============================================================================
  // 4. NATURAL-LANGUAGE AI BI ANALYST (ZERO RAW SQL)
  // ============================================================================

  @Post('ai-analyst/ask')
  @ApiOperation({ summary: 'Ask safe natural-language business intelligence question' })
  async askAiAnalyst(
    @CurrentTenant() orgId: string,
    @CurrentUser('id') userId: string,
    @Body() payload: AiBiQueryDto,
  ) {
    return this.aiAnalystService.askAnalyst(orgId, userId, payload as any);
  }

  // ============================================================================
  // 5. KPI REGISTRY & GOVERNANCE
  // ============================================================================

  @Get('kpis')
  @ApiOperation({ summary: 'List standard and custom KPI definitions' })
  async listMetricDefinitions(
    @CurrentTenant() orgId: string,
    @Query('category') category?: string,
  ) {
    return this.kpiRegistryService.listMetricDefinitions(orgId, category);
  }

  @Post('kpis')
  @ApiOperation({ summary: 'Register new custom metric definition' })
  async createMetricDefinition(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateMetricDefinitionDto,
  ) {
    return this.kpiRegistryService.createMetricDefinition(orgId, dto);
  }

  @Patch('kpis/:key')
  @ApiOperation({ summary: 'Update metric definition thresholds and owners' })
  async updateMetricDefinition(
    @CurrentTenant() orgId: string,
    @Param('key') key: string,
    @Body() dto: UpdateMetricDefinitionDto,
  ) {
    return this.kpiRegistryService.updateMetricDefinition(orgId, key, dto);
  }

  // ============================================================================
  // 6. CUSTOM REPORT BUILDER & SCHEDULES
  // ============================================================================

  @Get('reports')
  @ApiOperation({ summary: 'List saved reports' })
  async listReports(
    @CurrentTenant() orgId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.reportBuilderService.listReports(orgId, userId);
  }

  @Post('reports')
  @ApiOperation({ summary: 'Create saved custom report definition' })
  async createReport(
    @CurrentTenant() orgId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateReportDefinitionDto,
  ) {
    return this.reportBuilderService.createReport(orgId, userId, dto);
  }

  @Get('reports/:id/execute')
  @ApiOperation({ summary: 'Execute custom report aggregation' })
  async executeReport(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.reportBuilderService.executeReport(orgId, id);
  }

  @Get('reports/:id/export')
  @ApiOperation({ summary: 'Export report dataset as CSV or JSON' })
  async exportReport(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @Query('format') format: 'csv' | 'json' = 'csv',
    @Res() res: Response,
  ) {
    const exported = await this.reportBuilderService.exportReport(orgId, id, format);
    res.setHeader('Content-Type', exported.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`);
    return res.send(exported.data);
  }

  @Delete('reports/:id')
  @ApiOperation({ summary: 'Delete custom report definition' })
  async deleteReport(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.reportBuilderService.deleteReport(orgId, id);
  }

  @Get('schedules')
  @ApiOperation({ summary: 'List report delivery schedules' })
  async listSchedules(@CurrentTenant() orgId: string) {
    return this.reportBuilderService.listSchedules(orgId);
  }

  @Post('schedules')
  @ApiOperation({ summary: 'Create automated report delivery schedule' })
  async createSchedule(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateReportScheduleDto,
  ) {
    return this.reportBuilderService.createSchedule(orgId, dto);
  }

  // ============================================================================
  // 7. DATA QUALITY & OBSERVABILITY
  // ============================================================================

  @Get('data-quality')
  @ApiOperation({ summary: 'Run comprehensive data quality and observability audit' })
  async runDataQualityAudit(@CurrentTenant() orgId: string) {
    return this.dataQualityService.runDataQualityAudit(orgId);
  }
}
