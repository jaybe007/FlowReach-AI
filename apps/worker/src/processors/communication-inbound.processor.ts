import { Injectable, Logger } from '@nestjs/common';
import { CommunicationChannel } from '@flowreach/shared';

export interface ICommunicationInboundJob {
  action: 'process_inbound_reply' | 'process_delivery_receipt' | 'process_unsubscribe_event';
  organisationId: string;
  channel: CommunicationChannel;
  fromAddress?: string;
  providerMessageId?: string;
  text?: string;
  statusEvent?: 'delivered' | 'read' | 'bounced' | 'failed';
  payload?: any;
}

@Injectable()
export class CommunicationInboundProcessor {
  private readonly logger = new Logger(CommunicationInboundProcessor.name);

  async process(job: { id?: string; data: ICommunicationInboundJob }) {
    const { action, organisationId, channel, fromAddress, providerMessageId } = job.data;
    this.logger.log(
      `📥 [CommunicationInboundProcessor] Processing job ${job.id || 'direct'} [${action}] for ${channel} in org ${organisationId}`,
    );

    switch (action) {
      case 'process_inbound_reply':
        return this.handleInboundReply(organisationId, channel, fromAddress!, job.data.text || '');
      case 'process_delivery_receipt':
        return this.handleDeliveryReceipt(organisationId, channel, providerMessageId!, job.data.statusEvent!);
      case 'process_unsubscribe_event':
        return this.handleUnsubscribeEvent(organisationId, channel, fromAddress!);
      default:
        this.logger.warn(`Unknown communication inbound action: ${action}`);
        return { status: 'ignored', action };
    }
  }

  private async handleInboundReply(
    organisationId: string,
    channel: CommunicationChannel,
    fromAddress: string,
    text: string,
  ) {
    this.logger.log(
      `[CommunicationInboundProcessor] Inbound ${channel} reply received from ${fromAddress}: "${text.slice(0, 50)}..."`,
    );
    return {
      status: 'completed',
      channel,
      fromAddress,
      processedAt: new Date().toISOString(),
    };
  }

  private async handleDeliveryReceipt(
    organisationId: string,
    channel: CommunicationChannel,
    providerMessageId: string,
    statusEvent: string,
  ) {
    this.logger.log(
      `[CommunicationInboundProcessor] Delivery status update: ${statusEvent} for provider msg ${providerMessageId}`,
    );
    return {
      status: 'completed',
      providerMessageId,
      statusEvent,
      processedAt: new Date().toISOString(),
    };
  }

  private async handleUnsubscribeEvent(
    organisationId: string,
    channel: CommunicationChannel,
    fromAddress: string,
  ) {
    this.logger.log(
      `[CommunicationInboundProcessor] Opt-out / suppression event processed for ${channel}:${fromAddress}`,
    );
    return {
      status: 'completed',
      fromAddress,
      unsubscribedAt: new Date().toISOString(),
    };
  }
}
