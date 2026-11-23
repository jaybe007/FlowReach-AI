import { Test, TestingModule } from '@nestjs/testing';
import { CustomerRetentionService } from './customer-retention.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('CustomerRetentionService', () => {
  let service: CustomerRetentionService;

  const mockPrisma = {
    customerAccount: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    customerRetentionAssessment: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerRetentionService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CustomerRetentionService>(CustomerRetentionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('classifyChurnRisk', () => {
    it('should classify churn risk scores accurately', () => {
      expect(service.classifyChurnRisk(85)).toBe('critical');
      expect(service.classifyChurnRisk(76)).toBe('critical');
      expect(service.classifyChurnRisk(65)).toBe('high');
      expect(service.classifyChurnRisk(51)).toBe('high');
      expect(service.classifyChurnRisk(45)).toBe('moderate');
      expect(service.classifyChurnRisk(26)).toBe('moderate');
      expect(service.classifyChurnRisk(20)).toBe('low');
      expect(service.classifyChurnRisk(0)).toBe('low');
    });
  });

  describe('assessChurnRisk', () => {
    it('should identify high churn risk and formulate intervention playbook when critical signals exist', async () => {
      mockPrisma.customerAccount.findFirst.mockResolvedValue({
        id: 'cust-risk-1',
        healthScore: 35,
        contractRenewalDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days away
        supportTickets: [{ priority: 'urgent', status: 'open' }],
        feedbackResponses: [{ sentiment: 'negative' }],
        onboardingRecords: [{ status: 'blocked', currentStageIndex: 3 }],
      });

      mockPrisma.customerRetentionAssessment.create.mockImplementation(({ data }) => ({
        id: 'ass-1',
        ...data,
      }));

      mockPrisma.customerAccount.update.mockResolvedValue({});

      const assessment = await service.assessChurnRisk('org-1', 'cust-risk-1');

      expect(assessment.id).toBe('ass-1');
      expect(assessment.churnRiskScore).toBeGreaterThanOrEqual(70);
      expect((assessment.riskFactors as any[]).length).toBeGreaterThanOrEqual(3);
      expect((assessment.recommendedInterventions as any[]).length).toBeGreaterThan(0);
      expect(mockPrisma.customerAccount.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'cust-risk-1' },
          data: expect.objectContaining({
            customerStatus: expect.stringMatching(/at_risk|needs_attention/),
          }),
        }),
      );
    });

    it('should throw NotFoundException if customer does not exist in org', async () => {
      mockPrisma.customerAccount.findFirst.mockResolvedValue(null);

      await expect(
        service.assessChurnRisk('org-1', 'nonexistent-cust'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateAssessmentStatus', () => {
    it('should update intervention status to mitigated', async () => {
      mockPrisma.customerRetentionAssessment.findFirst.mockResolvedValue({
        id: 'ass-1',
        customerId: 'cust-1',
      });
      mockPrisma.customerRetentionAssessment.update.mockResolvedValue({
        id: 'ass-1',
        status: 'mitigated',
      });

      const updated = await service.updateAssessmentStatus('org-1', 'ass-1', 'mitigated');

      expect(updated.status).toBe('mitigated');
      expect(mockPrisma.customerRetentionAssessment.update).toHaveBeenCalledWith({
        where: { id: 'ass-1' },
        data: { status: 'mitigated' },
      });
    });
  });
});
