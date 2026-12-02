import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { MarketingChannel } from '@flowreach/shared';

export interface RecipientEligibilityCheck {
  eligible: boolean;
  reason?: 'eligible' | 'suppressed' | 'opted_out' | 'missing_identifier' | 'channel_unavailable';
  details?: string;
}

@Injectable()
export class MarketingConsentService {
  private readonly logger = new Logger(MarketingConsentService.name);

  // Mandatory opt-out triggers
  private readonly optOutKeywords = [
    'stop',
    'unsubscribe',
    'cancel',
    'end',
    'quit',
    'optout',
    'opt out',
    'remove me',
  ];

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Verify recipient eligibility across tenant boundaries, channel suppression, and explicit consent
   */
  async verifyEligibility(
    organisationId: string,
    channel: MarketingChannel,
    targetIdentifier: string,
    leadId?: string | null,
    customerId?: string | null,
  ): Promise<RecipientEligibilityCheck> {
    if (!targetIdentifier || targetIdentifier.trim().length === 0) {
      return {
        eligible: false,
        reason: 'missing_identifier',
        details: 'Recipient identifier (email/phone) is blank or missing',
      };
    }

    const normalized = targetIdentifier.trim().toLowerCase();

    // 1. Check CommunicationSuppression (Model 70)
    const suppression = await this.prisma.communicationSuppression.findFirst({
      where: {
        organisationId,
        identifier: normalized,
        channel: { in: [channel, 'all'] },
      },
    });

    if (suppression) {
      return {
        eligible: false,
        reason: 'suppressed',
        details: `Recipient is on suppression list: ${suppression.reason || 'User opted out'}`,
      };
    }

    // 2. Check CommunicationConsent (Model 71)
    const consent = await this.prisma.communicationConsent.findFirst({
      where: {
        organisationId,
        identifier: normalized,
        channel,
      },
    });

    if (consent && consent.optInStatus === 'opted_out') {
      return {
        eligible: false,
        reason: 'opted_out',
        details: 'Explicit opt-out record exists for this recipient on this channel',
      };
    }

    // 3. Check Lead or Customer suppression flags if present
    if (leadId) {
      const lead = await this.prisma.lead.findFirst({
        where: { id: leadId, organisationId },
      });
      if (lead && (lead as any).isSuppressed) {
        return {
          eligible: false,
          reason: 'suppressed',
          details: 'Lead record is flagged as suppressed',
        };
      }
    }

    return {
      eligible: true,
      reason: 'eligible',
    };
  }

  /**
   * Record opt-out / unsubscribe event and add to suppression list
   */
  async processUnsubscribe(
    organisationId: string,
    channel: MarketingChannel,
    targetIdentifier: string,
    reason: string = 'User requested unsubscribe',
  ) {
    const normalized = targetIdentifier.trim().toLowerCase();

    // Upsert suppression record
    await this.prisma.communicationSuppression.upsert({
      where: {
        id: `supp-${organisationId}-${channel}-${Buffer.from(normalized).toString('hex').substring(0, 16)}`,
      },
      update: {
        reason,
      },
      create: {
        organisationId,
        identifier: normalized,
        channel,
        reason,
      },
    });

    // Update consent record if exists
    await this.prisma.communicationConsent.upsert({
      where: {
        organisationId_identifier_channel: {
          organisationId,
          identifier: normalized,
          channel,
        },
      },
      update: {
        optInStatus: 'opted_out',
      },
      create: {
        organisationId,
        identifier: normalized,
        channel,
        optInStatus: 'opted_out',
        consentSource: 'unsubscribe_link',
        consentedAt: new Date(),
      },
    });

    this.logger.log(`Processed unsubscribe for ${channel}:${normalized} in org ${organisationId}`);
  }

  /**
   * Check message body for opt-out intent keywords
   */
  hasOptOutIntent(messageText: string): boolean {
    const lower = messageText.trim().toLowerCase();
    return this.optOutKeywords.some((kw) => lower.includes(kw));
  }
}
