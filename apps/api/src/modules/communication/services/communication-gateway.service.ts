import {
  Injectable,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CommunicationChannel,
  MessageDirection,
  MessageDeliveryStatus,
} from '@flowreach/shared';
import { SendMessageDto } from '../dto/communication.dto';
import { EmailChannelAdapter } from '../adapters/email.adapter';
import { WhatsAppChannelAdapter } from '../adapters/whatsapp.adapter';
import { TelegramChannelAdapter } from '../adapters/telegram.adapter';
import { CommunicationComplianceService } from './communication-compliance.service';

@Injectable()
export class CommunicationGatewayService {
  private readonly logger = new Logger(CommunicationGatewayService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailAdapter: EmailChannelAdapter,
    private readonly whatsappAdapter: WhatsAppChannelAdapter,
    private readonly telegramAdapter: TelegramChannelAdapter,
    private readonly complianceService: CommunicationComplianceService,
  ) {}

  /**
   * Main entrypoint for sending outbound sales messages across channels
   */
  async sendMessage(
    organisationId: string,
    senderUserId: string | null,
    dto: SendMessageDto,
  ) {
    const {
      channel,
      recipientAddress,
      subject,
      bodyText,
      bodyHtml,
      leadId,
      contactId,
      campaignId,
      campaignStepId,
      channelAccountId,
    } = dto;

    // 1. Compliance check: verify recipient is not suppressed
    const isSuppressed = await this.complianceService.isSuppressed(
      organisationId,
      channel,
      recipientAddress,
    );

    if (isSuppressed) {
      this.logger.warn(
        `Blocked attempt to send ${channel} message to suppressed recipient: ${recipientAddress} in org ${organisationId}`,
      );
      throw new BadRequestException(
        `Recipient ${recipientAddress} has unsubscribed or is in the suppression list for ${channel}.`,
      );
    }

    // 2. Resolve or create Conversation thread
    let conversationId = dto.conversationId;
    if (!conversationId) {
      const conv = await this.resolveOrCreateConversation(
        organisationId,
        channel,
        recipientAddress,
        leadId,
        contactId,
      );
      conversationId = conv.id;
    }

    // 3. Get channel account credentials if configured
    let channelAccount: any = null;
    if (channelAccountId) {
      channelAccount = await this.prisma.communicationChannelAccount.findFirst({
        where: { id: channelAccountId, organisationId },
      });
    } else {
      channelAccount = await this.prisma.communicationChannelAccount.findFirst({
        where: { organisationId, channel, isActive: true },
      });
    }

    // 4. Record the message in database (initially 'queued')
    const message = await this.prisma.communicationMessage.create({
      data: {
        organisationId,
        conversationId,
        leadId: leadId || null,
        channel,
        direction: MessageDirection.OUTBOUND,
        senderIdentifier: channelAccount?.senderIdentifier || 'FlowReach AI',
        recipientIdentifier: recipientAddress,
        subject: subject || null,
        contentText: bodyText,
        contentHtml: bodyHtml || null,
        status: MessageDeliveryStatus.QUEUED,
        campaignId: campaignId || null,
        campaignStepNumber: dto.metadata?.stepNumber || null,
      },
    });

    // 5. Dispatch message via designated channel adapter
    let dispatchResult: {
      success: boolean;
      providerMessageId?: string;
      status: MessageDeliveryStatus;
      error?: string;
    };

    switch (channel) {
      case CommunicationChannel.EMAIL: {
        dispatchResult = await this.emailAdapter.send({
          to: recipientAddress,
          from: channelAccount?.senderIdentifier,
          subject: subject || 'Business Inquiry',
          bodyText,
          bodyHtml,
        });
        break;
      }

      case CommunicationChannel.WHATSAPP: {
        // Enforce 24-hour service window check:
        // Find most recent inbound message on this conversation
        const lastInbound = await this.prisma.communicationMessage.findFirst({
          where: {
            conversationId,
            direction: MessageDirection.INBOUND,
          },
          orderBy: { sentAt: 'desc' },
        });

        const isWithin24HourWindow = lastInbound
          ? Date.now() - lastInbound.sentAt.getTime() <= 24 * 3600 * 1000
          : false;

        dispatchResult = await this.whatsappAdapter.send({
          recipientPhoneNumber: recipientAddress,
          bodyText,
          templateName: dto.metadata?.templateName,
          templateLanguage: dto.metadata?.templateLanguage,
          templateComponents: dto.metadata?.templateComponents,
          isWithin24HourWindow,
        });
        break;
      }

      case CommunicationChannel.TELEGRAM: {
        dispatchResult = await this.telegramAdapter.send({
          chatId: recipientAddress,
          text: bodyText,
        });
        break;
      }

      default:
        dispatchResult = {
          success: false,
          status: MessageDeliveryStatus.FAILED,
          error: `Unsupported communication channel: ${channel}`,
        };
    }

    // 6. Update message delivery status and provider reference
    const updatedMessage = await this.prisma.communicationMessage.update({
      where: { id: message.id },
      data: {
        status: dispatchResult.status,
        providerMessageId: dispatchResult.providerMessageId || null,
        sentAt: dispatchResult.success ? new Date() : message.sentAt,
        errorMessage: dispatchResult.error || null,
      },
    });

    // 7. Record Delivery Event
    await this.prisma.communicationMessageEvent.create({
      data: {
        messageId: message.id,
        eventType: dispatchResult.success ? 'sent' : 'failed',
        rawPayload: {
          channel,
          providerMessageId: dispatchResult.providerMessageId,
          error: dispatchResult.error,
        },
      },
    });

    // 8. Update Conversation metadata
    await this.prisma.communicationConversation.update({
      where: { id: conversationId },
      data: {
        lastMessageAt: new Date(),
        lastMessagePreview: bodyText.slice(0, 100),
        status: 'open',
      },
    });

    // 9. Update Lead record and CRM Interaction Timeline
    if (leadId) {
      await this.updateLeadEngagement(organisationId, leadId, channel, bodyText, senderUserId);
    }

    return updatedMessage;
  }

