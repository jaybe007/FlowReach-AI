import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { IntelligenceController } from './controllers/intelligence.controller';
import { PredictiveAnalyticsService } from './services/predictive-analytics.service';
import { SalesForecastingService } from './services/sales-forecasting.service';
import { BusinessDecisionService } from './services/business-decision.service';
import { AutonomousExecutionService } from './services/autonomous-execution.service';
import { AnomalyDetectionService } from './services/anomaly-detection.service';
import { AgentOptimizationService } from './services/agent-optimization.service';
import { ExecutiveAssistantService } from './services/executive-assistant.service';
import { ModelGovernanceService } from './services/model-governance.service';

@Module({
  imports: [PrismaModule],
  controllers: [IntelligenceController],
  providers: [
    PredictiveAnalyticsService,
    SalesForecastingService,
    BusinessDecisionService,
    AutonomousExecutionService,
    AnomalyDetectionService,
    AgentOptimizationService,
    ExecutiveAssistantService,
    ModelGovernanceService,
  ],
  exports: [
    PredictiveAnalyticsService,
    SalesForecastingService,
    BusinessDecisionService,
    AutonomousExecutionService,
    AnomalyDetectionService,
    AgentOptimizationService,
    ExecutiveAssistantService,
    ModelGovernanceService,
  ],
})
export class IntelligenceModule {}
