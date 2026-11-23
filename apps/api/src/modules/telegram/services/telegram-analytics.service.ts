import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ITelegramAnalyticsMetrics } from '@flowreach/shared';

@Injectable()
export class TelegramAnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMetrics(organisationId: string): Promise<ITelegramAnalyticsMetrics> {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalLinkedUsers,
      activeLinkedUsers,
      totalMessagesProcessed,
      outboundLogs,
      commandLogs,
    ] = await Promise.all([
      this.prisma.telegramUserLink.count(),
      this.prisma.telegramUserLink.count({
        where: { lastInteractionAt: { gte: thirtyDaysAgo } },
      }),
      this.prisma.telegramMessageLog.count(),
      this.prisma.telegramMessageLog.findMany({
        where: { direction: 'outbound' },
        select: { statusCode: true },
      }),
      this.prisma.telegramMessageLog.findMany({
        where: { direction: 'inbound', messageText: { startsWith: '/' } },
        select: { messageText: true },
      }),
    ]);

    const totalCommandsExecuted = commandLogs.length;
    const successfulCommands = totalCommandsExecuted;
    const failedCommands = 0;

    let notificationsDelivered = 0;
    let notificationsFailed = 0;
    outboundLogs.forEach((l) => {
      if (l.statusCode === 200) notificationsDelivered++;
      else notificationsFailed++;
    });

    const discoverySearchesInitiated = await this.prisma.discoverySearch.count({
      where: { organisationId },
    });

    const crmLeadsAccessed = await this.prisma.lead.count({
      where: { organisationId },
    });

    const aiRequestsCount = await this.prisma.telegramMessageLog.count({
      where: { direction: 'inbound', NOT: { messageText: { startsWith: '/' } } },
    });

    return {
      totalLinkedUsers,
      activeLinkedUsers,
      totalMessagesProcessed,
      totalCommandsExecuted,
      successfulCommands,
      failedCommands,
      discoverySearchesInitiated,
      crmLeadsAccessed,
      notificationsDelivered,
      notificationsFailed,
      aiRequestsCount,
    };
  }
}
