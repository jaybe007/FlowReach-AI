import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';

// Controller
import { MarketingController } from './controllers/marketing.controller';

// Services
import { MarketingCampaignService } from './services/marketing-campaign.service';
import { MarketingApprovalService } from './services/marketing-approval.service';
import { BrandProfileService } from './services/brand-profile.service';
import { AiMarketingStrategyService } from './services/ai-marketing-strategy.service';
import { AiContentStudioService } from './services/ai-content-studio.service';
import { MarketingAudienceService } from './services/marketing-audience.service';
import { MarketingConsentService } from './services/marketing-consent.service';
import { MarketingRecipientService } from './services/marketing-recipient.service';
import { MarketingPersonalisationService } from './services/marketing-personalisation.service';
import { MarketingJourneyService } from './services/marketing-journey.service';
import { MarketingExperimentService } from './services/marketing-experiment.service';
import { MultichannelDispatcherService } from './services/multichannel-dispatcher.service';
import { MarketingQueueService } from './services/marketing-queue.service';
import { MarketingEventTrackingService } from './services/marketing-event-tracking.service';
import { MarketingAttributionService } from './services/marketing-attribution.service';
import { MarketingBudgetService } from './services/marketing-budget.service';
import { AiMarketingOptimisationService } from './services/ai-marketing-optimisation.service';

@Module({
  imports: [PrismaModule, ConfigModule],
  controllers: [MarketingController],
  providers: [
    MarketingCampaignService,
    MarketingApprovalService,
    BrandProfileService,
    AiMarketingStrategyService,
    AiContentStudioService,
    MarketingAudienceService,
    MarketingConsentService,
    MarketingRecipientService,
    MarketingPersonalisationService,
    MarketingJourneyService,
    MarketingExperimentService,
    MultichannelDispatcherService,
    MarketingQueueService,
    MarketingEventTrackingService,
    MarketingAttributionService,
    MarketingBudgetService,
    AiMarketingOptimisationService,
  ],
  exports: [
    MarketingCampaignService,
    MarketingApprovalService,
    BrandProfileService,
    AiMarketingStrategyService,
    AiContentStudioService,
    MarketingAudienceService,
    MarketingConsentService,
    MarketingRecipientService,
    MarketingPersonalisationService,
    MarketingJourneyService,
    MarketingExperimentService,
    MultichannelDispatcherService,
    MarketingQueueService,
    MarketingEventTrackingService,
    MarketingAttributionService,
    MarketingBudgetService,
    AiMarketingOptimisationService,
  ],
})
export class MarketingModule {}
