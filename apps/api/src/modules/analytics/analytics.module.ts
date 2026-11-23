import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';

// Controllers
import { AnalyticsController } from './controllers/analytics.controller';

// Services
import { AnalyticsKpiRegistryService } from './services/analytics-kpi-registry.service';
import { ExecutiveIntelligenceService } from './services/executive-intelligence.service';
import { SalesCrmAnalyticsService } from './services/sales-crm-analytics.service';
import { MarketingCampaignAnalyticsService } from './services/marketing-campaign-analytics.service';
import { CustomerSuccessAnalyticsService } from './services/customer-success-analytics.service';
import { FinancialIntelligenceService } from './services/financial-intelligence.service';
import { AiOperationsAnalyticsService } from './services/ai-operations-analytics.service';
import { PredictiveForecastingService } from './services/predictive-forecasting.service';
import { AiBiAnalystService } from './services/ai-bi-analyst.service';
import { ReportBuilderService } from './services/report-builder.service';
import { DataQualityMonitorService } from './services/data-quality-monitor.service';

@Module({
  imports: [PrismaModule, ConfigModule],
  controllers: [AnalyticsController],
  providers: [
    AnalyticsKpiRegistryService,
    ExecutiveIntelligenceService,
    SalesCrmAnalyticsService,
    MarketingCampaignAnalyticsService,
    CustomerSuccessAnalyticsService,
    FinancialIntelligenceService,
    AiOperationsAnalyticsService,
    PredictiveForecastingService,
    AiBiAnalystService,
    ReportBuilderService,
    DataQualityMonitorService,
  ],
  exports: [
    AnalyticsKpiRegistryService,
    ExecutiveIntelligenceService,
    SalesCrmAnalyticsService,
    MarketingCampaignAnalyticsService,
    CustomerSuccessAnalyticsService,
    FinancialIntelligenceService,
    AiOperationsAnalyticsService,
    PredictiveForecastingService,
    AiBiAnalystService,
    ReportBuilderService,
    DataQualityMonitorService,
  ],
})
export class AnalyticsModule {}
