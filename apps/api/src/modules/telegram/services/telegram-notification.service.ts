import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { TelegramBotService } from './telegram-bot.service';
import { TelegramApiService } from './telegram-api.service';

export interface ISendNotificationParams {
  userId: string;
  organisationId: string;
  title: string;
  message: string;
  category: 'lead_assigned' | 'task_reminder' | 'pipeline_change' | 'discovery_completion';
  leadId?: string;
}

@Injectable()
export class TelegramNotificationService {
  private readonly logger = new Logger(TelegramNotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly botService: TelegramBotService,
    private readonly apiService: TelegramApiService,
  ) {}

  async dispatchNotification(params: ISendNotificationParams) {
    const { userId, organisationId, title, message, category, leadId } = params;

    // 1. Find user's Telegram link
    const link = await this.prisma.telegramUserLink.findFirst({
      where: { userId, isVerified: true },
    });

    if (!link) {
      this.logger.debug(`User ${userId} does not have a linked Telegram account. Skipping.`);
      return { sent: false, reason: 'unlinked_user' };
    }

    // 2. Check user notification preferences
    const pref = await this.prisma.telegramNotificationPreference.findUnique({
      where: {
        userId_organisationId: { userId, organisationId },
      },
    });

    if (pref) {
      if (category === 'lead_assigned' && !pref.leadAssignments) return { sent: false, reason: 'opted_out' };
      if (category === 'task_reminder' && !pref.taskReminders) return { sent: false, reason: 'opted_out' };
      if (category === 'pipeline_change' && !pref.pipelineChanges) return { sent: false, reason: 'opted_out' };
      if (category === 'discovery_completion' && !pref.discoveryCompletions) return { sent: false, reason: 'opted_out' };

      // Check quiet hours
      if (pref.quietHoursEnabled && this.isQuietHour(pref.quietHoursStart, pref.quietHoursEnd)) {
        this.logger.debug(`Quiet hours active for user ${userId}. Silencing notification.`);
        return { sent: false, reason: 'quiet_hours' };
      }
    }

    // 3. Resolve organization bot token
    const bot = await this.botService.ensureDefaultBot(organisationId);
    const { token } = await this.botService.getDecryptedToken(bot.id);

    // 4. Format message
    const formattedText =
      `🔔 <b>${title}</b>\n\n` +
      `${message}\n\n` +
      (leadId ? `View lead: /lead_${leadId.slice(0, 8)}` : '');

    // 5. Send Telegram message
    try {
      const res = await this.apiService.sendMessage(token, link.telegramUserId, formattedText);
      if (!res.ok && res.description?.includes('bot was blocked')) {
        this.logger.warn(`User ${link.telegramUserId} blocked the bot.`);
        return { sent: false, reason: 'bot_blocked' };
      }
      return { sent: true, messageId: res.result?.message_id };
    } catch (err: any) {
      this.logger.error(`Notification dispatch failed: ${err.message}`);
      return { sent: false, error: err.message };
    }
  }

  private isQuietHour(startStr?: string | null, endStr?: string | null): boolean {
    if (!startStr || !endStr) return false;
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const [startH, startM] = startStr.split(':').map((s) => parseInt(s, 10));
    const [endH, endM] = endStr.split(':').map((s) => parseInt(s, 10));

    const startTotal = startH * 60 + startM;
    const endTotal = endH * 60 + endM;

    if (startTotal <= endTotal) {
      return currentMinutes >= startTotal && currentMinutes <= endTotal;
    } else {
      // Crosses midnight (e.g. 22:00 to 07:00)
      return currentMinutes >= startTotal || currentMinutes <= endTotal;
    }
  }
}
