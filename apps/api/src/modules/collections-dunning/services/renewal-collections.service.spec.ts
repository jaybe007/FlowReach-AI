import { ForbiddenException } from '@nestjs/common';
import { CollectionsAdminController } from '../controllers/collections-admin.controller';
import { RenewalCollectionsService } from './renewal-collections.service';

describe('RenewalCollectionsService & CollectionsAdminController Security', () => {
  it('computes exact BigInt AR aging buckets and BigInt-safe overview metrics', async () => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const mockPrisma: any = {
      dunningExecutionRecord: {
        findMany: jest.fn().mockResolvedValue([
          { status: 'ACTIVE', amountDueMinorUnits: BigInt(29900), subscriptionId: 'sub-1' },
          { status: 'RECOVERED', amountDueMinorUnits: BigInt(9900), subscriptionId: 'sub-2' },
        ]),
      },
      saasInvoice: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'inv-1',
            invoiceNumber: 'INV-001',
            organisationId: 'org-1',
            organisation: { id: 'org-1', name: 'Org One' },
            currency: 'USD',
            balanceDueMinorUnits: BigInt(10000),
            dueDate: new Date(now - 5 * dayMs),
            subscriptionId: 'sub-1',
          },
          {
            id: 'inv-2',
            invoiceNumber: 'INV-002',
            organisationId: 'org-2',
            organisation: { id: 'org-2', name: 'Org Two' },
            currency: 'USD',
            balanceDueMinorUnits: BigInt(25000),
            dueDate: new Date(now - 65 * dayMs),
            subscriptionId: null,
          },
          {
            id: 'inv-3',
            invoiceNumber: 'INV-003',
            organisationId: 'org-3',
            organisation: { id: 'org-3', name: 'Org Three' },
            currency: 'USD',
            balanceDueMinorUnits: BigInt(5000),
            dueDate: new Date(now + 10 * dayMs),
            subscriptionId: null,
          },
        ]),
      },
      subscriptionRenewalSchedule: {
        count: jest.fn().mockResolvedValue(4),
      },
      commercialNotificationLog: {
        count: jest.fn().mockResolvedValue(12),
      },
    };

    const service = new RenewalCollectionsService(mockPrisma, {} as any, {} as any);

    const overview = await service.getCollectionsOverview();
    expect(() => JSON.stringify(overview)).not.toThrow();
    expect(overview.activeDunningCount).toBe(1);
    expect(overview.recoveredDunningCount).toBe(1);
    expect(overview.amountInDunningMinorUnits).toBe('29900');
    expect(overview.recoveredAmountMinorUnits).toBe('9900');
    expect(overview.overdueInvoicesCount).toBe(2);
    expect(overview.overdueBalanceMinorUnits).toBe('35000');

    const aging = await service.getOverdueAgingQueue('USD');
    expect(aging.totalOverdueCount).toBe(2);
    expect(aging.totalOverdueMinorUnits).toBe('35000');
    expect(aging.buckets.find((b) => b.bucket === 'DAYS_1_15')?.balanceDueMinorUnits).toBe('10000');
    expect(aging.buckets.find((b) => b.bucket === 'DAYS_60_PLUS')?.balanceDueMinorUnits).toBe('25000');
    expect(aging.buckets.find((b) => b.bucket === 'CURRENT')?.balanceDueMinorUnits).toBe('5000');
    expect(aging.items[0].invoiceId).toBe('inv-2');
  });

  it('supports dryRun preview and dispatches idempotent renewal reminders updating reminderSentAt', async () => {
    const schedule = {
      id: 'sched-1',
      organisationId: 'org-1',
      subscriptionId: 'sub-1',
      scheduledRenewalDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      billingInterval: 'monthly',
      lockedPriceAmount: 99,
      lockedPriceCurrency: 'USD',
      organisation: { id: 'org-1', name: 'Acme Corp' },
    };
    const mockPrisma: any = {
      subscriptionRenewalSchedule: {
        findMany: jest.fn().mockResolvedValue([schedule]),
        update: jest.fn().mockResolvedValue({}),
      },
    };
    const mockNotif: any = {
      dispatch: jest.fn().mockResolvedValue({ deduplicated: false }),
    };

    const service = new RenewalCollectionsService(mockPrisma, {} as any, mockNotif);

    const preview = await service.dispatchUpcomingRenewalReminders(7, true);
    expect(preview.dryRun).toBe(true);
    expect(preview.candidateCount).toBe(1);
    expect(mockNotif.dispatch).not.toHaveBeenCalled();

    const live = await service.dispatchUpcomingRenewalReminders(7, false);
    expect(live.dryRun).toBe(false);
    expect(live.dispatchedCount).toBe(1);
    expect(mockNotif.dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'renewal:sched-1:window:7d',
        eventType: 'RENEWAL_UPCOMING_7D',
      }),
    );
    expect(mockPrisma.subscriptionRenewalSchedule.update).toHaveBeenCalledTimes(1);
  });

  it('blocks non-super-admin actors at CollectionsAdminController boundary with ForbiddenException', async () => {
    const controller = new CollectionsAdminController({} as any, {} as any, {} as any);

    await expect(
      controller.getOverview({ id: 'tenant-owner-1', isSuperAdmin: false }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      controller.initiateDunning(
        { id: 'org-admin-1', isSuperAdmin: false },
        { subscriptionId: 'sub-1' },
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});
