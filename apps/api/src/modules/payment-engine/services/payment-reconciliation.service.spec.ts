// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT RECONCILIATION SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { PaymentReconciliationService } from './payment-reconciliation.service';
import { PaymentProviderRegistryService } from './payment-provider-registry.service';
import { PaymentFulfillmentService } from './payment-fulfillment.service';
import { AuditService } from '../../audit/audit.service';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  PAYMENT_PROVIDER,
  PAYMENT_TRANSACTION_STATUS,
  RECONCILIATION_EXCEPTION_TYPE,
  RECONCILIATION_RESOLUTION_STATUS,
} from '@flowreach/shared';

describe('PaymentReconciliationService', () => {
  let service: PaymentReconciliationService;
  let prisma: any;
  let fulfillmentService: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      paymentReconciliationBatch: {
        create: jest.fn().mockImplementation((args: any) =>
          Promise.resolve({ id: 'batch-01', ...args.data }),
        ),
        update: jest.fn().mockImplementation((args: any) =>
          Promise.resolve({ id: 'batch-01', ...args.data, exceptions: [] }),
        ),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      paymentReconciliationException: {
        create: jest.fn().mockImplementation((args: any) =>
          Promise.resolve({ id: 'ex-01', ...args.data }),
        ),
        findUnique: jest.fn(),
        update: jest.fn().mockImplementation((args: any) =>
          Promise.resolve({ id: args.where.id, ...args.data }),
        ),
      },
      paymentTransaction: {
        findMany: jest.fn(),
        update: jest.fn(),
      },
      paymentWebhookEvent: {
        findMany: jest.fn(),
      },
    };

    fulfillmentService = {
      fulfillPayment: jest.fn().mockResolvedValue({ id: 'ful-01', status: 'COMPLETED' }),
    };

    auditService = {
      log: jest.fn().mockResolvedValue({ id: 'audit-01' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentReconciliationService,
        { provide: PrismaService, useValue: prisma },
        { provide: PaymentProviderRegistryService, useValue: {} },
        { provide: PaymentFulfillmentService, useValue: fulfillmentService },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<PaymentReconciliationService>(PaymentReconciliationService);
  });

  it('should flag UNFULFILLED_SUCCESS when transaction succeeded but fulfillment record is missing', async () => {
    prisma.paymentTransaction.findMany.mockResolvedValue([
      {
        id: 'tx-unfulfilled',
        transactionReference: 'TXN_FR_UNF_01',
        provider: PAYMENT_PROVIDER.STRIPE,
        providerReference: 'pi_test_01',
        status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
        amountMinorUnits: BigInt(12000),
        currency: 'USD',
        fulfillments: [], // No completed fulfillment!
      },
    ]);

    prisma.paymentWebhookEvent.findMany.mockResolvedValue([]);

    const result = await service.runReconciliation({
      provider: 'ALL',
    });

    expect(result.status).toBe('COMPLETED_WITH_EXCEPTIONS');
    expect(result.totalExceptions).toBe(1);
    expect(prisma.paymentReconciliationException.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          exceptionType: RECONCILIATION_EXCEPTION_TYPE.UNFULFILLED_SUCCESS,
          transactionId: 'tx-unfulfilled',
        }),
      }),
    );
  });

  it('should resolve reconciliation exception with FORCE_FULFILL action', async () => {
    prisma.paymentReconciliationException.findUnique.mockResolvedValue({
      id: 'ex-01',
      transactionId: 'tx-unfulfilled',
      exceptionType: RECONCILIATION_EXCEPTION_TYPE.UNFULFILLED_SUCCESS,
      resolutionStatus: RECONCILIATION_RESOLUTION_STATUS.OPEN,
    });

    const result = await service.resolveException('ex-01', {
      resolutionStatus: RECONCILIATION_RESOLUTION_STATUS.RESOLVED,
      resolutionNotes: 'Manual administrator audit approved fulfillment',
      resolutionAction: 'FORCE_FULFILL',
    }, 'admin-user-01');

    expect(result.actionTaken).toBe('FORCE_FULFILLED');
    expect(fulfillmentService.fulfillPayment).toHaveBeenCalledWith('tx-unfulfilled');
    expect(prisma.paymentReconciliationException.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'ex-01' },
        data: expect.objectContaining({
          resolutionStatus: RECONCILIATION_RESOLUTION_STATUS.RESOLVED,
          resolvedByUserId: 'admin-user-01',
        }),
      }),
    );
  });
});
