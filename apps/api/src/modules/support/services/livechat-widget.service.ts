import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { OmnichannelConversationService } from './omnichannel-conversation.service';
import { TicketManagementService } from './ticket-management.service';
import { StartLivechatSessionDto } from '../dto/support.dto';
import { randomBytes } from 'crypto';

@Injectable()
export class LivechatWidgetService {
  private readonly logger = new Logger(LivechatWidgetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly omnichannelService: OmnichannelConversationService,
    private readonly ticketManagementService: TicketManagementService,
  ) {}

  /**
   * Start a live chat session for an embeddable website widget visitor
   */
  async startSession(
    organisationId: string,
    dto: StartLivechatSessionDto,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const sessionToken = `chat_${randomBytes(16).toString('hex')}`;

    // Create omnichannel conversation thread for this livechat
    const conversation = await this.omnichannelService.getOrCreateConversation(organisationId, {
      channel: 'livechat',
      externalThreadId: sessionToken,
    });

    const session = await this.prisma.supportLivechatSession.create({
      data: {
        organisationId,
        sessionToken,
        visitorName: dto.visitorName || 'Website Visitor',
        visitorEmail: dto.visitorEmail || null,
        pageUrl: dto.pageUrl || null,
        conversationId: conversation.id,
        visitorIp: meta?.ip || null,
        userAgent: meta?.userAgent || null,
        status: 'active',
      },
    });

    if (dto.initialMessage) {
      await this.omnichannelService.sendMessage(organisationId, {
        conversationId: conversation.id,
        content: dto.initialMessage,
        senderType: 'customer',
        senderName: dto.visitorName || 'Website Visitor',
      });
    }

    return {
      sessionToken: session.sessionToken,
      conversationId: conversation.id,
      visitorName: session.visitorName,
      status: session.status,
    };
  }

  /**
   * Post a visitor message into an ongoing livechat session
   */
  async sendVisitorMessage(sessionToken: string, content: string) {
    const session = await this.prisma.supportLivechatSession.findUnique({
      where: { sessionToken },
    });

    if (!session || session.status !== 'active' || !session.conversationId) {
      throw new NotFoundException('Active livechat session not found');
    }

    return this.omnichannelService.sendMessage(session.organisationId, {
      conversationId: session.conversationId,
      content,
      senderType: 'customer',
      senderName: session.visitorName || 'Website Visitor',
    });
  }

  /**
   * Get messages for a livechat session by token
   */
  async getSessionMessages(sessionToken: string) {
    const session = await this.prisma.supportLivechatSession.findUnique({
      where: { sessionToken },
    });

    if (!session || !session.conversationId) {
      throw new NotFoundException('Livechat session not found');
    }

    return this.omnichannelService.getConversationMessages(
      session.organisationId,
      session.conversationId,
    );
  }

  /**
   * End live chat session
   */
  async endSession(sessionToken: string) {
    const session = await this.prisma.supportLivechatSession.findUnique({
      where: { sessionToken },
    });

    if (!session) {
      throw new NotFoundException('Livechat session not found');
    }

    return this.prisma.supportLivechatSession.update({
      where: { sessionToken },
      data: {
        status: 'ended',
        endedAt: new Date(),
      },
    });
  }

  /**
   * Convert livechat into an escalated support ticket if agent is unavailable
   */
  async escalateSessionToTicket(sessionToken: string, subject: string, customerId?: string) {
    const session = await this.prisma.supportLivechatSession.findUnique({
      where: { sessionToken },
    });

    if (!session || !session.conversationId) {
      throw new NotFoundException('Livechat session not found');
    }

    const messages = await this.getSessionMessages(sessionToken);
    const transcript = messages
      .map((m) => `[${m.senderType.toUpperCase()} - ${m.createdAt.toISOString()}] ${m.content}`)
      .join('\n');

    // If no customerId provided, look up or use the first customer account in the org
    let targetCustomerId = customerId;
    if (!targetCustomerId) {
      const fallbackCustomer = await this.prisma.customerAccount.findFirst({
        where: { organisationId: session.organisationId },
      });
      if (fallbackCustomer) {
        targetCustomerId = fallbackCustomer.id;
      }
    }

    if (!targetCustomerId) {
      throw new BadRequestException('No valid customer account found to link escalated livechat ticket');
    }

    const ticket = await this.ticketManagementService.createTicket(session.organisationId, {
      customerId: targetCustomerId,
      subject: subject || `Livechat Transcript: ${session.visitorName || 'Visitor'}`,
      description: `Transcript from live chat session (${sessionToken}):\n\n${transcript}`,
      channel: 'livechat',
      category: 'technical_support',
      priority: 'high',
    });

    // Update session conversation ticketId
    await this.prisma.supportConversation.update({
      where: { id: session.conversationId },
      data: { ticketId: ticket.id },
    });

    return ticket;
  }
}
