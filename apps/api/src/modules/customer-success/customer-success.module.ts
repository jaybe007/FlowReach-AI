import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';
import { ApprovalsModule } from '../approvals/approvals.module';

// Controllers
import { CustomerSuccessController } from './controllers/customer-success.controller';
import { CustomerPortalController } from './controllers/customer-portal.controller';

// Services
import { Customer360Service } from './services/customer-360.service';
import { CustomerOnboardingService } from './services/customer-onboarding.service';
import { CustomerHealthService } from './services/customer-health.service';
import { CustomerSupportService } from './services/customer-support.service';
import { CustomerKnowledgeService } from './services/customer-knowledge.service';
import { CustomerFeedbackService } from './services/customer-feedback.service';
import { CustomerRetentionService } from './services/customer-retention.service';
import { CustomerRenewalService } from './services/customer-renewal.service';
import { CustomerExpansionService } from './services/customer-expansion.service';
import { CustomerPortalService } from './services/customer-portal.service';
import { CustomerSuccessAnalyticsService } from './services/customer-success-analytics.service';
import { AiCustomerSuccessAgentService } from './services/ai-customer-success-agent.service';
import { AiCustomerSupportAgentService } from './services/ai-customer-support-agent.service';

@Module({
  imports: [PrismaModule, ConfigModule, forwardRef(() => ApprovalsModule)],
  controllers: [CustomerSuccessController, CustomerPortalController],
  providers: [
    Customer360Service,
    CustomerOnboardingService,
    CustomerHealthService,
    CustomerSupportService,
    CustomerKnowledgeService,
    CustomerFeedbackService,
    CustomerRetentionService,
    CustomerRenewalService,
    CustomerExpansionService,
    CustomerPortalService,
    CustomerSuccessAnalyticsService,
    AiCustomerSuccessAgentService,
    AiCustomerSupportAgentService,
  ],
  exports: [
    Customer360Service,
    CustomerOnboardingService,
    CustomerHealthService,
    CustomerSupportService,
    CustomerKnowledgeService,
    CustomerFeedbackService,
    CustomerRetentionService,
    CustomerRenewalService,
    CustomerExpansionService,
    CustomerPortalService,
    CustomerSuccessAnalyticsService,
    AiCustomerSuccessAgentService,
    AiCustomerSupportAgentService,
  ],
})
export class CustomerSuccessModule {}
