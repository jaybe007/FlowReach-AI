import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { MarketingAudienceService } from './marketing-audience.service';
import { MarketingConsentService } from './marketing-consent.service';
import {
  MARKETING_RECIPIENT_STATUS,
  MarketingChannel,
  MARKETING_CHANNEL,
} from '@flowreach/shared';

@Injectable()
export class MarketingRecipientService {
  private readonly logger = new Logger(MarketingRecipientService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audienceService: MarketingAudienceService,
    private readonly consentService: MarketingConsentService,
  ) {}

  /**
   * Prepare, filter, and enroll eligible recipients for a campaign using cursor batching
   */
  async prepareCampaignRecipients(
    organisationId: string,
    campaignId: string,
    batchSize: number = 500,
  ) {
    const campaign = await this.prisma.marketingCampaign.findFirst({
      where: { id: campaignId, organisationId },
      include: { campaignChannels: true },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    if (!campaign.targetAudienceId) {
      throw new BadRequestException('Campaign does not have an assigned target audience segment');
    }

    const channels = (campaign.channels as string[]) as MarketingChannel[];
    if (!channels || channels.length === 0) {
      throw new BadRequestException('Campaign does not have any active channels configured');
    }

    let totalEnrolled = 0;
    let totalSuppressed = 0;
    let totalMissingInfo = 0;
    let cursor: string | undefined = undefined;
    let hasMore = true;

    this.logger.log(`Starting recipient preparation for campaign ${campaignId} in batches of ${batchSize}`);

    while (hasMore) {
      const leads = await this.audienceService.resolveMatchedLeads(
        organisationId,
        campaign.targetAudienceId,
        batchSize,
        cursor,
      );

      if (leads.length === 0) {
        hasMore = false;
        break;
      }

      for (const lead of leads) {
        for (const channel of channels) {
          const identifier = this.resolveIdentifierForChannel(channel, lead);

          if (!identifier) {
            totalMissingInfo++;
            continue;
          }

          const normalized = identifier.trim().toLowerCase();
          const idempotencyKey = `${campaignId}_${channel}_${Buffer.from(normalized).toString('hex').substring(0, 32)}`;

          const existing = await this.prisma.marketingCampaignRecipient.findFirst({
            where: { idempotencyKey },
          });

          if (existing) {
            continue;
          }

          const eligibility = await this.consentService.verifyEligibility(
            organisationId,
            channel,
            normalized,
            lead.id,
          );

          if (!eligibility.eligible) {
            totalSuppressed++;
            continue;
          }

          const personalisationData = {
            first_name: lead.firstName || '',
            last_name: lead.lastName || '',
            full_name: lead.fullName || '',
            company_name: lead.companyName || '',
            email: lead.email || '',
            phone: lead.phone || '',
            city: lead.city || '',
            country: lead.country || '',
            industry: lead.industry || '',
            lead_status: lead.status || '',
            campaign_name: campaign.name,
          };

          await this.prisma.marketingCampaignRecipient.create({
            data: {
              campaignId,
              organisationId,
              leadId: lead.id,
              recipientIdentifier: normalized,
              recipientName: personalisationData.full_name || null,
              channel,
              status: MARKETING_RECIPIENT_STATUS.ENROLLED,
              idempotencyKey,
              deliveryAttempts: 0,
              personalisationData,
            },
          });

          totalEnrolled++;
        }
      }

      cursor = leads[leads.length - 1].id;
      if (leads.length < batchSize) {
        hasMore = false;
      }
    }

    await this.prisma.marketingCampaign.update({
      where: { id: campaignId },
      data: { totalRecipientsCount: { increment: totalEnrolled } },
    });

    await this.prisma.marketingCampaignEvent.create({
      data: {
        campaignId,
        actorType: 'system',
        eventType: 'RECIPIENTS_PREPARED',
        eventDetails: { totalEnrolled, totalSuppressed, totalMissingInfo },
      },
    });

    this.logger.log(
      `Campaign ${campaignId} recipient preparation complete: ${totalEnrolled} enrolled, ${totalSuppressed} suppressed`,
    );

    return {
      campaignId,
      totalEnrolled,
      totalSuppressed,
      totalMissingInfo,
      status: 'ready',
    };
  }

  /**
   * List campaign recipients with pagination and status filters
   */
  async listRecipients(
    organisationId: string,
    campaignId: string,
    page: number = 1,
    limit: number = 50,
    status?: string,
  ) {
    const skip = (Math.max(1, page) - 1) * limit;
    const where: any = {
      campaignId,
      organisationId,
      ...(status ? { status } : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.marketingCampaignRecipient.count({ where }),
      this.prisma.marketingCampaignRecipient.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private resolveIdentifierForChannel(channel: MarketingChannel, lead: any): string | null {
    if (channel === MARKETING_CHANNEL.EMAIL) {
      return lead.email || null;
    }
    if (
      channel === MARKETING_CHANNEL.SMS ||
      channel === MARKETING_CHANNEL.WHATSAPP ||
      channel === MARKETING_CHANNEL.TELEGRAM
    ) {
      return lead.phone || null;
    }
    return lead.email || lead.phone || null;
  }
}
