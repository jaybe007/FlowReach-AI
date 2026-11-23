import { Module, forwardRef } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ApprovalsModule } from '../approvals/approvals.module';

// Controllers
import { SalesController } from './controllers/sales.controller';

// Services
import { SalesOpportunityService } from './services/sales-opportunity.service';
import { SalesProductServiceCatalog } from './services/sales-product.service';
import { SalesProposalService } from './services/sales-proposal.service';
import { SalesQuotationService } from './services/sales-quotation.service';
import { SalesGovernanceService } from './services/sales-governance.service';
import { SalesNegotiationService } from './services/sales-negotiation.service';
import { SalesContractService } from './services/sales-contract.service';
import { SalesClosingService } from './services/sales-closing.service';
import { SalesOnboardingService } from './services/sales-onboarding.service';
import { SalesForecastingService } from './services/sales-forecasting.service';
import { SalesAnalyticsService } from './services/sales-analytics.service';
import { DealStrategyAgentService } from './services/deal-strategy-agent.service';
import { SalesAssistantService } from './services/sales-assistant.service';

@Module({
  imports: [PrismaModule, forwardRef(() => ApprovalsModule)],
  controllers: [SalesController],
  providers: [
    SalesOpportunityService,
    SalesProductServiceCatalog,
    SalesProposalService,
    SalesQuotationService,
    SalesGovernanceService,
    SalesNegotiationService,
    SalesContractService,
    SalesClosingService,
    SalesOnboardingService,
    SalesForecastingService,
    SalesAnalyticsService,
    DealStrategyAgentService,
    SalesAssistantService,
  ],
  exports: [
    SalesOpportunityService,
    SalesProductServiceCatalog,
    SalesProposalService,
    SalesQuotationService,
    SalesGovernanceService,
    SalesNegotiationService,
    SalesContractService,
    SalesClosingService,
    SalesOnboardingService,
    SalesForecastingService,
    SalesAnalyticsService,
    DealStrategyAgentService,
    SalesAssistantService,
  ],
})
export class SalesModule {}
