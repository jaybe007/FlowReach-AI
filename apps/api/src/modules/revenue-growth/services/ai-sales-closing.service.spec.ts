import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AiSalesClosingService } from './ai-sales-closing.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('AiSalesClosingService', () => {
  let service: AiSalesClosingService;

  const mockPrisma = {
    salesOpportunity: {
      findFirst: jest.fn(),
    },
    aiSalesClosingAnalysis: {
      create: jest.fn(),
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiSalesClosingService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AiSalesClosingService>(AiSalesClosingService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('analyzeOpportunity', () => {
    it('should generate closing strategy and draft-only follow-up message with safety guardrails', async () => {
      mockPrisma.salesOpportunity.findFirst.mockResolvedValue({
        id: 'opp-1',
        name: 'Enterprise Cloud Migration',
        estimatedValue: 85000,
        organisationId: 'org-1',
        lead: { contactName: 'Sarah Connor' },
        stage: { winProbability: 70 },
      });

      mockPrisma.aiSalesClosingAnalysis.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'analysis-1',
          ...data,
          analyzedAt: new Date(),
        }),
      );

      const result = await service.analyzeOpportunity('org-1', 'opp-1');

      expect(result).toBeDefined();
      expect(result.opportunityId).toBe('opp-1');
      expect(result.buyingSignals.length).toBeGreaterThan(0);
      expect(result.detectedObjections.length).toBeGreaterThan(0);
      expect(result.draftFollowUpMessage).toContain('Sarah Connor');
      expect(result.draftFollowUpMessage).toContain('FlowReach AI');
      expect(result.closingReadinessScore).toBeGreaterThanOrEqual(50);
      expect(result.riskOfLoss).toBe('low');
      expect(mockPrisma.aiSalesClosingAnalysis.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException if opportunity does not exist', async () => {
      mockPrisma.salesOpportunity.findFirst.mockResolvedValue(null);

      await expect(service.analyzeOpportunity('org-1', 'opp-missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
