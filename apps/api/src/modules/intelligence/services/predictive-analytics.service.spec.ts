import { Test, TestingModule } from '@nestjs/testing';
import { PredictiveAnalyticsService } from './predictive-analytics.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('PredictiveAnalyticsService', () => {
  let service: PredictiveAnalyticsService;

  const mockPrisma = {
    lead: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    salesOpportunity: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    saasSubscription: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    aiPredictionRecord: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PredictiveAnalyticsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PredictiveAnalyticsService>(PredictiveAnalyticsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('predictLeadConversion', () => {
    it('should calculate conversion probability score and factor attribution for a lead', async () => {
      mockPrisma.lead.findFirst.mockResolvedValue({
        id: 'lead-1',
        organisationId: 'org-1',
        businessName: 'Acme Enterprises',
        pipelineStage: 'QUALIFIED',
        leadScore: 85,
        source: 'telegram',
        businessEmail: 'info@acme.com',
        businessPhone: '+1234567890',
        contactName: 'Jane Doe',
        createdAt: new Date(),
        stage: { id: 'st-1', name: 'Qualified' },
        pipeline: { id: 'pip-1', name: 'Inbound' },
      });

      mockPrisma.aiPredictionRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'pred-1', ...data, createdAt: new Date() }),
      );

      const result = await service.predictLeadConversion('org-1', 'lead-1');

      expect(result).toBeDefined();
      expect(result.targetEntityId).toBe('lead-1');
      expect(result.probabilityScore).toBeGreaterThan(0);
      expect(result.probabilityScore).toBeLessThanOrEqual(1);
      expect(result.contributingFactors.length).toBeGreaterThan(0);
      expect(mockPrisma.aiPredictionRecord.create).toHaveBeenCalled();
    });
  });

  describe('predictDealWinProbability', () => {
    it('should compute win probability and risk factors for an opportunity', async () => {
      mockPrisma.salesOpportunity.findFirst.mockResolvedValue({
        id: 'opp-1',
        organisationId: 'org-1',
        title: 'Enterprise Platform Deal',
        estimatedValue: 75000,
        winProbability: 60,
        stage: { id: 'st-1', name: 'Negotiation', winProbability: 70, isWon: false, isLost: false },
        lead: { id: 'ld-1', businessName: 'Tech Corp' },
      });

      mockPrisma.aiPredictionRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'pred-2', ...data, createdAt: new Date() }),
      );

      const result = await service.predictDealWinProbability('org-1', 'opp-1');

      expect(result).toBeDefined();
      expect(result.targetEntityId).toBe('opp-1');
      expect(result.probabilityScore).toBeGreaterThan(0);
      expect(result.probabilityScore).toBeLessThanOrEqual(1);
      expect(mockPrisma.aiPredictionRecord.create).toHaveBeenCalled();
    });
  });

  describe('predictChurnRisk', () => {
    it('should evaluate churn risk tier across active subscriptions', async () => {
      mockPrisma.saasSubscription.findMany.mockResolvedValue([
        {
          id: 'sub-1',
          organisationId: 'org-1',
          status: 'past_due',
          lastPaymentStatus: 'failed',
          currentPeriodEnd: new Date(Date.now() + 15 * 86400000),
          cancelAtPeriodEnd: true,
        },
      ]);

      mockPrisma.aiPredictionRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'pred-3', ...data, createdAt: new Date() }),
      );

      const results = await service.predictChurnRisk('org-1');

      expect(results).toHaveLength(1);
      expect(results[0].targetEntityId).toBe('sub-1');
      expect(results[0].probabilityScore).toBeGreaterThanOrEqual(0.5);
      expect(results[0].contributingFactors.length).toBeGreaterThan(0);
      expect(mockPrisma.aiPredictionRecord.create).toHaveBeenCalled();
    });
  });
});
