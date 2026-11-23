import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TelegramApiService } from '../../telegram/services/telegram-api.service';
import { MessageDeliveryStatus } from '@flowreach/shared';

export interface ISendTelegramOptions {
  chatId: string | number;
  text: string;
  botToken?: string;
  replyMarkup?: any;
}

export interface ITelegramSendOutput {
  success: boolean;
  providerMessageId?: string;
  status: MessageDeliveryStatus;
  error?: string;
}

@Injectable()
export class TelegramChannelAdapter {
  private readonly logger = new Logger(TelegramChannelAdapter.name);
  private readonly defaultBotToken: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly telegramApiService: TelegramApiService,
  ) {
    this.defaultBotToken = this.configService.get<string>(
      'TELEGRAM_BOT_TOKEN',
      'mock-bot-token-12345:ABCdefGHIjklMNOpqrsTUVwxyz',
    );
  }

  async send(options: ISendTelegramOptions): Promise<ITelegramSendOutput> {
    const token = options.botToken || this.defaultBotToken;

    try {
      const res = await this.telegramApiService.sendMessage(token, options.chatId, options.text, {
        parseMode: 'HTML',
        replyMarkup: options.replyMarkup,
      });

      if (res?.ok) {
        return {
          success: true,
          providerMessageId: String(res.result?.message_id || Date.now()),
          status: MessageDeliveryStatus.SENT,
        };
      }

      const errorMsg = res?.description || 'Failed to dispatch Telegram message';
      this.logger.error(`Telegram API error: ${errorMsg}`);
      return {
        success: false,
        status: MessageDeliveryStatus.FAILED,
        error: errorMsg,
      };
    } catch (err: any) {
      this.logger.error(`Telegram adapter send exception: ${err.message}`);
      return {
        success: false,
        status: MessageDeliveryStatus.FAILED,
        error: err.message,
      };
    }
  }
}
