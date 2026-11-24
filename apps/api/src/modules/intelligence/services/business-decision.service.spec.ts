import { Test, TestingModule } from '@nestjs/testing';
import { BusinessDecisionService } from './business-decision.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('BusinessDecisionService', () => {
  let service: BusinessDecisionService;

  const mockPrisma = {
    aiRecommendation: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
    aiRecommendationEvidence: {
      createMany: jest.fn(),
    },
    aiFeedbackRecord: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessDecisionService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<BusinessDecisionService>(BusinessDecisionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('decide', () => {
    it('should approve recommendation, update status and record feedback', async () => {
      mockPrisma.aiRecommendation.findFirst.mockResolvedValue({
        id: 'rec-1',
        organisationId: 'org-1',
        title: 'Accelerate Enterprise Outreach',
        recommendedAction: 'Schedule executive brief',
        status: 'pending',
        riskLevel: 'low',
      });

      mockPrisma.aiRecommendation.update.mockResolvedValue({
        id: 'rec-1',
        status: 'approved',
        approvedById: 'user-admin',
      });

      mockPrisma.aiFeedbackRecord.create.mockResolvedValue({ id: 'fb-1' });

      const result = await service.decide('org-1', 'rec-1', 'user-admin', 'approved', 'Strategic alignment confirmed');

      expect(result).toBeDefined();
      expect(result.status).toBe('approved');
      expect(mockPrisma.aiRecommendation.update).toHaveBeenCalled();
      expect(mockPrisma.aiFeedbackRecord.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException if recommendation does not exist', async () => {
      mockPrisma.aiRecommendation.findFirst.mockResolvedValue(null);

      await expect(
        service.decide('org-1', 'non-existent', 'user-admin', 'rejected'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
