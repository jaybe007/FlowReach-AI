import { Test, TestingModule } from '@nestjs/testing';
import { OmnichannelConversationService } from './omnichannel-conversation.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('OmnichannelConversationService', () => {
  let service: OmnichannelConversationService;

  const mockPrisma = {
    customerAccount: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
    },
    supportChannelIdentity: {
      upsert: jest.fn(),
      findUnique: jest.fn(),
    },
    supportConversation: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    supportConversationMessage: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OmnichannelConversationService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<OmnichannelConversationService>(OmnichannelConversationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('linkChannelIdentity', () => {
    it('should throw NotFoundException if customer does not exist', async () => {
      mockPrisma.customerAccount.findFirst.mockResolvedValue(null);

      await expect(
        service.linkChannelIdentity('org-1', {
          customerId: 'cust-unknown',
          channel: 'whatsapp',
          channelIdentifier: '+1234567890',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should upsert channel identity mapping successfully', async () => {
      mockPrisma.customerAccount.findFirst.mockResolvedValue({ id: 'c-1' });
      mockPrisma.supportChannelIdentity.upsert.mockResolvedValue({
        id: 'ident-1',
        channel: 'whatsapp',
        channelIdentifier: '+1234567890',
      });

      const res = await service.linkChannelIdentity('org-1', {
        customerId: 'c-1',
        channel: 'whatsapp',
        channelIdentifier: '+1234567890',
      });

      expect(res.channel).toBe('whatsapp');
    });
  });

  describe('sendMessage', () => {
    it('should create message and update conversation lastMessage snippet', async () => {
      mockPrisma.supportConversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockPrisma.supportConversationMessage.create.mockResolvedValue({
        id: 'msg-1',
        content: 'Test message snippet',
      });
      mockPrisma.supportConversation.update.mockResolvedValue({});

      const msg = await service.sendMessage(
        'org-1',
        {
          conversationId: 'conv-1',
          content: 'Test message snippet',
          senderType: 'agent',
        },
        'user-1',
      );

      expect(msg.content).toBe('Test message snippet');
      expect(mockPrisma.supportConversation.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'conv-1' },
          data: expect.objectContaining({
            lastMessageSnippet: 'Test message snippet',
          }),
        }),
      );
    });
  });
});
