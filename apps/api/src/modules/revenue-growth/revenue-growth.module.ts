import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { RevenueGrowthController } from './controllers/revenue-growth.controller';
import { RevenueIntelligenceService } from './services/revenue-intelligence.service';
import { CustomerLifecycleService } from './services/customer-lifecycle.service';
import { SalesManagementService } from './services/sales-management.service';
import { AiSalesClosingService } from './services/ai-sales-closing.service';
import { NextBestActionService } from './services/next-best-action.service';
import { CustomerOnboardingService } from './services/customer-onboarding.service';
import { CustomerEngagementService } from './services/customer-engagement.service';
import { ExpansionRevenueService } from './services/expansion-revenue.service';
import { RenewalManagementService } from './services/renewal-management.service';
import { RevenueLeakageService } from './services/revenue-leakage.service';

@Module({
  imports: [PrismaModule],
  controllers: [RevenueGrowthController],
  providers: [
    RevenueIntelligenceService,
    CustomerLifecycleService,
    SalesManagementService,
    AiSalesClosingService,
    NextBestActionService,
    CustomerOnboardingService,
    CustomerEngagementService,
    ExpansionRevenueService,
    RenewalManagementService,
    RevenueLeakageService,
  ],
  exports: [
    RevenueIntelligenceService,
    CustomerLifecycleService,
    SalesManagementService,
    AiSalesClosingService,
    NextBestActionService,
    CustomerOnboardingService,
    CustomerEngagementService,
    ExpansionRevenueService,
    RenewalManagementService,
    RevenueLeakageService,
  ],
})
export class RevenueGrowthModule {}
