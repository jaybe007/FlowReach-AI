import { PORTAL_SLA_POLICIES } from '@flowreach/shared';
import { CustomerPortalService } from './customer-portal.service';

describe('CustomerPortalService — Unified Portal Overview, Usage Thresholds & Catalogs', () => {
  const createMockPrisma = () => ({
    saasSubscription: {
      findFirst: jest.fn(),
    },
    enterpriseLicence: {
      findFirst: jest.fn(),
    },
    saasInvoice: {
      findMany: jest.fn().mockResolvedValue([]),
    },
    billingProfile: {
      findUnique: jest.fn().mockResolvedValue({ id: 'bp-1', currency: 'USD' }),
    },
    taxRegistration: {
      count: jest.fn().mockResolvedValue(1),
    },
    customerPaymentMethod: {
      findMany: jest.fn().mockResolvedValue([]),
    },
    customerCommercialTicket: {
      count: jest.fn().mockResolvedValue(2),
    },
    enterpriseWorkflowQuota: {
      findUnique: jest.fn(),
    },
    organisationMember: {
      count: jest.fn().mockResolvedValue(4),
    },
    licenceDeployment: {
      count: jest.fn().mockResolvedValue(2),
    },
    saasPlan: {
      findMany: jest.fn(),
    },
    commercialAddon: {
      findMany: jest.fn(),
    },
  });

  const mockEntitlementService = {
    getResourceLimit: jest.fn(),
  };

  const mockSupportService = {
    resolveTenantSlaPolicy: jest.fn().mockResolvedValue(PORTAL_SLA_POLICIES.ENTERPRISE),
  };

  it('aggregates BigInt invoice balances cleanly and classifies WARNING (>=80%) & CRITICAL (>=95%) usage thresholds', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.saasSubscription.findFirst.mockResolvedValue({
      id: 'sub-1',
      status: 'ACTIVE',
      billingCycle: 'monthly',
      currency: 'USD',
      currentPeriodStart: new Date('2026-12-01T00:00:00Z'),
      currentPeriodEnd: new Date('2027-01-01T00:00:00Z'),
      cancelAtPeriodEnd: false,
      planId: 'plan-pro',
      plan: {
        id: 'plan-pro',
        code: 'professional',
        name: 'Professional',
        category: 'professional',
        currency: 'USD',
        monthlyPrice: 99,
        annualPrice: 990,
      },
      addonAssignments: [{ id: 'a1' }],
    });

    mockPrisma.enterpriseLicence.findFirst.mockResolvedValue({
      id: 'lic-1',
      licenceKey: 'FLR-ENT-AAAA-BBBB-CCCC-DDDD',
      licenceType: 'PRIVATE_VPC',
      status: 'ACTIVE',
      expiryDate: new Date('2027-12-01T00:00:00Z'),
      maxSeats: 100,
      maxDeployments: 4,
      deployments: [{ id: 'd1' }, { id: 'd2' }],
      isOfflineVerificationAllowed: true,
    });

    mockPrisma.saasInvoice.findMany.mockResolvedValue([
      {
        status: 'ISSUED',
        currency: 'USD',
        dueDate: new Date('2026-11-15T00:00:00Z'), // overdue
        amountPaidMinorUnits: BigInt(5000),
        balanceDueMinorUnits: BigInt(10750),
      },
      {
        status: 'PAID',
        currency: 'USD',
        dueDate: new Date('2026-12-10T00:00:00Z'),
        amountPaidMinorUnits: BigInt(9900),
        balanceDueMinorUnits: BigInt(0),
      },
    ]);

    mockPrisma.enterpriseWorkflowQuota.findUnique.mockResolvedValue({
      executionsThisMonth: 9600, // 96% -> CRITICAL
      monthlyExecutionLimit: 10000,
      aiTokensUsedMonthly: 850000, // 85% -> WARNING
      aiTokensBudgetMonthly: 1000000,
      maxConcurrentRuns: 25,
    });

    mockEntitlementService.getResourceLimit
      .mockResolvedValueOnce(10000) // executions
      .mockResolvedValueOnce(10) // seats (4/10 = 40% HEALTHY)
      .mockResolvedValueOnce(25) // concurrency
      .mockResolvedValueOnce(4); // deployments (2/4 = 50% HEALTHY)

    const service = new CustomerPortalService(
      mockPrisma as any,
      mockEntitlementService as any,
      mockSupportService as any,
    );

    const overview = await service.getUnifiedOverview('org-1');
    expect(() => JSON.stringify(overview)).not.toThrow();
    expect(overview.billingSummary.openInvoicesCount).toBe(1);
    expect(overview.billingSummary.overdueInvoicesCount).toBe(1);
    expect(overview.billingSummary.openBalanceMinorUnits).toBe('10750');
    expect(overview.billingSummary.totalPaidMinorUnits).toBe('14900');

    const execBar = overview.usageSummary.find((b) => b.metric === 'monthly_executions');
    const tokenBar = overview.usageSummary.find((b) => b.metric === 'ai_tokens');
    expect(execBar?.status).toBe('CRITICAL');
    expect(execBar?.source).toBe('ENTERPRISE_LICENCE');
    expect(tokenBar?.status).toBe('WARNING');
  });

  it('tags plan catalog transitions as CURRENT, UPGRADE, or DOWNGRADE accurately', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.saasPlan.findMany.mockResolvedValue([
      { id: 'p1', code: 'starter', name: 'Starter', sortOrder: 1, monthlyPrice: 29, currency: 'USD', commercialPrices: [] },
      { id: 'p2', code: 'pro', name: 'Professional', sortOrder: 2, monthlyPrice: 99, currency: 'USD', commercialPrices: [] },
      { id: 'p3', code: 'biz', name: 'Business', sortOrder: 3, monthlyPrice: 299, currency: 'USD', commercialPrices: [] },
    ]);
    mockPrisma.saasSubscription.findFirst.mockResolvedValue({
      planId: 'p2',
      plan: { id: 'p2', code: 'pro', sortOrder: 2, monthlyPrice: 99 },
    });

    const service = new CustomerPortalService(
      mockPrisma as any,
      mockEntitlementService as any,
      mockSupportService as any,
    );

    const catalog = await service.getPlanComparisonCatalog('org-1');
    expect(catalog.plans.map((p) => p.transitionType)).toEqual([
      'DOWNGRADE',
      'CURRENT',
      'UPGRADE',
    ]);
  });
});
