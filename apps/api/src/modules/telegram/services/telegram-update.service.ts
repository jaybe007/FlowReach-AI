import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { TelegramApiService } from './telegram-api.service';
import { TelegramAuthService } from './telegram-auth.service';
import { TelegramCommandService } from './telegram-command.service';
import { TelegramAiAssistantService } from './telegram-ai-assistant.service';
import { TasksService } from '../../crm/tasks/tasks.service';
import { DiscoveryService } from '../../discovery/discovery.service';
import { ITelegramUpdate } from '@flowreach/shared';

@Injectable()
export class TelegramUpdateService {
  private readonly logger = new Logger(TelegramUpdateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly apiService: TelegramApiService,
    private readonly authService: TelegramAuthService,
    private readonly commandService: TelegramCommandService,
    private readonly aiAssistantService: TelegramAiAssistantService,
    private readonly tasksService: TasksService,
    private readonly discoveryService: DiscoveryService,
  ) {}

  async processUpdate(token: string, botId: string, update: ITelegramUpdate) {
    this.logger.debug(`Processing Telegram update #${update.update_id}`);

    // 1. Handle Callback Query (Inline Button Click)
    if (update.callback_query) {
      return this.handleCallbackQuery(token, botId, update.callback_query);
    }

    // 2. Handle Message
    if (update.message && update.message.text) {
      return this.handleMessage(token, botId, update.message);
    }

    return { processed: true, status: 'ignored_unsupported_update' };
  }

  private async handleMessage(token: string, botId: string, message: any) {
    const telegramUserId = String(message.from?.id || message.chat.id);
    const chatId = message.chat.id;
    const text = message.text.trim();

    // Audit Log Inbound Message
    await this.logMessage(botId, telegramUserId, chatId, 'inbound', text);

    // Case 1: Deep Link Account Linking (/start auth_<TOKEN>)
    if (text.startsWith('/start auth_')) {
      const linkingToken = text.replace('/start auth_', '').trim();
      return this.handleLinkingConfirmation(token, chatId, telegramUserId, linkingToken, message.from);
    }

    // Case 2: Resolve Linked Context
    const context = await this.authService.getLinkedContext(telegramUserId);

    if (!context) {
      // User is not yet linked to FlowReach AI
      return this.promptAccountLinking(token, chatId, message.from);
    }

    // Update last interaction timestamp
    await this.prisma.telegramUserLink.updateMany({
      where: { telegramUserId },
      data: { lastInteractionAt: new Date() },
    });

    // Case 3: Structured Slash Command
    if (text.startsWith('/')) {
      const parts = text.split(' ');
      const command = parts[0];
      const args = parts.slice(1).join(' ');
      return this.commandService.handleCommand(token, chatId, command, args, context);
    }

    // Case 4: Natural Language AI Assistant
    return this.aiAssistantService.processNaturalLanguageMessage(token, chatId, text, context);
  }

