import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CommunicationChannel,
  MessageDirection,
  MessageDeliveryStatus,
  ReplyClassification,
  ConversationStatus,
} from '@flowreach/shared';
import { CommunicationComplianceService } from './communication-compliance.service';

export interface IInboundMessagePayload {
  organisationId: string;
  channel: CommunicationChannel;
  fromAddress: string;
  toAddress?: string;
  providerMessageId?: string;
  subject?: string;
  text: string;
  rawPayload?: any;
}

@Injectable()
export class CommunicationReplyService {
  private readonly logger = new Logger(CommunicationReplyService.name);
  private readonly openaiApiKey: string;
  private readonly openaiModel: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly complianceService: CommunicationComplianceService,
  ) {
    this.openaiApiKey = this.configService.get<string>('OPENAI_API_KEY', '');
    this.openaiModel = this.configService.get<string>('OPENAI_MODEL', 'gpt-4o-mini');
  }

  /**
   * Process inbound customer/lead reply across any channel
   */
  async handleInboundReply(payload: IInboundMessagePayload) {
    const {
      organisationId,
      channel,
      fromAddress,
      toAddress,
      providerMessageId,
      subject,
      text,
      rawPayload,
    } = payload;

    this.logger.log(
      `Processing inbound ${channel} message from ${fromAddress} in org ${organisationId}`,
    );

    // 1. Match or locate CRM Lead
    const lead = await this.matchLead(organisationId, fromAddress);

    // 2. Classify reply intent
    const classification = await this.classifyReplyIntent(text);

    // 3. Resolve or create Conversation thread
    let conversation = await this.prisma.communicationConversation.findFirst({
      where: {
        organisationId,
        channelSessionId: fromAddress,
      },
    });

    if (!conversation) {
      conversation = await this.prisma.communicationConversation.create({
        data: {
          organisationId,
          leadId: lead?.id || null,
          primaryChannel: channel,
          channelSessionId: fromAddress,
          status: ConversationStatus.WAITING_TEAM,
          lastMessageAt: new Date(),
          lastMessagePreview: text.slice(0, 100),
          lastReplyClassification: classification,
          unreadCount: 1,
        },
      });
    } else {
      await this.prisma.communicationConversation.update({
        where: { id: conversation.id },
        data: {
          leadId: conversation.leadId || lead?.id || null,
          lastMessageAt: new Date(),
          lastMessagePreview: text.slice(0, 100),
          lastReplyClassification: classification,
          status: ConversationStatus.WAITING_TEAM,
          unreadCount: { increment: 1 },
        },
      });
    }

    // 4. Store inbound message record
    const message = await this.prisma.communicationMessage.create({
      data: {
        organisationId,
        conversationId: conversation.id,
        leadId: lead?.id || null,
        channel,
        direction: MessageDirection.INBOUND,
        senderIdentifier: fromAddress,
        recipientIdentifier: toAddress || 'FlowReach AI',
        subject: subject || null,
        contentText: text,
        providerMessageId: providerMessageId || null,
        status: MessageDeliveryStatus.DELIVERED,
        replyClassification: classification,
      },
    });

    // 5. Handle compliance / opt-out
    if (
      classification === ReplyClassification.UNSUBSCRIBE ||
      this.complianceService.isOptOutMessage(text)
    ) {
      await this.complianceService.addSuppression(organisationId, {
        channel,
        targetAddress: fromAddress,
        reason: 'Customer requested opt-out in message response',
        source: 'inbound_ai_classifier',
      });
    }

    // 6. Halt active campaign sequences upon customer response
    if (lead) {
      await this.haltCampaignSequenceOnReply(
        lead.id,
        classification === ReplyClassification.UNSUBSCRIBE ? 'unsubscribed' : 'replied',
      );

      // 7. Update Lead CRM record and customer interaction timeline
      await this.updateLeadOnInbound(organisationId, lead.id, channel, text, classification);
    }

    return message;
  }

  /**
   * Classify inbound reply into one of 11 intent classes
   */
  async classifyReplyIntent(text: string): Promise<ReplyClassification> {
    if (!text || text.trim().length === 0) {
      return ReplyClassification.UNKNOWN;
    }

    // Fast check for compliance / opt-out
    if (this.complianceService.isOptOutMessage(text)) {
      return ReplyClassification.UNSUBSCRIBE;
    }

    // Fast check for out of office
    const lower = text.toLowerCase();
    if (
      lower.includes('out of the office') ||
      lower.includes('out of office') ||
      lower.includes('auto-reply') ||
      lower.includes('automatic reply') ||
      lower.includes('on annual leave')
    ) {
      return ReplyClassification.OUT_OF_OFFICE;
    }

    // If OpenAI is available, classify with LLM
    if (this.openaiApiKey && !this.openaiApiKey.startsWith('mock-')) {
      try {
        const prompt = `
Classify the following inbound prospect message into exactly ONE of these 11 intents:
- interested
- not_interested
- requesting_more_info
- requesting_quotation
- requesting_meeting
- negotiating
- follow_up_required
- out_of_office
- complaint
- unsubscribe
- unknown

Message: "${text}"

Respond with JSON: { "intent": "<exact_intent_string>" }
`;
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.openaiApiKey}`,
          },
          body: JSON.stringify({
            model: this.openaiModel,
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: 'json_object' },
            temperature: 0.1,
          }),
        });

        const json = (await res.json()) as any;
        const parsed = JSON.parse(json.choices[0].message.content);
        const intent = parsed.intent?.toLowerCase();

        const validIntents = Object.values(ReplyClassification);
        if (validIntents.includes(intent)) {
          return intent as ReplyClassification;
        }
      } catch (err: any) {
        this.logger.warn(`OpenAI reply classification failed: ${err.message}. Using rule fallback.`);
      }
    }

    // Rule-based classification fallback
    if (lower.includes('call me') || lower.includes('meet') || lower.includes('zoom') || lower.includes('calendar') || lower.includes('schedule')) {
      return ReplyClassification.REQUESTING_MEETING;
    }
    if (lower.includes('price') || lower.includes('quote') || lower.includes('cost') || lower.includes('pricing') || lower.includes('rate')) {
      return ReplyClassification.REQUESTING_QUOTATION;
    }
    if (lower.includes('send more') || lower.includes('tell me more') || lower.includes('details') || lower.includes('deck') || lower.includes('brochure')) {
      return ReplyClassification.REQUESTING_MORE_INFO;
    }
    if (lower.includes('interested') || lower.includes('sounds good') || lower.includes('let us talk') || lower.includes('lets talk')) {
      return ReplyClassification.INTERESTED;
    }
    if (lower.includes('not interested') || lower.includes('no thanks') || lower.includes('no need') || lower.includes('do not need')) {
      return ReplyClassification.NOT_INTERESTED;
    }
    if (lower.includes('stop') || lower.includes('unsubscribe') || lower.includes('remove')) {
      return ReplyClassification.UNSUBSCRIBE;
    }

    return ReplyClassification.FOLLOW_UP_REQUIRED;
  }

  /**
   * Find Lead matching incoming phone, email or identifier
   */
  private async matchLead(organisationId: string, fromAddress: string) {
    const cleanAddress = fromAddress.trim().toLowerCase();

    // 1. Try matching by email
    if (cleanAddress.includes('@')) {
      const leadByEmail = await this.prisma.lead.findFirst({
        where: {
          organisationId,
          businessEmail: { equals: cleanAddress, mode: 'insensitive' },
        },
        include: { contacts: true },
      });
      if (leadByEmail) return leadByEmail;
    }

    // 2. Try matching by phone
    const digitsOnly = fromAddress.replace(/\D/g, '');
    if (digitsOnly.length >= 7) {
      const leadByPhone = await this.prisma.lead.findFirst({
        where: {
          organisationId,
          businessPhone: { contains: digitsOnly.slice(-8) },
        },
        include: { contacts: true },
      });
      if (leadByPhone) return leadByPhone;
    }

    return null;
  }

  /**
   * Halt active sequence execution for lead once they reply
   */
  private async haltCampaignSequenceOnReply(
    leadId: string,
    status: 'replied' | 'unsubscribed',
  ) {
    await this.prisma.communicationCampaignLead.updateMany({
      where: {
        leadId,
        status: { in: ['enrolled', 'in_progress'] },
      },
      data: {
        status,
      },
    });

    this.logger.log(`Halted campaign sequence for lead ${leadId} with status '${status}'`);
  }

  /**
   * Update CRM Lead record and append to interaction timeline
   */
  private async updateLeadOnInbound(
    organisationId: string,
    leadId: string,
    channel: CommunicationChannel,
    text: string,
    classification: ReplyClassification,
  ) {
    try {
      await this.prisma.lead.update({
        where: { id: leadId },
        data: {
          lastInteractionAt: new Date(),
        },
      });

      let interactionType = 'email';
      if (channel === CommunicationChannel.WHATSAPP) interactionType = 'whatsapp_message';
      if (channel === CommunicationChannel.TELEGRAM) interactionType = 'telegram_message';

      await this.prisma.customerInteraction.create({
        data: {
          organisationId,
          leadId,
          interactionType,
          summary: `Inbound ${channel.toUpperCase()} (${classification})`,
          details: {
            notes: text.length > 500 ? text.substring(0, 497) + '...' : text,
            channel,
            classification,
            direction: 'inbound',
          },
        },
      });
    } catch (err: any) {
      this.logger.error(`Error updating CRM lead on inbound reply: ${err.message}`);
    }
  }
}
