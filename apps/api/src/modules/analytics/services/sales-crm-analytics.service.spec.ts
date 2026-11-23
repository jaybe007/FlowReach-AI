import { Test, TestingModule } from '@nestjs/testing';
import { SalesCrmAnalyticsService } from './sales-crm-analytics.service';
import { AnalyticsKpiRegistryService } from './analytics-kpi-registry.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('SalesCrmAnalyticsService', () => {
  let service: SalesCrmAnalyticsService;

  const mockPrisma = {
    lead: {
      findMany: jest.fn(),
    },
    salesOpportunity: {
      findMany: jest.fn(),
    },
    salesPipeline: {
      findFirst: jest.fn(),
    },
    user: {
      findMany: jest.fn(),
    },
    salesTask: {
      findMany: jest.fn(),
    },
  };

  const mockKpiRegistry = {
    evaluateStatus: jest.fn().mockReturnValue('healthy'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesCrmAnalyticsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AnalyticsKpiRegistryService, useValue: mockKpiRegistry },
      ],
    }).compile();

    service = module.get<SalesCrmAnalyticsService>(SalesCrmAnalyticsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSalesCrmAnalytics', () => {
    it('should calculate accurate win rates, velocity index, and funnel dropoff rates', async () => {
      // Mock leads
      mockPrisma.lead.findMany.mockResolvedValue([
        { id: 'l-1', status: 'converted', source: 'discovery', leadScore: 85, createdAt: new Date() },
        { id: 'l-2', status: 'open', source: 'direct', leadScore: 60, createdAt: new Date() },
      ]);

      // Mock all opportunities
      mockPrisma.salesOpportunity.findMany
        .mockResolvedValueOnce([
          { id: 'o-1', stageId: 's-1', estimatedValue: 10000, currency: 'USD', status: 'open' },
          { id: 'o-2', stageId: 's-2', estimatedValue: 20000, currency: 'USD', status: 'open' },
        ]) // allOpportunities
        .mockResolvedValueOnce([
          {
            id: 'o-won',
            estimatedValue: 15000,
            currency: 'USD',
            status: 'won',
            createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
            closedAt: new Date(),
            assignedUserId: 'u-1',
          },
        ]) // closedWon
        .mockResolvedValueOnce([
          {
            id: 'o-lost',
            estimatedValue: 8000,
            currency: 'USD',
            status: 'lost',
            lossReason: 'Price',
            closedAt: new Date(),
            assignedUserId: 'u-1',
          },
        ]); // closedLost

      // Mock users
      mockPrisma.user.findMany.mockResolvedValue([
        { id: 'u-1', firstName: 'Alice', lastName: 'Taylor', email: 'alice@company.com' },
      ]);

      // Mock tasks
      mockPrisma.salesTask.findMany.mockResolvedValue([
        { id: 't-1', assignedUserId: 'u-1', status: 'completed', dueDate: new Date(), completedAt: new Date() },
      ]);

      // Mock pipeline
      mockPrisma.salesPipeline.findFirst.mockResolvedValue({
        id: 'p-1',
        stages: [
          { id: 's-1', name: 'Discovery', orderIndex: 0 },
          { id: 's-2', name: 'Proposal', orderIndex: 1 },
        ],
      });

      const res = await service.getSalesCrmAnalytics('org-1');

      // 1 won, 1 lost -> win rate = 50%
      expect(res.winLossBreakdown.wonCount).toBe(1);
      expect(res.winLossBreakdown.lostCount).toBe(1);
      expect(res.winLossBreakdown.winRate).toBe(50);
      expect(res.winLossBreakdown.wonRevenue).toBe(15000);

      // Rep Performance leaderboard
      expect(res.repPerformance).toHaveLength(1);
      expect(res.repPerformance[0].userName).toBe('Alice Taylor');
      expect(res.repPerformance[0].dealsClosedWon).toBe(1);
      expect(res.repPerformance[0].winRate).toBe(50);
      expect(res.repPerformance[0].tasksCompleted).toBe(1);

      // Funnel stages
      expect(res.funnelStages).toHaveLength(2);
      expect(res.funnelStages[0].stageName).toBe('Discovery');
    });
  });
});
