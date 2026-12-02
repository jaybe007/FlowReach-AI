import { ForbiddenException } from '@nestjs/common';
import { SaasAdminConsoleService } from './saas-admin-console.service';
import { SaasAdminConsoleController } from '../controllers/saas-admin-console.controller';

describe('SaasAdminConsoleService & Controller Authorization', () => {
  const createMockPrisma = () => ({
    organisation: { count: jest.fn().mockResolvedValue(12), findMany: jest.fn(), findUnique: jest.fn() },
    saasSubscription: {
      count: jest.fn().mockResolvedValue(4),
      findMany: jest.fn().mockResolvedValue([]),
    },
    saasInvoice: { findMany: jest.fn().mockResolvedValue([]) },
    enterpriseLicence: { count: jest.fn().mockResolvedValue(3) },
    licenceDeployment: { count: jest.fn().mockResolvedValue(7) },
    makerCheckerApproval: { count: jest.fn().mockResolvedValue(2) },
    customerCommercialTicket: {
      count: jest.fn().mockResolvedValue(1),
      findMany: jest.fn().mockResolvedValue([]),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    adminImpersonationSession: { count: jest.fn().mockResolvedValue(1) },
    enterpriseWorkflowQuota: { findMany: jest.fn().mockResolvedValue([]) },
  });

  it('computes normalized MRR/ARR across monthly, quarterly & annual cycles plus BigInt collections cleanly', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.saasSubscription.findMany.mockResolvedValue([
      { billingCycle: 'monthly', currentPrice: 100 }, // 10,000 cents/mo
      { billingCycle: 'quarterly', currentPrice: 300 }, // 10,000 cents/mo
      { billingCycle: 'annual', currentPrice: 1200 }, // 10,000 cents/mo
    ]);
    mockPrisma.saasInvoice.findMany.mockResolvedValue([
      { status: 'PAID', amountPaidMinorUnits: BigInt(50000), balanceDueMinorUnits: BigInt(0) },
      { status: 'ISSUED', amountPaidMinorUnits: BigInt(0), balanceDueMinorUnits: BigInt(25000) },
    ]);

    const service = new SaasAdminConsoleService(mockPrisma as any);
    const overview = await service.getExecutiveOverview();

    expect(() => JSON.stringify(overview)).not.toThrow();
    expect(overview.estimatedMrrMinorUnits).toBe('30000');
    expect(overview.estimatedArrMinorUnits).toBe('360000');
    expect(overview.totalCollectedMinorUnits).toBe('50000');
    expect(overview.openReceivablesMinorUnits).toBe('25000');
    expect(overview.pendingApprovalsCount).toBe(2);
  });

  it('classifies tenant usage alerts (CRITICAL >=95%, WARNING >=80%) sorted by severity', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.enterpriseWorkflowQuota.findMany.mockResolvedValue([
      {
        organisationId: 'org-ok',
        executionsThisMonth: 1000,
        monthlyExecutionLimit: 10000,
        aiTokensUsedMonthly: 100000,
        aiTokensBudgetMonthly: 1000000,
        organisation: { id: 'org-ok', name: 'Healthy Org', slug: 'healthy' },
      },
      {
        organisationId: 'org-crit',
        executionsThisMonth: 9700,
        monthlyExecutionLimit: 10000,
        aiTokensUsedMonthly: 500000,
        aiTokensBudgetMonthly: 1000000,
        organisation: { id: 'org-crit', name: 'Hot Org', slug: 'hot' },
      },
    ]);

    const service = new SaasAdminConsoleService(mockPrisma as any);
    const alerts = await service.getUsageObservability(0);

    expect(alerts).toHaveLength(2);
    expect(alerts[0].organisationId).toBe('org-crit');
    expect(alerts[0].severity).toBe('CRITICAL');
    expect(alerts[1].severity).toBe('HEALTHY');
  });

  it('blocks non-super-admin actors at SaasAdminConsoleController boundary', async () => {
    const controller = new SaasAdminConsoleController(
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await expect(
      controller.getOverview({ id: 'tenant-owner-1', isSuperAdmin: false }),
    ).rejects.toThrow(ForbiddenException);
  });
});
