import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateOmnichannelConversationDto,
  SendConversationMessageDto,
  LinkChannelIdentityDto,
} from '../dto/support.dto';

@Injectable()
export class OmnichannelConversationService {
  private readonly logger = new Logger(OmnichannelConversationService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ==========================================
  // Channel Identity Resolution
  // ==========================================

  async linkChannelIdentity(organisationId: string, dto: LinkChannelIdentityDto) {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id: dto.customerId, organisationId },
    });

    if (!customer) {
      throw new NotFoundException(`Customer account ${dto.customerId} not found`);
    }

    return this.prisma.supportChannelIdentity.upsert({
      where: {
        organisationId_channel_channelIdentifier: {
          organisationId,
          channel: dto.channel,
          channelIdentifier: dto.channelIdentifier.toLowerCase().trim(),
        },
      },
      create: {
        organisationId,
        customerId: dto.customerId,
        channel: dto.channel,
        channelIdentifier: dto.channelIdentifier.toLowerCase().trim(),
        isVerified: dto.isVerified !== undefined ? dto.isVerified : false,
      },
      update: {
        customerId: dto.customerId,
        isVerified: dto.isVerified !== undefined ? dto.isVerified : false,
        linkedAt: new Date(),
      },
    });
  }

  async resolveCustomerByIdentifier(organisationId: string, channel: string, identifier: string) {
    const link = await this.prisma.supportChannelIdentity.findUnique({
      where: {
        organisationId_channel_channelIdentifier: {
          organisationId,
          channel,
          channelIdentifier: identifier.toLowerCase().trim(),
        },
      },
    });

    if (!link) return null;

    return this.prisma.customerAccount.findUnique({
      where: { id: link.customerId },
    });
  }

  // ==========================================
  // Unified Omnichannel Conversation Threads
  // ==========================================

  async getOrCreateConversation(organisationId: string, dto: CreateOmnichannelConversationDto) {
    if (dto.externalThreadId) {
      const existing = await this.prisma.supportConversation.findFirst({
        where: {
          organisationId,
          channel: dto.channel,
          externalThreadId: dto.externalThreadId,
        },
      });

      if (existing) {
        return existing;
      }
    }

    return this.prisma.supportConversation.create({
      data: {
        organisationId,
        channel: dto.channel,
        customerId: dto.customerId || null,
        ticketId: dto.ticketId || null,
        externalThreadId: dto.externalThreadId || null,
        status: 'open',
      },
    });
  }

  async listConversations(
    organisationId: string,
    filters?: { channel?: string; status?: string; customerId?: string },
  ) {
    const where: any = { organisationId };

    if (filters?.channel) where.channel = filters.channel;
    if (filters?.status) where.status = filters.status;
    if (filters?.customerId) where.customerId = filters.customerId;

    return this.prisma.supportConversation.findMany({
      where,
      orderBy: { lastMessageAt: 'desc' },
      take: 50,
      include: {
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  async getConversationMessages(organisationId: string, conversationId: string) {
    const conversation = await this.prisma.supportConversation.findFirst({
      where: { id: conversationId, organisationId },
    });

    if (!conversation) {
      throw new NotFoundException(`Conversation ${conversationId} not found`);
    }

    return this.prisma.supportConversationMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async sendMessage(organisationId: string, dto: SendConversationMessageDto, actorUserId?: string) {
    const conversation = await this.prisma.supportConversation.findFirst({
      where: { id: dto.conversationId, organisationId },
    });

    if (!conversation) {
      throw new NotFoundException(`Conversation ${dto.conversationId} not found`);
    }

    const message = await this.prisma.supportConversationMessage.create({
      data: {
        conversationId: dto.conversationId,
        senderType: dto.senderType || (actorUserId ? 'agent' : 'system'),
        senderId: actorUserId || null,
        senderName: dto.senderName || 'Support Agent',
        content: dto.content,
        isInternal: dto.isInternal || false,
        deliveryStatus: 'delivered',
        attachments: dto.attachments || [],
      },
    });

    // Update conversation snippet and timestamp
    await this.prisma.supportConversation.update({
      where: { id: dto.conversationId },
      data: {
        lastMessageSnippet: dto.content.substring(0, 120),
        lastMessageAt: new Date(),
        status: dto.senderType === 'customer' ? 'waiting_agent' : 'waiting_customer',
      },
    });

    return message;
  }
}
