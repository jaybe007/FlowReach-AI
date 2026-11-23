import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CommunicationChannel,
  MessageDeliveryStatus,
  MessageDirection,
  ReplyClassification,
} from '@flowreach/shared';

export interface ICommunicationAnalyticsOverview {
  totalOutbound: number;
  totalInbound: number;
  totalDelivered: number;
  totalRead: number;
  totalFailed: number;
  deliveryRate: number; // percentage 0-100
  readRate: number;     // percentage 0-100
  responseRate: number; // percentage 0-100
  channelBreakdown: Record<
    string,
    {
      outbound: number;
      inbound: number;
      delivered: number;
      read: number;
      failed: number;
    }
  >;
  intentDistribution: Record<string, number>;
  activeCampaignsCount: number;
  suppressionsCount: number;
}

@Injectable()
export class CommunicationAnalyticsService {
  private readonly logger = new Logger(CommunicationAnalyticsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Compute comprehensive multichannel engagement analytics strictly from DB records
   */
  async getOverview(organisationId: string): Promise<ICommunicationAnalyticsOverview> {
    const [messages, campaignsCount, suppressionsCount] = await Promise.all([
      this.prisma.communicationMessage.findMany({
        where: { organisationId },
        select: {
          channel: true,
          direction: true,
          status: true,
          replyClassification: true,
        },
      }),
      this.prisma.communicationCampaign.count({
        where: { organisationId, status: 'active' },
      }),
      this.prisma.communicationSuppression.count({
        where: { organisationId },
      }),
    ]);

    let totalOutbound = 0;
    let totalInbound = 0;
    let totalDelivered = 0;
    let totalRead = 0;
    let totalFailed = 0;

    const channelBreakdown: Record<string, any> = {
      [CommunicationChannel.EMAIL]: { outbound: 0, inbound: 0, delivered: 0, read: 0, failed: 0 },
      [CommunicationChannel.WHATSAPP]: { outbound: 0, inbound: 0, delivered: 0, read: 0, failed: 0 },
      [CommunicationChannel.TELEGRAM]: { outbound: 0, inbound: 0, delivered: 0, read: 0, failed: 0 },
    };

    const intentDistribution: Record<string, number> = {};
    for (const intent of Object.values(ReplyClassification)) {
      intentDistribution[intent] = 0;
    }

    for (const msg of messages) {
      const ch = msg.channel;
      if (!channelBreakdown[ch]) {
        channelBreakdown[ch] = { outbound: 0, inbound: 0, delivered: 0, read: 0, failed: 0 };
      }

      if (msg.direction === MessageDirection.OUTBOUND) {
        totalOutbound++;
        channelBreakdown[ch].outbound++;

        if (msg.status === MessageDeliveryStatus.DELIVERED) {
          totalDelivered++;
          channelBreakdown[ch].delivered++;
        } else if (msg.status === MessageDeliveryStatus.READ) {
          totalDelivered++;
          totalRead++;
          channelBreakdown[ch].delivered++;
          channelBreakdown[ch].read++;
        } else if (msg.status === MessageDeliveryStatus.FAILED || msg.status === MessageDeliveryStatus.BOUNCED) {
          totalFailed++;
          channelBreakdown[ch].failed++;
        }
      } else if (msg.direction === MessageDirection.INBOUND) {
        totalInbound++;
        channelBreakdown[ch].inbound++;

        if (msg.replyClassification) {
          intentDistribution[msg.replyClassification] =
            (intentDistribution[msg.replyClassification] || 0) + 1;
        }
      }
    }

    const deliveryRate = totalOutbound > 0 ? Number(((totalDelivered / totalOutbound) * 100).toFixed(1)) : 0;
    const readRate = totalDelivered > 0 ? Number(((totalRead / totalDelivered) * 100).toFixed(1)) : 0;
    const responseRate = totalOutbound > 0 ? Number(((totalInbound / totalOutbound) * 100).toFixed(1)) : 0;

    return {
      totalOutbound,
      totalInbound,
      totalDelivered,
      totalRead,
      totalFailed,
      deliveryRate,
      readRate,
      responseRate,
      channelBreakdown,
      intentDistribution,
      activeCampaignsCount: campaignsCount,
      suppressionsCount,
    };
  }
}
