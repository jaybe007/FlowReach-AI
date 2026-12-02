import { BadRequestException } from '@nestjs/common';
import { DunningEngineService } from './dunning-engine.service';

describe('DunningEngineService', () => {
  const createMockPrisma = () => {
    const prisma: any = {
      dunningPolicy: {
        findUnique: jest.fn().mockResolvedValue(null),
        findFirst: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([]),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        upsert: jest.fn(),
      },
      saasSubscription: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      saasSubscriptionHistory: {
        create: jest.fn().mockResolvedValue({}),
      },
      saasInvoice: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
      dunningExecutionRecord: (() => {
        let currentRecord: any = { id: 'dun-1' };
        return {
          findFirst: jest.fn().mockResolvedValue(null),
          findUnique: jest.fn(),
          create: jest.fn(({ data }) => {
            currentRecord = { id: 'dun-1', createdAt: new Date(), ...data };
            return Promise.resolve(currentRecord);
          }),
          update: jest.fn(({ data }) => {
            currentRecord = { ...currentRecord, ...data };
            return Promise.resolve(currentRecord);
          }),
          findMany: jest.fn().mockResolvedValue([]),
        };
      })(),
      $transaction: jest.fn(async (cb: (tx: any) => Promise<any>) => cb(prisma)),
    };
    return prisma;
  };

  it('enrolls subscription into dunning idempotently, moves subscription to past_due & notifies once', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.saasSubscription.findUnique.mockResolvedValue({
      id: 'sub-1',
      organisationId: 'org-1',
      planId: 'plan-pro',
      status: 'active',
      currency: 'USD',
      currentPrice: 99,
      plan: { name: 'Professional', code: 'pro' },
      organisation: { id: 'org-1', name: 'Acme Corp' },
    });
    mockPrisma.dunningExecutionRecord.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 'dun-1',
        dunningCode: 'DUN-202612-AAA111',
        status: 'ACTIVE',
        amountDueMinorUnits: BigInt(9900),
      });

    const mockNotif = {
      dispatch: jest.fn().mockResolvedValue({
        deduplicated: false,
        notification: { id: 'n-1', status: 'SENT' },
      }),
    };

    const service = new DunningEngineService(mockPrisma, mockNotif as any);

    const first = await service.initiateDunning({ subscriptionId: 'sub-1' }, 'admin-1');
    expect(first.alreadyActive).toBe(false);
    expect(() => JSON.stringify(first)).not.toThrow();
    expect(first.record.amountDueMinorUnits).toBe('9900');
    expect(mockPrisma.saasSubscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'past_due' }),
      }),
    );
    expect(mockNotif.dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'PAYMENT_FAILED_RETRY' }),
    );

    const second = await service.initiateDunning({ subscriptionId: 'sub-1' }, 'admin-1');
    expect(second.alreadyActive).toBe(true);
    expect(mockNotif.dispatch).toHaveBeenCalledTimes(1);
  });

  it('advances failed retries and auto-suspends subscription cleanly on exhaustion', async () => {
    const mockPrisma = createMockPrisma();
    const createdAt = new Date('2026-12-01T00:00:00Z');
    const mockNotif = { dispatch: jest.fn().mockResolvedValue({ deduplicated: false }) };
    const service = new DunningEngineService(mockPrisma, mockNotif as any);

    // Step 1 -> Step 2 on failure
    mockPrisma.dunningExecutionRecord.findUnique.mockResolvedValueOnce({
      id: 'dun-1',
      dunningCode: 'DUN-202612-BBB222',
      organisationId: 'org-1',
      subscriptionId: 'sub-1',
      dunningStep: 1,
      maxSteps: 2,
      status: 'ACTIVE',
      amountDueMinorUnits: BigInt(9900),
      graceEndsAt: new Date('2026-12-15T00:00:00Z'),
      createdAt,
      policy: { retryScheduleDays: [1, 3], autoSuspendOnExhaustion: true },
      subscription: { id: 'sub-1', planId: 'plan-pro', status: 'past_due' },
      organisation: { id: 'org-1', name: 'Acme Corp' },
    });

    const step2 = await service.executeRetryStep(
      'dun-1',
      { paymentSucceeded: false, failureMessage: 'Insufficient funds' },
      'admin-1',
    );
    expect(step2.dunningStep).toBe(2);
    expect(mockNotif.dispatch).toHaveBeenLastCalledWith(
      expect.objectContaining({ eventType: 'PAYMENT_FAILED_FINAL_WARNING' }),
    );

    // Step 2 (maxSteps) -> EXHAUSTED + suspended
    mockPrisma.dunningExecutionRecord.findUnique.mockResolvedValueOnce({
      id: 'dun-1',
      dunningCode: 'DUN-202612-BBB222',
      organisationId: 'org-1',
      subscriptionId: 'sub-1',
      dunningStep: 2,
      maxSteps: 2,
      status: 'ACTIVE',
      amountDueMinorUnits: BigInt(9900),
      graceEndsAt: new Date('2026-12-15T00:00:00Z'),
      createdAt,
      policy: { retryScheduleDays: [1, 3], autoSuspendOnExhaustion: true },
      subscription: { id: 'sub-1', planId: 'plan-pro', status: 'past_due' },
      organisation: { id: 'org-1', name: 'Acme Corp' },
    });

    const exhausted = await service.executeRetryStep(
      'dun-1',
      { paymentSucceeded: false, failureMessage: 'Card expired' },
      'admin-1',
    );
    expect(exhausted.status).toBe('EXHAUSTED');
    expect(mockPrisma.saasSubscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'suspended' }),
      }),
    );
    expect(mockNotif.dispatch).toHaveBeenLastCalledWith(
      expect.objectContaining({ eventType: 'SUBSCRIPTION_SUSPENDED_NONPAYMENT' }),
    );
  });

  it('recovers active dunning upon payment success and blocks retries while PAUSED', async () => {
    const mockPrisma = createMockPrisma();
    const mockNotif = { dispatch: jest.fn().mockResolvedValue({ deduplicated: false }) };
    const service = new DunningEngineService(mockPrisma, mockNotif as any);

    mockPrisma.dunningExecutionRecord.findUnique.mockResolvedValueOnce({
      id: 'dun-1',
      dunningCode: 'DUN-202612-CCC333',
      status: 'PAUSED',
      amountDueMinorUnits: BigInt(9900),
    });

    await expect(
      service.executeRetryStep('dun-1', { paymentSucceeded: true }),
    ).rejects.toThrow(BadRequestException);

    mockPrisma.dunningExecutionRecord.findUnique.mockResolvedValueOnce({
      id: 'dun-1',
      status: 'PAUSED',
    });
    const resumed = await service.resumeDunning('dun-1');
    expect(resumed.status).toBe('ACTIVE');

    mockPrisma.dunningExecutionRecord.findUnique.mockResolvedValueOnce({
      id: 'dun-1',
      dunningCode: 'DUN-202612-CCC333',
      organisationId: 'org-1',
      subscriptionId: 'sub-1',
      dunningStep: 1,
      maxSteps: 4,
      status: 'ACTIVE',
      amountDueMinorUnits: BigInt(9900),
      createdAt: new Date(),
      subscription: { id: 'sub-1', planId: 'plan-pro', status: 'past_due' },
      organisation: { id: 'org-1', name: 'Acme Corp' },
    });

    const recovered = await service.executeRetryStep(
      'dun-1',
      { paymentSucceeded: true, paymentReference: 'CH-123' },
      'admin-1',
    );
    expect(recovered.status).toBe('RECOVERED');
    expect(mockPrisma.saasSubscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'active' }),
      }),
    );
    expect(mockNotif.dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'DUNNING_RECOVERED' }),
    );
  });
});
