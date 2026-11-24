import { Test, TestingModule } from '@nestjs/testing';
import { AiSupportHelpdeskService } from './ai-support-helpdesk.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { SUPPORT_AI_AUTONOMY_MODE, SUPPORT_AI_TONE } from '@flowreach/shared';

describe('AiSupportHelpdeskService', () => {
  let service: AiSupportHelpdeskService;

  const mockPrisma = {
    supportAiConfig: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      upsert: jest.fn(),
    },
    customerSupportTicket: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    customerKnowledgeArticle: {
      findMany: jest.fn(),
    },
    customerSupportComment: {
      create: jest.fn(),
    },
    supportTicketEvent: {
      create: jest.fn(),
    },
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue('test-api-key'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiSupportHelpdeskService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AiSupportHelpdeskService>(AiSupportHelpdeskService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('classifyTicket', () => {
    it('should classify server crash and outage as urgent technical support', async () => {
      const res = await service.classifyTicket({
        subject: 'API Gateway 500 server error outage',
        description: 'Our backend requests are crashing with 500 status code',
      });

      expect(res.category).toBe('technical_support');
      expect(res.priority).toBe('urgent');
      expect(res.suggestedTags).toContain('critical-incident');
    });

    it('should detect frustrated sentiment on angry/unacceptable keywords', async () => {
      const res = await service.classifyTicket({
        subject: 'This is completely unacceptable service',
        description: 'Our team is furious and this is broken immediately',
      });

      expect(res.sentiment).toBe('frustrated');
    });
  });

  describe('generateResponseDraft & Guardrails', () => {
    it('should flag human review if customer mentions restricted keywords (e.g. refund)', async () => {
      mockPrisma.supportAiConfig.findUnique.mockResolvedValue({
        organisationId: 'org-1',
        autonomyMode: SUPPORT_AI_AUTONOMY_MODE.MODE_B,
        responseTone: SUPPORT_AI_TONE.PROFESSIONAL,
        confidenceThreshold: 0.85,
        emergencyShutoff: false,
        restrictedKeywords: ['refund', 'password'],
      });

      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue({
        id: 't-1',
        subject: 'Demanding a financial refund',
        description: 'We need an immediate refund for service downtime',
        category: 'billing_enquiry',
        customer: { companyName: 'Test Corp' },
      });

      mockPrisma.customerKnowledgeArticle.findMany.mockResolvedValue([]);

      const draft = await service.generateResponseDraft('org-1', { ticketId: 't-1' });

      expect(draft.requiresHumanReview).toBe(true);
      expect(draft.reasonForReview).toContain('Restricted triggers detected');
    });

    it('should require human review when emergency shutoff is active', async () => {
      mockPrisma.supportAiConfig.findUnique.mockResolvedValue({
        organisationId: 'org-1',
        autonomyMode: SUPPORT_AI_AUTONOMY_MODE.MODE_C,
        responseTone: SUPPORT_AI_TONE.PROFESSIONAL,
        confidenceThreshold: 0.85,
        emergencyShutoff: true,
        restrictedKeywords: [],
      });

      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue({
        id: 't-2',
        subject: 'General navigation question',
        description: 'Where do I find the API token settings?',
        category: 'general_inquiry',
        customer: { companyName: 'Test Corp' },
      });

      mockPrisma.customerKnowledgeArticle.findMany.mockResolvedValue([]);

      const draft = await service.generateResponseDraft('org-1', { ticketId: 't-2' });

      expect(draft.requiresHumanReview).toBe(true);
      expect(draft.reasonForReview).toContain('Emergency AI shutoff is active');
    });
  });

  describe('setEmergencyShutoff', () => {
    it('should persist emergency shutoff state', async () => {
      mockPrisma.supportAiConfig.upsert.mockResolvedValue({
        organisationId: 'org-1',
        emergencyShutoff: true,
      });

      const res = await service.setEmergencyShutoff('org-1', true, 'Operator manual audit');
      expect(res.emergencyShutoff).toBe(true);
    });
  });
});
