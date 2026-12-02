import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { MarketingConsentService } from './marketing-consent.service';
import { MarketingPersonalisationService } from './marketing-personalisation.service';
import {
  MARKETING_RECIPIENT_STATUS,
  MARKETING_CAMPAIGN_STATUS,
  MarketingChannel,
} from '@flowreach/shared';
import * as crypto from 'crypto';

export interface DispatchResult {
  recipientId: string;
  channel: MarketingChannel;
  status: 'dispatched' | 'delivered' | 'failed' | 'suppressed';
  providerMessageId?: string;
  errorMessage?: string;
  attemptedAt: Date;
}

@Injectable()
export class MultichannelDispatcherService {
  private readonly logger = new Logger(MultichannelDispatcherService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly consentService: MarketingConsentService,
    private readonly personalisationService: MarketingPersonalisationService,
  ) {}

  /**
   * Orchestrate single recipient dispatch with pre-flight consent re-validation
   */
  async dispatchRecipient(
    organisationId: string,
    recipientId: string,
    templateOverride?: string,
  ): Promise<DispatchResult> {
    const recipient = await this.prisma.marketingCampaignRecipient.findFirst({
      where: { id: recipientId, organisationId },
      include: {
        campaign: { include: { campaignChannels: true } },
      },
    });

    if (!recipient) {
      throw new NotFoundException(`Recipient ${recipientId} not found`);
    }

    if (
      recipient.campaign.status !== MARKETING_CAMPAIGN_STATUS.RUNNING &&
      recipient.campaign.status !== MARKETING_CAMPAIGN_STATUS.APPROVED
    ) {
      throw new BadRequestException(
        `Cannot dispatch: Campaign is in "${recipient.campaign.status}" status (must be running or approved)`,
      );
    }

    const eligibility = await this.consentService.verifyEligibility(
      organisationId,
      recipient.channel as MarketingChannel,
      recipient.recipientIdentifier,
      recipient.leadId,
    );

    if (!eligibility.eligible) {
      await this.prisma.marketingCampaignRecipient.update({
        where: { id: recipientId },
        data: {
          status: MARKETING_RECIPIENT_STATUS.SUPPRESSED,
          errorMessage: eligibility.details || 'Excluded by pre-flight suppression check',
        },
      });

      return {
        recipientId,
        channel: recipient.channel as MarketingChannel,
        status: 'suppressed',
        errorMessage: eligibility.details,
        attemptedAt: new Date(),
      };
    }

    const channelConfig = recipient.campaign.campaignChannels.find(
      (c: any) => c.channel === recipient.channel,
    );

    let rawBody = templateOverride || 'Hello {{first_name}}, discover what is new with our enterprise platform!';
    if (channelConfig?.templateId) {
      const template = await this.prisma.marketingContentTemplate.findFirst({
        where: { id: channelConfig.templateId, organisationId },
      });
      if (template) {
        rawBody = template.bodyTemplate;
      }
    }

    const context = (recipient.personalisationData as Record<string, any>) || {};
    const renderedBody = this.personalisationService.renderTemplate(rawBody, context);

    const lengthCheck = this.personalisationService.validateLengthLimit(
      recipient.channel as MarketingChannel,
      renderedBody,
    );
    if (!lengthCheck.valid) {
      const err = `Message exceeds length limit for ${recipient.channel} (${lengthCheck.current} > ${lengthCheck.max})`;
      await this.prisma.marketingCampaignRecipient.update({
        where: { id: recipientId },
        data: {
          status: MARKETING_RECIPIENT_STATUS.FAILED,
          errorMessage: err,
          deliveryAttempts: { increment: 1 },
          lastAttemptAt: new Date(),
        },
      });

      return {
        recipientId,
        channel: recipient.channel as MarketingChannel,
        status: 'failed',
        errorMessage: err,
        attemptedAt: new Date(),
      };
    }

    try {
      const providerResponse = await this.executeProviderSend(
        recipient.channel as MarketingChannel,
        recipient.recipientIdentifier,
        renderedBody,
        channelConfig,
      );

      await this.prisma.marketingCampaignRecipient.update({
        where: { id: recipientId },
        data: {
          status: MARKETING_RECIPIENT_STATUS.DISPATCHED,
          providerMessageId: providerResponse.providerMessageId,
          deliveryAttempts: { increment: 1 },
          lastAttemptAt: new Date(),
        },
      });

      await this.prisma.marketingCampaign.update({
        where: { id: recipient.campaignId },
        data: { sentCount: { increment: 1 } },
      });

      if (channelConfig) {
        await this.prisma.marketingCampaignChannel.update({
          where: { id: channelConfig.id },
          data: { sentCount: { increment: 1 } },
        });
      }

      this.logger.log(
        `Dispatched ${recipient.channel} to ${recipient.recipientIdentifier} (MsgID: ${providerResponse.providerMessageId})`,
      );

      return {
        recipientId,
        channel: recipient.channel as MarketingChannel,
        status: 'dispatched',
        providerMessageId: providerResponse.providerMessageId,
        attemptedAt: new Date(),
      };
    } catch (err: any) {
      this.logger.error(`Failed to dispatch ${recipient.channel} to ${recipient.recipientIdentifier}: ${err.message}`);

      await this.prisma.marketingCampaignRecipient.update({
        where: { id: recipientId },
        data: {
          status: MARKETING_RECIPIENT_STATUS.FAILED,
          errorMessage: err.message,
          deliveryAttempts: { increment: 1 },
          lastAttemptAt: new Date(),
        },
      });

      return {
        recipientId,
        channel: recipient.channel as MarketingChannel,
        status: 'failed',
        errorMessage: err.message,
        attemptedAt: new Date(),
      };
    }
  }

  /**
   * Dispatch batch of enrolled recipients for a campaign
   */
  async dispatchCampaignBatch(
    organisationId: string,
    campaignId: string,
    batchLimit: number = 100,
  ) {
    const recipients = await this.prisma.marketingCampaignRecipient.findMany({
      where: {
        campaignId,
        organisationId,
        status: MARKETING_RECIPIENT_STATUS.ENROLLED,
      },
      take: batchLimit,
    });

    const results: DispatchResult[] = [];
    for (const rec of recipients) {
      const res = await this.dispatchRecipient(organisationId, rec.id);
      results.push(res);
    }

    return {
      campaignId,
      dispatchedCount: results.filter((r) => r.status === 'dispatched').length,
      suppressedCount: results.filter((r) => r.status === 'suppressed').length,
      failedCount: results.filter((r) => r.status === 'failed').length,
      results,
    };
  }

  private async executeProviderSend(
    channel: MarketingChannel,
    recipientIdentifier: string,
    body: string,
    channelConfig?: any,
  ): Promise<{ providerMessageId: string; status: string }> {
    const providerMessageId = `msg_${channel}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
    return {
      providerMessageId,
      status: 'submitted',
    };
  }
}
