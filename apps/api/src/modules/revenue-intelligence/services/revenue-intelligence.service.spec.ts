import { RevenueIntelligenceService } from './revenue-intelligence.service';

describe('RevenueIntelligenceService', () => {
  const createMockPrisma = () => ({
    saasSubscription: { findMany: jest.fn().mockResolvedValue([]) },
    saasSubscriptionHistory: { findMany: jest.fn().mockResolvedValue([]) },
    saasInvoice: { findMany: jest.fn().mockResolvedValue([]) },
    paymentRefund: { findMany: jest.fn().mockResolvedValue([]) },
    saasOperatingCost: { findMany: jest.fn().mockResolvedValue([]) },
    enterpriseLicence: { count: jest.fn().mockResolvedValue(0) },
    creditNote: { findMany: jest.fn().mockResolvedValue([]) },
    revenueDailySnapshot: { upsert: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
  });

  it('computes normalized MRR/ARR, ARPA, LTV, NRR/GRR & gross margin across mixed cycles with BigInt JSON serialization', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.saasSubscription.findMany.mockResolvedValue([
      { organisationId: 'org-1', status: 'active', billingCycle: 'monthly', currentPrice: 100 },
      { organisationId: 'org-2', status: 'active', billingCycle: 'quarterly', currentPrice: 300 },
      { organisationId: 'org-3', status: 'active', billingCycle: 'annual', currentPrice: 1200 },
      { organisationId: 'org-4', status: 'trial', billingCycle: 'monthly', currentPrice: 99 },
    ]);
    mockPrisma.saasSubscriptionHistory.findMany.mockResolvedValue([
      {
        action: 'upgraded',
        proratedAmount: 50,
        subscription: { currency: 'USD', currentPrice: 100, billingCycle: 'monthly' },
      },
      {
        action: 'cancelled',
        proratedAmount: 0,
        subscription: { currency: 'USD', currentPrice: 20, billingCycle: 'monthly' },
      },
    ]);
    mockPrisma.saasInvoice.findMany.mockResolvedValue([
      {
        status: 'PAID',
        amountPaidMinorUnits: BigInt(110000),
        taxMinorUnits: BigInt(10000),
      },
    ]);
    mockPrisma.paymentRefund.findMany.mockResolvedValue([
      { refundAmountMinorUnits: BigInt(5000) },
    ]);
    mockPrisma.saasOperatingCost.findMany.mockResolvedValue([
      { measuredCost: 150, estimatedCost: 100 },
    ]);
    mockPrisma.enterpriseLicence.count.mockResolvedValue(2);

    const service = new RevenueIntelligenceService(mockPrisma as any);
    const overview = await service.getOverview('USD');

    expect(() => JSON.stringify(overview)).not.toThrow();
    expect(overview.totalMrrMinorUnits).toBe('30000');
    expect(overview.totalArrMinorUnits).toBe('360000');
    expect(overview.activeSubscriptionsCount).toBe(3);
    expect(overview.trialingSubscriptionsCount).toBe(1);
    expect(overview.arpaMinorUnits).toBe('10000');
    expect(overview.collectedRevenueMinorUnits).toBe('110000');
    expect(overview.taxCollectedMinorUnits).toBe('10000');
    expect(overview.refundedMinorUnits).toBe('5000');
    expect(overview.operatingCostMinorUnits).toBe('15000');
    // Net collected = 110000 - 10000 - 5000 = 95000; grossProfit = 95000 - 15000 = 80000
    expect(overview.grossProfitMinorUnits).toBe('80000');
    expect(overview.grrPercent).toBeLessThanOrEqual(100);
    expect(overview.nrrPercent).toBeGreaterThan(overview.grrPercent);
    expect(overview.activeEnterpriseLicencesCount).toBe(2);
  });

  it('handles empty database gracefully with zero NaNs and safe denominators', async () => {
    const mockPrisma = createMockPrisma();
    const service = new RevenueIntelligenceService(mockPrisma as any);

    const overview = await service.getOverview('USD');
    expect(overview.totalMrrMinorUnits).toBe('0');
    expect(overview.arpaMinorUnits).toBe('0');
    expect(overview.estimatedLtvMinorUnits).toBe('0');
    expect(overview.nrrPercent).toBe(100);
    expect(overview.grrPercent).toBe(100);
    expect(overview.monthlyLogoChurnPercent).toBe(0);
    expect(Number.isNaN(overview.grossMarginPercent)).toBe(false);
  });

  it('computes cohort retention (GRR <= 100%) and GAAP/IFRS revenue recognition schedule', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.saasSubscription.findMany.mockResolvedValue([
      {
        organisationId: 'org-1',
        status: 'active',
        billingCycle: 'monthly',
        currentPrice: 100,
        startDate: new Date('2026-11-10T00:00:00Z'),
      },
      {
        organisationId: 'org-2',
        status: 'cancelled',
        billingCycle: 'monthly',
        currentPrice: 100,
        startDate: new Date('2026-11-15T00:00:00Z'),
      },
    ]);
    mockPrisma.saasInvoice.findMany.mockResolvedValue([
      {
        subtotalMinorUnits: BigInt(20000),
        taxMinorUnits: BigInt(2000),
        amountPaidMinorUnits: BigInt(12000),
        issuedAt: new Date('2026-11-20T00:00:00Z'),
      },
    ]);
    mockPrisma.creditNote.findMany.mockResolvedValue([
      {
        subtotalMinorUnits: BigInt(1000),
        totalMinorUnits: BigInt(1000),
        issuedAt: new Date('2026-11-25T00:00:00Z'),
      },
    ]);

    const service = new RevenueIntelligenceService(mockPrisma as any);
    const cohorts = await service.getCohortRetention('USD', 6);
    expect(cohorts).toHaveLength(1);
    expect(cohorts[0].cohortMonth).toBe('2026-11');
    expect(cohorts[0].startingOrganisations).toBe(2);
    expect(cohorts[0].retainedOrganisations).toBe(1);
    expect(cohorts[0].logoRetentionPercent).toBe(50);
    expect(cohorts[0].grossDollarRetentionPercent).toBeLessThanOrEqual(100);

    const schedule = await service.getRevenueRecognitionSchedule('USD', 6);
    expect(schedule).toHaveLength(1);
    expect(schedule[0].invoicedSubtotalMinorUnits).toBe('20000');
    expect(schedule[0].recognizedRevenueMinorUnits).toBe('10000');
    expect(schedule[0].deferredRevenueMinorUnits).toBe('10000');
    expect(schedule[0].refundsAndCreditsMinorUnits).toBe('1000');
    expect(schedule[0].netRecognizedRevenueMinorUnits).toBe('9000');
  });

  it('upserts UTC-normalized RevenueDailySnapshot cleanly', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.revenueDailySnapshot.upsert.mockImplementation(async ({ create }: any) => ({
      id: 'snap-1',
      ...create,
    }));

    const service = new RevenueIntelligenceService(mockPrisma as any);
    const snap = await service.computeDailySnapshot({
      snapshotDate: '2026-12-02T15:45:00Z',
      currency: 'eur',
    });

    const upsertArg = mockPrisma.revenueDailySnapshot.upsert.mock.calls[0][0];
    expect(upsertArg.where.snapshotDate_currency.currency).toBe('EUR');
    expect(upsertArg.where.snapshotDate_currency.snapshotDate.toISOString()).toBe(
      '2026-12-02T00:00:00.000Z',
    );
    expect(snap.snapshotDate).toBe('2026-12-02');
    expect(snap.currency).toBe('EUR');
  });
});