  /**
   * Find existing conversation for recipient or create new one
   */
  private async resolveOrCreateConversation(
    organisationId: string,
    channel: CommunicationChannel,
    recipientAddress: string,
    leadId?: string,
    contactId?: string,
  ) {
    let conversation = await this.prisma.communicationConversation.findFirst({
      where: {
        organisationId,
        channelSessionId: recipientAddress,
        ...(leadId ? { leadId } : {}),
      },
    });

    if (!conversation) {
      conversation = await this.prisma.communicationConversation.create({
        data: {
          organisationId,
          leadId: leadId || null,
          contactId: contactId || null,
          primaryChannel: channel,
          channelSessionId: recipientAddress,
          status: 'open',
          lastMessageAt: new Date(),
          unreadCount: 0,
        },
      });
    }

    return conversation;
  }

  /**
   * Update CRM Lead record and log to CustomerInteraction timeline
   */
  private async updateLeadEngagement(
    organisationId: string,
    leadId: string,
    channel: CommunicationChannel,
    summary: string,
    userId: string | null,
  ) {
    try {
      // 1. Update Lead timestamp
      await this.prisma.lead.update({
        where: { id: leadId },
        data: {
          lastInteractionAt: new Date(),
        },
      });

      // 2. Map channel to CustomerInteraction interactionType
      let interactionType = 'email';
      if (channel === CommunicationChannel.WHATSAPP) interactionType = 'whatsapp_message';
      if (channel === CommunicationChannel.TELEGRAM) interactionType = 'telegram_message';

      // 3. Create CustomerInteraction record
      await this.prisma.customerInteraction.create({
        data: {
          organisationId,
          leadId,
          userId: userId || null,
          interactionType,
          summary: `Outbound ${channel.toUpperCase()} Outreach`,
          details: {
            notes: summary.length > 500 ? summary.substring(0, 497) + '...' : summary,
            channel,
            direction: 'outbound',
          },
        },
      });
    } catch (err: any) {
      this.logger.error(`Failed to update CRM lead engagement for lead ${leadId}: ${err.message}`);
    }
  }
}
