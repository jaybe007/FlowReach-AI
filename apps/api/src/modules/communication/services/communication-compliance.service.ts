import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CommunicationChannel } from '@flowreach/shared';
import { CreateSuppressionDto, RecordConsentDto } from '../dto/communication.dto';

@Injectable()
export class CommunicationComplianceService {
  private readonly logger = new Logger(CommunicationComplianceService.name);

  // Standard compliance opt-out keywords (case-insensitive)
  private readonly optOutKeywords = [
    'stop',
    'unsubscribe',
    'cancel',
    'end',
    'quit',
    'optout',
    'opt out',
    'remove me',
    'do not contact',
    'leave me alone',
  ];

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Check if a specific recipient address is suppressed in the organization
   */
  async isSuppressed(
    organisationId: string,
    channel: CommunicationChannel,
    targetAddress: string,
  ): Promise<boolean> {
    const normalized = targetAddress.trim().toLowerCase();

    const record = await this.prisma.communicationSuppression.findFirst({
      where: {
        organisationId,
        identifier: normalized,
        channel: { in: [channel, 'all'] },
      },
    });

    return !!record;
  }

  /**
   * Add a target address to the suppression list
   */
  async addSuppression(organisationId: string, dto: CreateSuppressionDto) {
    const normalized = dto.targetAddress.trim().toLowerCase();

    const existing = await this.prisma.communicationSuppression.findFirst({
      where: {
        organisationId,
        identifier: normalized,
        channel: dto.channel,
      },
    });

    if (existing) {
      return existing;
    }

    const suppression = await this.prisma.communicationSuppression.create({
      data: {
        organisationId,
        identifier: normalized,
        channel: dto.channel,
        reason: dto.reason || 'User opted out / Unsubscribed',
      },
    });

    this.logger.log(
      `Added suppression for ${dto.channel}:${normalized} in org ${organisationId} (Reason: ${suppression.reason})`,
    );

    // Also update any active campaign leads associated with this address to 'unsubscribed'
    await this.haltActiveCampaignsForAddress(organisationId, normalized);

    return suppression;
  }

  /**
   * Remove address from suppression list
   */
  async removeSuppression(organisationId: string, id: string) {
    return this.prisma.communicationSuppression.deleteMany({
      where: {
        id,
        organisationId,
      },
    });
  }

  /**
   * Get suppression list for an organization
   */
  async getSuppressions(organisationId: string, channel?: CommunicationChannel) {
    return this.prisma.communicationSuppression.findMany({
      where: {
        organisationId,
        ...(channel ? { channel } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  /**
   * Record explicit customer consent
   */
  async recordConsent(organisationId: string, dto: RecordConsentDto) {
    const normalized = dto.targetAddress.trim().toLowerCase();

    return this.prisma.communicationConsent.upsert({
      where: {
        organisationId_identifier_channel: {
          organisationId,
          identifier: normalized,
          channel: dto.channel,
        },
      },
      update: {
        optInStatus: dto.optedIn ? 'opted_in' : 'opted_out',
        consentSource: dto.source || 'user_action',
        consentedAt: new Date(),
      },
      create: {
        organisationId,
        leadId: dto.leadId || null,
        identifier: normalized,
        channel: dto.channel,
        optInStatus: dto.optedIn ? 'opted_in' : 'opted_out',
        consentSource: dto.source || 'user_action',
        consentedAt: new Date(),
      },
    });
  }

  /**
   * Check if incoming message content contains opt-out keywords
   */
  isOptOutMessage(messageText: string): boolean {
    if (!messageText) return false;
    const clean = messageText.trim().toLowerCase();
    return this.optOutKeywords.some((keyword) => clean.includes(keyword));
  }

  /**
   * Halt all active campaign sequence steps for matching leads
   */
  private async haltActiveCampaignsForAddress(organisationId: string, address: string) {
    try {
      // Find leads that have this email or phone
      const leads = await this.prisma.lead.findMany({
        where: {
          organisationId,
          OR: [
            { businessEmail: { equals: address, mode: 'insensitive' } },
            { businessPhone: { contains: address } },
          ],
        },
        select: { id: true },
      });

      if (leads.length > 0) {
        const leadIds = leads.map((l) => l.id);
        await this.prisma.communicationCampaignLead.updateMany({
          where: {
            leadId: { in: leadIds },
            status: { in: ['enrolled', 'in_progress'] },
          },
          data: {
            status: 'unsubscribed',
          },
        });
        this.logger.log(`Halted active campaigns for ${leadIds.length} lead(s) matching ${address}`);
      }
    } catch (err: any) {
      this.logger.error(`Error halting campaigns for address ${address}: ${err.message}`);
    }
  }
}
