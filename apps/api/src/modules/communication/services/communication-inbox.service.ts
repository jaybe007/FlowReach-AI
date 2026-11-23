import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  ConversationStatus,
  MessageDirection,
  MessageDeliveryStatus,
} from '@flowreach/shared';
import {
  QueryInboxDto,
  UpdateConversationStatusDto,
  CreateInternalNoteDto,
} from '../dto/communication.dto';

@Injectable()
export class CommunicationInboxService {
  private readonly logger = new Logger(CommunicationInboxService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * List unified inbox conversations with filtering and pagination
   */
  async getConversations(organisationId: string, query: QueryInboxDto) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = query.limit && query.limit > 0 ? Math.min(query.limit, 100) : 30;
    const skip = (page - 1) * limit;

    const where: any = {
      organisationId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.channel ? { primaryChannel: query.channel } : {}),
      ...(query.assignedToUserId ? { assignedUserId: query.assignedToUserId } : {}),
    };

    if (query.search) {
      where.OR = [
        { channelSessionId: { contains: query.search, mode: 'insensitive' } },
        { lastMessagePreview: { contains: query.search, mode: 'insensitive' } },
        {
          lead: {
            OR: [
              { businessName: { contains: query.search, mode: 'insensitive' } },
              { businessEmail: { contains: query.search, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    const [total, conversations] = await Promise.all([
      this.prisma.communicationConversation.count({ where }),
      this.prisma.communicationConversation.findMany({
        where,
        orderBy: { lastMessageAt: 'desc' },
        skip,
        take: limit,
        include: {
          lead: {
            select: {
              id: true,
              businessName: true,
              leadScore: true,
              stageId: true,
              industry: true,
              city: true,
              countryCode: true,
            },
          },
          messages: {
            orderBy: { sentAt: 'desc' },
            take: 1,
            select: {
              id: true,
              direction: true,
              channel: true,
              contentText: true,
              status: true,
              replyClassification: true,
              sentAt: true,
            },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: conversations.map((conv) => ({
        ...conv,
        latestMessage: conv.messages[0] || null,
      })),
    };
  }

  /**
   * Get single conversation details with full message history and lead context
   */
  async getConversationDetails(organisationId: string, conversationId: string) {
    const conversation = await this.prisma.communicationConversation.findFirst({
      where: {
        id: conversationId,
        organisationId,
      },
      include: {
        lead: {
          include: {
            contacts: true,
            stage: true,
          },
        },
        messages: {
          orderBy: { sentAt: 'asc' },
          include: {
            events: {
              orderBy: { timestamp: 'asc' },
            },
          },
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException(`Conversation with ID ${conversationId} not found`);
    }

    // Reset unread count upon viewing
    if (conversation.unreadCount > 0) {
      await this.prisma.communicationConversation.update({
        where: { id: conversationId },
        data: { unreadCount: 0 },
      });
    }

    return conversation;
  }

  /**
   * Update conversation status and assignment
   */
  async updateConversationStatus(
    organisationId: string,
    conversationId: string,
    dto: UpdateConversationStatusDto,
  ) {
    const exists = await this.prisma.communicationConversation.findFirst({
      where: { id: conversationId, organisationId },
    });

    if (!exists) {
      throw new NotFoundException(`Conversation ${conversationId} not found`);
    }

    return this.prisma.communicationConversation.update({
      where: { id: conversationId },
      data: {
        status: dto.status,
        ...(dto.assignedToUserId !== undefined
          ? { assignedUserId: dto.assignedToUserId }
          : {}),
      },
    });
  }

  /**
   * Add internal collaboration note to conversation thread
   */
  async addInternalNote(
    organisationId: string,
    conversationId: string,
    userId: string,
    dto: CreateInternalNoteDto,
  ) {
    const conversation = await this.prisma.communicationConversation.findFirst({
      where: { id: conversationId, organisationId },
    });

    if (!conversation) {
      throw new NotFoundException(`Conversation ${conversationId} not found`);
    }

    const note = await this.prisma.communicationMessage.create({
      data: {
        organisationId,
        conversationId,
        leadId: conversation.leadId,
        channel: conversation.primaryChannel,
        direction: MessageDirection.INTERNAL_NOTE,
        senderIdentifier: userId,
        recipientIdentifier: conversation.channelSessionId,
        contentText: dto.noteText,
        status: MessageDeliveryStatus.SENT,
      },
    });

    await this.prisma.communicationConversation.update({
      where: { id: conversationId },
      data: {
        lastMessageAt: new Date(),
        lastMessagePreview: dto.noteText.slice(0, 100),
      },
    });

    return note;
  }
}
