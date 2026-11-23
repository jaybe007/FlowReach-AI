import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';
import { CrmModule } from '../crm/crm.module';
import { ApprovalsModule } from '../approvals/approvals.module';
import { TelegramModule } from '../telegram/telegram.module';
import { EmailModule } from '../email/email.module';

// Controllers
import { CommunicationController } from './controllers/communication.controller';
import { CommunicationWebhookController } from './controllers/communication-webhook.controller';

// Adapters
import { EmailChannelAdapter } from './adapters/email.adapter';
import { WhatsAppChannelAdapter } from './adapters/whatsapp.adapter';
import { TelegramChannelAdapter } from './adapters/telegram.adapter';

// Services
import { CommunicationGatewayService } from './services/communication-gateway.service';
import { CommunicationCampaignService } from './services/communication-campaign.service';
import { CommunicationSequenceService } from './services/communication-sequence.service';
import { CommunicationInboxService } from './services/communication-inbox.service';
import { CommunicationReplyService } from './services/communication-reply.service';
import { CommunicationComplianceService } from './services/communication-compliance.service';
import { CommunicationAnalyticsService } from './services/communication-analytics.service';
import { SalesOutreachAgentService } from './services/sales-outreach-agent.service';

@Module({
  imports: [
    PrismaModule,
    ConfigModule,
    forwardRef(() => CrmModule),
    forwardRef(() => ApprovalsModule),
    forwardRef(() => TelegramModule),
    forwardRef(() => EmailModule),
  ],
  controllers: [CommunicationController, CommunicationWebhookController],
  providers: [
    EmailChannelAdapter,
    WhatsAppChannelAdapter,
    TelegramChannelAdapter,
    CommunicationGatewayService,
    CommunicationCampaignService,
    CommunicationSequenceService,
    CommunicationInboxService,
    CommunicationReplyService,
    CommunicationComplianceService,
    CommunicationAnalyticsService,
    SalesOutreachAgentService,
  ],
  exports: [
    EmailChannelAdapter,
    WhatsAppChannelAdapter,
    TelegramChannelAdapter,
    CommunicationGatewayService,
    CommunicationCampaignService,
    CommunicationSequenceService,
    CommunicationInboxService,
    CommunicationReplyService,
    CommunicationComplianceService,
    CommunicationAnalyticsService,
    SalesOutreachAgentService,
  ],
})
export class CommunicationModule {}
