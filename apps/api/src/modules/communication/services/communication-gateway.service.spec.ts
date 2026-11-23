import { Test, TestingModule } from '@nestjs/testing';
import { CommunicationGatewayService } from './communication-gateway.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { EmailChannelAdapter } from '../adapters/email.adapter';
import { WhatsAppChannelAdapter } from '../adapters/whatsapp.adapter';
import { TelegramChannelAdapter } from '../adapters/telegram.adapter';
import { CommunicationComplianceService } from './communication-compliance.service';
import {
  CommunicationChannel,
  MessageDeliveryStatus,
} from '@flowreach/shared';
import { BadRequestException } from '@nestjs/common';

describe('CommunicationGatewayService', () => {
  let service: CommunicationGatewayService;
  let complianceService: CommunicationComplianceService;
  let emailAdapter: EmailChannelAdapter;
  let whatsappAdapter: WhatsAppChannelAdapter;
  let telegramAdapter: TelegramChannelAdapter;

  const mockPrisma = {
    communicationConversation: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    communicationChannelAccount: {
      findFirst: jest.fn(),
    },
    communicationMessage: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    communicationMessageEvent: {
      create: jest.fn(),
    },
    lead: {
      update: jest.fn(),
    },
    customerInteraction: {
      create: jest.fn(),
    },
  };

  const mockEmailAdapter = {
    send: jest.fn(),
  };

  const mockWhatsAppAdapter = {
    send: jest.fn(),
  };

  const mockTelegramAdapter = {
    send: jest.fn(),
  };

  const mockComplianceService = {
    isSuppressed: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommunicationGatewayService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: EmailChannelAdapter, useValue: mockEmailAdapter },
        { provide: WhatsAppChannelAdapter, useValue: mockWhatsAppAdapter },
        { provide: TelegramChannelAdapter, useValue: mockTelegramAdapter },
        { provide: CommunicationComplianceService, useValue: mockComplianceService },
      ],
    }).compile();

    service = module.get<CommunicationGatewayService>(CommunicationGatewayService);
    complianceService = module.get<CommunicationComplianceService>(CommunicationComplianceService);
    emailAdapter = module.get<EmailChannelAdapter>(EmailChannelAdapter);
    whatsappAdapter = module.get<WhatsAppChannelAdapter>(WhatsAppChannelAdapter);
    telegramAdapter = module.get<TelegramChannelAdapter>(TelegramChannelAdapter);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should block message if recipient is suppressed', async () => {
    mockComplianceService.isSuppressed.mockResolvedValueOnce(true);

    await expect(
      service.sendMessage('org-1', 'user-1', {
        channel: CommunicationChannel.EMAIL,
        recipientAddress: 'blocked@company.com',
        bodyText: 'Hello',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should dispatch outbound email and log interaction timeline', async () => {
    mockComplianceService.isSuppressed.mockResolvedValueOnce(false);
    mockPrisma.communicationConversation.findFirst.mockResolvedValueOnce({
      id: 'conv-1',
      primaryChannel: 'email',
    });
    mockPrisma.communicationChannelAccount.findFirst.mockResolvedValueOnce({
      id: 'acc-1',
      senderIdentifier: 'outreach@flowreach.ai',
    });
    mockPrisma.communicationMessage.create.mockResolvedValueOnce({
      id: 'msg-1',
      status: 'queued',
      sentAt: new Date(),
    });
    mockEmailAdapter.send.mockResolvedValueOnce({
      success: true,
      providerMessageId: 'email-msg-123',
      status: MessageDeliveryStatus.SENT,
    });
    mockPrisma.communicationMessage.update.mockResolvedValueOnce({
      id: 'msg-1',
      status: 'sent',
      providerMessageId: 'email-msg-123',
    });
    mockPrisma.communicationMessageEvent.create.mockResolvedValueOnce({ id: 'evt-1' });
    mockPrisma.communicationConversation.update.mockResolvedValueOnce({ id: 'conv-1' });
    mockPrisma.lead.update.mockResolvedValueOnce({ id: 'lead-1' });
    mockPrisma.customerInteraction.create.mockResolvedValueOnce({ id: 'int-1' });

    const result = await service.sendMessage('org-1', 'user-1', {
      channel: CommunicationChannel.EMAIL,
      recipientAddress: 'ceo@target.com',
      subject: 'Inquiry',
      bodyText: 'Let us connect.',
      leadId: 'lead-1',
    });

    expect(result.status).toBe('sent');
    expect(mockEmailAdapter.send).toHaveBeenCalled();
    expect(mockPrisma.customerInteraction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          leadId: 'lead-1',
          interactionType: 'email',
        }),
      }),
    );
  });
});
