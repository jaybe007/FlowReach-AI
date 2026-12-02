import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { MarketingConsentService } from './marketing-consent.service';
import { ProcessWebhookEventDto } from '../dto/marketing.dto';
import {
  MARKETING_RECIPIENT_STATUS,
  MarketingChannel,
} from '@flowreach/shared';

@Injectable()
export class MarketingEventTrackingService {
  private readonly logger = new Logger(MarketingEventTrackingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly consentService: MarketingConsentService,
  ) {}

  /**
   * Ingest and process a communication delivery or engagement event
   */
  async processEvent(dto: ProcessWebhookEventDto) {
    const recipient = await this.prisma.marketingCampaignRecipient.findFirst({
      where: { providerMessageId: dto.providerMessageId },
      include: { campaign: true },
    });

    if (!recipient) {
      this.logger.warn(`No recipient found matching provider message ID: ${dto.providerMessageId}`);
      return { status: 'unmatched', providerMessageId: dto.providerMessageId };
    }

    const campaignId = recipient.campaignId;
    const organisationId = recipient.organisationId;
    const now = dto.timestamp ? new Date(dto.timestamp) : new Date();

    return this.prisma.$transaction(async (tx) => {
      let recipientStatus = recipient.status;
      const campaignUpdate: any = {};
      const recipientUpdate: any = {};

      switch (dto.eventType) {
        case 'delivered':
          if (recipient.status === MARKETING_RECIPIENT_STATUS.DISPATCHED) {
            recipientStatus = MARKETING_RECIPIENT_STATUS.DELIVERED;
            recipientUpdate.status = recipientStatus;
            recipientUpdate.deliveredAt = now;
            campaignUpdate.deliveredCount = { increment: 1 };
          }
          break;

        case 'opened':
          if (!recipient.openedAt) {
            recipientStatus = MARKETING_RECIPIENT_STATUS.OPENED;
            recipientUpdate.status = recipientStatus;
            recipientUpdate.openedAt = now;
            campaignUpdate.openedCount = { increment: 1 };
          }
          break;

        case 'clicked':
          if (!recipient.clickedAt) {
            recipientStatus = MARKETING_RECIPIENT_STATUS.CLICKED;
            recipientUpdate.status = recipientStatus;
            recipientUpdate.clickedAt = now;
            campaignUpdate.clickedCount = { increment: 1 };
          }
          break;

        case 'bounced':
        case 'failed':
          recipientStatus = MARKETING_RECIPIENT_STATUS.FAILED;
          recipientUpdate.status = recipientStatus;
          recipientUpdate.errorMessage = dto.rawPayload?.reason || 'Delivery failed / bounced by provider';
          break;

        case 'unsubscribed':
          recipientStatus = MARKETING_RECIPIENT_STATUS.UNSUBSCRIBED;
          recipientUpdate.status = recipientStatus;

          await this.consentService.processUnsubscribe(
            organisationId,
            recipient.channel as MarketingChannel,
            recipient.recipientIdentifier,
            'Unsubscribed via webhook event',
          );
          break;
      }

      if (Object.keys(recipientUpdate).length > 0) {
        await tx.marketingCampaignRecipient.update({
          where: { id: recipient.id },
          data: recipientUpdate,
        });
      }

      if (Object.keys(campaignUpdate).length > 0) {
        await tx.marketingCampaign.update({
          where: { id: campaignId },
          data: campaignUpdate,
        });
      }

      await tx.marketingCampaignEvent.create({
        data: {
          campaignId,
          actorType: 'worker',
          eventType: `EVENT_${dto.eventType.toUpperCase()}`,
          eventDetails: {
            provider: dto.provider,
            providerMessageId: dto.providerMessageId,
            eventType: dto.eventType,
            metadata: dto.rawPayload || {},
          },
        },
      });

      this.logger.log(`Recorded event ${dto.eventType} for recipient ${recipient.id} in campaign ${campaignId}`);

      return {
        recipientId: recipient.id,
        campaignId,
        eventType: dto.eventType,
        status: recipientStatus,
      };
    });
  }

  /**
   * List recent campaign delivery events with tenant isolation enforcement
   */
  async listCampaignEvents(organisationId: string, campaignId: string, take: number = 50) {
    const campaign = await this.prisma.marketingCampaign.findFirst({
      where: { id: campaignId, organisationId },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found in this organisation`);
    }

    return this.prisma.marketingCampaignEvent.findMany({
      where: { campaignId },
      orderBy: { timestamp: 'desc' },
      take,
    });
  }
}
