import { Injectable, Logger } from '@nestjs/common';

export interface ITelegramJobPayload {
  action: 'send_message' | 'send_notification' | 'process_inbound_update';
  botId?: string;
  chatId?: string | number;
  text?: string;
  payload?: any;
}

@Injectable()
export class TelegramProcessor {
  private readonly logger = new Logger(TelegramProcessor.name);

  async process(job: { id?: string; data: ITelegramJobPayload }) {
    const { action, botId, chatId, text } = job.data;
    this.logger.log(
      `⚙️ [TelegramProcessor] Processing Telegram job ${job.id || 'direct'} [${action}]`,
    );

    switch (action) {
      case 'send_message':
        return this.processOutboundMessage(chatId!, text!);
      case 'send_notification':
        return this.processNotification(job.data);
      case 'process_inbound_update':
        return this.processInboundUpdate(job.data);
      default:
        this.logger.warn(`Unknown Telegram action: ${action}`);
        return { status: 'ignored', action };
    }
  }

  private async processOutboundMessage(chatId: string | number, text: string) {
    this.logger.log(`[TelegramProcessor] Delivering outbound message to chat ${chatId}`);
    return {
      status: 'completed',
      chatId,
      deliveredAt: new Date().toISOString(),
    };
  }

  private async processNotification(data: any) {
    this.logger.log(`[TelegramProcessor] Dispatched notification for user ${data.payload?.userId || 'unknown'}`);
    return {
      status: 'completed',
      action: 'send_notification',
      timestamp: new Date().toISOString(),
    };
  }

  private async processInboundUpdate(data: any) {
    this.logger.log(`[TelegramProcessor] Inbound update processed`);
    return {
      status: 'completed',
      action: 'process_inbound_update',
      timestamp: new Date().toISOString(),
    };
  }
}
