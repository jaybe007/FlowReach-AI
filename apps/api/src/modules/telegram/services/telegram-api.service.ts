import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TelegramApiService {
  private readonly logger = new Logger(TelegramApiService.name);
  private readonly baseUrl = 'https://api.telegram.org';

  constructor(private readonly configService: ConfigService) {}

  async getMe(token: string): Promise<any> {
    if (this.isMockToken(token)) {
      return {
        ok: true,
        result: {
          id: 7788990011,
          is_bot: true,
          first_name: 'FlowReach AI Business Bot',
          username: 'FlowReachAIBot',
          can_join_groups: true,
          can_read_all_group_messages: false,
          supports_inline_queries: false,
        },
      };
    }

    return this.postRequest(token, 'getMe', {});
  }

  async setWebhook(
    token: string,
    webhookUrl: string,
    secretToken: string,
    allowedUpdates: string[] = ['message', 'callback_query', 'my_chat_member'],
  ): Promise<any> {
    if (this.isMockToken(token)) {
      return {
        ok: true,
        result: true,
        description: 'Webhook was set (Mock)',
      };
    }

    return this.postRequest(token, 'setWebhook', {
      url: webhookUrl,
      secret_token: secretToken,
      allowed_updates: allowedUpdates,
      drop_pending_updates: false,
    });
  }

  async deleteWebhook(token: string): Promise<any> {
    if (this.isMockToken(token)) {
      return { ok: true, result: true, description: 'Webhook was deleted (Mock)' };
    }

    return this.postRequest(token, 'deleteWebhook', { drop_pending_updates: false });
  }

  async getWebhookInfo(token: string): Promise<any> {
    if (this.isMockToken(token)) {
      return {
        ok: true,
        result: {
          url: 'https://api.flowreach.ai/api/v1/telegram/webhook/mock',
          has_custom_certificate: false,
          pending_update_count: 0,
          last_error_date: 0,
        },
      };
    }

    return this.postRequest(token, 'getWebhookInfo', {});
  }

  async sendMessage(
    token: string,
    chatId: string | number,
    text: string,
    options: {
      parseMode?: 'HTML' | 'MarkdownV2';
      replyMarkup?: any;
      disableWebPagePreview?: boolean;
    } = {},
  ): Promise<any> {
    if (this.isMockToken(token)) {
      this.logger.debug(`[Mock TG Outbound] To ${chatId}: "${text.slice(0, 60)}..."`);
      return {
        ok: true,
        result: {
          message_id: Math.floor(Math.random() * 100000),
          chat: { id: chatId, type: 'private' },
          date: Math.floor(Date.now() / 1000),
          text,
        },
      };
    }

    const payload: any = {
      chat_id: chatId,
      text,
      parse_mode: options.parseMode || 'HTML',
      disable_web_page_preview: options.disableWebPagePreview ?? true,
    };

    if (options.replyMarkup) {
      payload.reply_markup = options.replyMarkup;
    }

    return this.postRequest(token, 'sendMessage', payload);
  }

  async answerCallbackQuery(
    token: string,
    callbackQueryId: string,
    text?: string,
    showAlert = false,
  ): Promise<any> {
    if (this.isMockToken(token)) {
      return { ok: true, result: true };
    }

    return this.postRequest(token, 'answerCallbackQuery', {
      callback_query_id: callbackQueryId,
      text,
      show_alert: showAlert,
    });
  }

  async setMyCommands(
    token: string,
    commands: Array<{ command: string; description: string }>,
  ): Promise<any> {
    if (this.isMockToken(token)) {
      return { ok: true, result: true };
    }

    return this.postRequest(token, 'setMyCommands', { commands });
  }

  private isMockToken(token: string): boolean {
    return (
      !token ||
      token.startsWith('mock_') ||
      token.startsWith('test_') ||
      token.includes('mock') ||
      process.env.NODE_ENV === 'test'
    );
  }

  private async postRequest(token: string, method: string, body: any): Promise<any> {
    const url = `${this.baseUrl}/bot${token}/${method}`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      });

      const data = (await response.json()) as any;
      if (!response.ok || !data.ok) {
        this.logger.warn(`Telegram API ${method} error: ${data.description || response.statusText}`);
        return data;
      }

      return data;
    } catch (err: any) {
      this.logger.error(`Telegram API request failed (${method}): ${err.message}`);
      return { ok: false, description: err.message };
    }
  }
}
