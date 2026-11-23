import { Test, TestingModule } from '@nestjs/testing';
import { CommunicationReplyService } from './communication-reply.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { CommunicationComplianceService } from './communication-compliance.service';
import {
  CommunicationChannel,
  ReplyClassification,
} from '@flowreach/shared';

describe('CommunicationReplyService', () => {
  let service: CommunicationReplyService;
  let complianceService: CommunicationComplianceService;

  const mockPrisma = {
    communicationConversation: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    communicationMessage: {
      create: jest.fn(),
    },
    communicationCampaignLead: {
      updateMany: jest.fn(),
    },
    lead: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    customerInteraction: {
      create: jest.fn(),
    },
  };

  const mockConfigService = {
    get: jest.fn((key: string, defaultVal: any) => defaultVal),
  };

  const mockComplianceService = {
    isOptOutMessage: jest.fn(),
    addSuppression: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommunicationReplyService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: CommunicationComplianceService, useValue: mockComplianceService },
      ],
    }).compile();

    service = module.get<CommunicationReplyService>(CommunicationReplyService);
    complianceService = module.get<CommunicationComplianceService>(CommunicationComplianceService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should classify meeting requests correctly using rule fallback', async () => {
    const intent = await service.classifyReplyIntent('Can we schedule a 15-minute zoom call next week?');
    expect(intent).toBe(ReplyClassification.REQUESTING_MEETING);
  });

  it('should classify pricing and quotation queries correctly', async () => {
    const intent = await service.classifyReplyIntent('What is your pricing or quotation for 5 team members?');
    expect(intent).toBe(ReplyClassification.REQUESTING_QUOTATION);
  });

  it('should classify opt-out and suppress contact', async () => {
    mockComplianceService.isOptOutMessage.mockReturnValueOnce(true);

    const intent = await service.classifyReplyIntent('STOP. Please remove me.');
    expect(intent).toBe(ReplyClassification.UNSUBSCRIBE);
  });

  it('should process inbound reply and halt campaign sequence', async () => {
    mockPrisma.lead.findFirst.mockResolvedValueOnce({
      id: 'lead-1',
      businessName: 'Innovate Medical',
      businessEmail: 'dr.smith@innovatemed.com',
    });
    mockPrisma.communicationConversation.findFirst.mockResolvedValueOnce(null);
    mockPrisma.communicationConversation.create.mockResolvedValueOnce({
      id: 'conv-1',
    });
    mockPrisma.communicationMessage.create.mockResolvedValueOnce({
      id: 'msg-in-1',
      replyClassification: ReplyClassification.REQUESTING_MEETING,
    });
    mockPrisma.communicationCampaignLead.updateMany.mockResolvedValueOnce({ count: 1 });
    mockPrisma.lead.update.mockResolvedValueOnce({ id: 'lead-1' });
    mockPrisma.customerInteraction.create.mockResolvedValueOnce({ id: 'int-1' });

    const result = await service.handleInboundReply({
      organisationId: 'org-1',
      channel: CommunicationChannel.EMAIL,
      fromAddress: 'dr.smith@innovatemed.com',
      text: 'Yes, let us talk on Tuesday afternoon.',
    });

    expect(result.id).toBe('msg-in-1');
    expect(mockPrisma.communicationCampaignLead.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ leadId: 'lead-1' }),
        data: { status: 'replied' },
      }),
    );
  });
});
