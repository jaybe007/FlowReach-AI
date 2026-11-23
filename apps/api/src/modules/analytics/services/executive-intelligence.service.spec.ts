import { Test, TestingModule } from '@nestjs/testing';
import { ExecutiveIntelligenceService } from './executive-intelligence.service';
import { AnalyticsKpiRegistryService } from './analytics-kpi-registry.service';
import { SalesCrmAnalyticsService } from './sales-crm-analytics.service';
import { CustomerSuccessAnalyticsService } from './customer-success-analytics.service';
import { FinancialIntelligenceService } from './financial-intelligence.service';
import { AiOperationsAnalyticsService } from './ai-operations-analytics.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('ExecutiveIntelligenceService', () => {
  let service: ExecutiveIntelligenceService;

  const mockPrisma = {};

  const mockKpiRegistry = {
    ensureDefaultMetrics: jest.fn().mockResolvedValue(undefined),
    evaluateStatus: jest.fn().mockReturnValue('healthy'),
  };

  const mockSales = {
    getSalesCrmAnalytics: jest.fn().mockResolvedValue({
      winLossBreakdown: { winRate: 32.0, wonCount: 8, lostCount: 17 },
      salesVelocity: { averageCycleDays: 19 },
      conversionBySource: [{ totalLeads: 50 }],
    }),
  };

  const mockCs = {
    getCustomerSuccessAnalytics: jest.fn().mockResolvedValue({
      healthDistribution: { totalActive: 60, atRisk: 1, critical: 0 },
      supportTicketMetrics: { slaCompliancePercentage: 98.0 },
    }),
  };

  const mockFinancial = {
    getFinancialIntelligence: jest.fn()
      .mockResolvedValueOnce({
        // current
        confirmedRevenue: { totalRevenue: 120000, arr: 100000 },
        pipelineExposure: { weightedPipeline: 45000 },
      })
      .mockResolvedValueOnce({
        // prior
        confirmedRevenue: { totalRevenue: 100000, arr: 85000 },
        pipelineExposure: { weightedPipeline: 35000 },
      }),
  };

  const mockAiOperations = {
    getAiOperationsAnalytics: jest.fn().mockResolvedValue({
      executionBreakdown: { totalExecutions: 350, successRate: 99.1 },
      kpis: [{ currentValue: 99.1 }, { currentValue: 450000 }, { currentValue: 1.85 }],
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExecutiveIntelligenceService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AnalyticsKpiRegistryService, useValue: mockKpiRegistry },
        { provide: SalesCrmAnalyticsService, useValue: mockSales },
        { provide: CustomerSuccessAnalyticsService, useValue: mockCs },
        { provide: FinancialIntelligenceService, useValue: mockFinancial },
        { provide: AiOperationsAnalyticsService, useValue: mockAiOperations },
      ],
    }).compile();

    service = module.get<ExecutiveIntelligenceService>(ExecutiveIntelligenceService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getExecutiveSummary', () => {
    it('should generate cross-functional executive scorecard and grounded AI insights', async () => {
      const summary = await service.getExecutiveSummary('org-1');

      expect(mockKpiRegistry.ensureDefaultMetrics).toHaveBeenCalledWith('org-1');
      expect(summary.kpiCards.length).toBeGreaterThanOrEqual(4);

      // Revenue growth: from 100,000 to 120,000 -> +20% PoP
      const revCard = summary.kpiCards.find((c) => c.key === 'TOTAL_REVENUE');
      expect(revCard).toBeDefined();
      expect(revCard?.currentValue).toBe(120000);
      expect(revCard?.changePercentage).toBe(20);
      expect(revCard?.trend).toBe('up');

      // AI Decision Insight
      expect(summary.aiExecutiveInsight.headline).toContain('Executive Decision Intelligence');
      expect(summary.aiExecutiveInsight.confidence).toBeGreaterThan(90);
      expect(summary.aiExecutiveInsight.keyObservations.length).toBeGreaterThan(0);
      expect(summary.aiExecutiveInsight.strategicRecommendations.length).toBeGreaterThan(0);

      // Revenue Trend
      expect(summary.revenueTrend).toHaveLength(6);
    });
  });
});