  private async handleCallbackQuery(token: string, botId: string, callbackQuery: any) {
    const telegramUserId = String(callbackQuery.from.id);
    const chatId = callbackQuery.message?.chat?.id || telegramUserId;
    const data = callbackQuery.data || '';

    // Acknowledge query immediately to remove Telegram loading spinner
    await this.apiService.answerCallbackQuery(token, callbackQuery.id);

    // Case 1: Organization Switching (switch_org:<orgId>)
    if (data.startsWith('switch_org:')) {
      const targetOrgId = data.replace('switch_org:', '').trim();
      const res = await this.authService.switchActiveOrganisation(telegramUserId, targetOrgId);
      return this.apiService.sendMessage(
        token,
        chatId,
        `✅ Switched active organization to: <b>${res.switchedOrganisation.name}</b>.\nAll operations are now scoped to this organization.`,
      );
    }

    // Case 2: Task Completion (task_complete:<taskId>)
    if (data.startsWith('task_complete:')) {
      const taskId = data.replace('task_complete:', '').trim();
      const context = await this.authService.getLinkedContext(telegramUserId);
      if (context) {
        await this.tasksService.markCompleted(
          context.organisation.id,
          context.user.id,
          taskId,
        );
        return this.apiService.sendMessage(
          token,
          chatId,
          `✅ Task marked as <b>Completed</b>!`,
        );
      }
    }

    // Case 3: Leads Pagination (leads_page:<page>)
    if (data.startsWith('leads_page:')) {
      const page = parseInt(data.replace('leads_page:', '').trim(), 10) || 1;
      const context = await this.authService.getLinkedContext(telegramUserId);
      if (context) {
        return this.commandService.handleLeads(token, chatId, context.organisation.id, page);
      }
    }

    // Case 4: Confirm Discovery Search (confirm_disc:<encodedQuery>)
    if (data.startsWith('confirm_disc:')) {
      const query = decodeURIComponent(data.replace('confirm_disc:', '').trim());
      const context = await this.authService.getLinkedContext(telegramUserId);
      if (context) {
        const searchRes = await this.discoveryService.executeSearch(
          context.organisation.id,
          context.user.id,
          { naturalQuery: query },
        );
        return this.apiService.sendMessage(
          token,
          chatId,
          `🚀 <b>Discovery Search Initiated!</b>\n\n` +
          `Search Job ID: <code>${searchRes.search.id}</code>\n` +
          `Query: <b>${query}</b>\n\n` +
          `We are querying global business registries. Results are available in your web dashboard and via /leads.`,
        );
      }
    }

    // Case 5: Unlink Account Confirmation (confirm_unlink)
    if (data === 'confirm_unlink') {
      await this.authService.unlinkAccount(telegramUserId);
      return this.apiService.sendMessage(
        token,
        chatId,
        `👋 Your Telegram account has been disconnected from FlowReach AI. You can re-link at any time using /start.`,
      );
    }

    // Case 6: Human Approval Resolving (approve:<id> or reject:<id>)
    if (data.startsWith('approve:') || data.startsWith('reject:')) {
      const isApprove = data.startsWith('approve:');
      const approvalId = isApprove ? data.replace('approve:', '') : data.replace('reject:', '');
      const context = await this.authService.getLinkedContext(telegramUserId);

      if (context) {
        try {
          await this.prisma.automationApproval.updateMany({
            where: { id: approvalId, organisationId: context.organisation.id, status: 'pending' },
            data: {
              status: isApprove ? 'approved' : 'rejected',
              reviewedById: context.user.id,
              reviewedAt: new Date(),
              reviewNotes: isApprove ? 'Approved via Telegram 1-tap card' : 'Rejected via Telegram 1-tap card',
            },
          });

          return this.apiService.sendMessage(
            token,
            chatId,
            isApprove
              ? `✅ <b>Action Approved!</b>\nApproval <code>${approvalId.slice(0, 8)}</code> has been authorized.`
              : `❌ <b>Action Rejected.</b>\nApproval <code>${approvalId.slice(0, 8)}</code> has been declined.`,
          );
        } catch (err: any) {
          return this.apiService.sendMessage(token, chatId, `⚠️ Could not resolve approval: ${err.message}`);
        }
      }
    }

    if (data === 'cancel_unlink' || data === 'cancel_disc') {
      return this.apiService.sendMessage(token, chatId, `Action cancelled.`);
    }

    // Quick Command Trigger Callbacks
    if (data === 'cmd_leads') {
      const context = await this.authService.getLinkedContext(telegramUserId);
      if (context) return this.commandService.handleLeads(token, chatId, context.organisation.id, 1);
    }

    return { processed: true, data };
  }

  private async handleLinkingConfirmation(
    token: string,
    chatId: string | number,
    telegramUserId: string,
    linkingToken: string,
    fromUser: any,
  ) {
    try {
      const result = await this.authService.confirmLink({
        token: linkingToken,
        telegramUserId,
        telegramUsername: fromUser?.username,
        telegramFirstName: fromUser?.first_name,
        telegramLastName: fromUser?.last_name,
      });

      const text =
        `🎉 <b>Account Linked Successfully!</b>\n\n` +
        `Welcome <b>${result.user.firstName} ${result.user.lastName}</b>!\n` +
        `Active Organisation: <b>${result.activeOrganisation.name}</b>\n\n` +
        `You can now access your CRM, review sales opportunities, and run business discovery directly through Telegram.\n\n` +
        `Type /dashboard to get started.`;

      return this.apiService.sendMessage(token, chatId, text);
    } catch (err: any) {
      return this.apiService.sendMessage(
        token,
        chatId,
        `❌ <b>Linking Failed:</b> ${err.message || 'Token expired or invalid'}.\n` +
        `Please generate a fresh link in your FlowReach AI Web Dashboard.`,
      );
    }
  }

  private async promptAccountLinking(
    token: string,
    chatId: string | number,
    fromUser: any,
  ) {
    const text =
      `👋 <b>Welcome to FlowReach AI!</b>\n\n` +
      `To protect your organisation's confidential business records and CRM data, ` +
      `you must link your Telegram account to an authenticated FlowReach AI account.\n\n` +
      `<b>How to link:</b>\n` +
      `1. Log in to your FlowReach AI Web Dashboard\n` +
      `2. Go to <b>Settings &gt; Profile &gt; Telegram Integration</b>\n` +
      `3. Click <b>"Connect Telegram"</b> to generate your secure linking token.`;

    return this.apiService.sendMessage(token, chatId, text);
  }

  private async logMessage(
    botId: string,
    telegramUserId: string,
    chatId: string | number,
    direction: string,
    text: string,
  ) {
    try {
      await this.prisma.telegramMessageLog.create({
        data: {
          botId,
          telegramUserId,
          chatId: String(chatId),
          direction,
          messageText: text.slice(0, 500),
          statusCode: 200,
        },
      });
    } catch (err: any) {
      this.logger.debug(`Could not log message: ${err.message}`);
    }
  }
}
