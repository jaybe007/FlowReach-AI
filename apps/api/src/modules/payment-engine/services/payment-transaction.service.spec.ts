// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT TRANSACTION SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { PaymentTransactionService } from './payment-transaction.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { BadRequestException } from '@nestjs/common';
import {
  PAYMENT_PROVIDER,
  PAYMENT_TRANSACTION_STATUS,
  PAYMENT_PURPOSE,
} from '@flowreach/shared';

describe('PaymentTransactionService', () => {
  let service: PaymentTransactionService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      paymentTransaction: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
        aggregate: jest.fn(),
      },
    };

    auditService = {
      log: jest.fn().mockResolvedValue({ id: 'audit-log-01' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentTransactionService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<PaymentTransactionService>(PaymentTransactionService);
  });

  describe('generateTransactionReference', () => {
    it('should generate collision-resistant references prefixed with TXN_FR_', () => {
      const ref1 = service.generateTransactionReference();
      const ref2 = service.generateTransactionReference();

      expect(ref1).toMatch(/^TXN_FR_\d+_[A-F0-9]{8}$/);
      expect(ref2).toMatch(/^TXN_FR_\d+_[A-F0-9]{8}$/);
      expect(ref1).not.toEqual(ref2);
    });
  });

  describe('calculateMinorUnits', () => {
    it('should accurately calculate integer minor units avoiding float drift', () => {
      expect(service.calculateMinorUnits('USD', 100.5)).toEqual(BigInt(10050));
      expect(service.calculateMinorUnits('NGN', 50000)).toEqual(BigInt(5000000));
      expect(service.calculateMinorUnits('GBP', 19.99)).toEqual(BigInt(1999));
    });
  });

  describe('createTransaction', () => {
    it('should return existing transaction on idempotency key match', async () => {
      const existingTx = {
        id: 'tx-existing',
        idempotencyKey: 'idem-key-1',
        transactionReference: 'TXN_FR_123_ABCD',
        status: PAYMENT_TRANSACTION_STATUS.INITIALIZED,
      };

      prisma.paymentTransaction.findUnique.mockResolvedValue(existingTx);

      const result = await service.createTransaction('org-01', 'user-01', PAYMENT_PROVIDER.STRIPE, {
        currency: 'USD',
        paymentPurpose: PAYMENT_PURPOSE.INITIAL_SUBSCRIPTION,
        amountDecimal: 100,
        idempotencyKey: 'idem-key-1',
      });

      expect(result).toEqual(existingTx);
      expect(prisma.paymentTransaction.create).not.toHaveBeenCalled();
    });

    it('should create new transaction and write audit log on fresh request', async () => {
      prisma.paymentTransaction.findUnique.mockResolvedValue(null);
      prisma.paymentTransaction.create.mockImplementation((args: any) =>
        Promise.resolve({ id: 'tx-new-01', ...args.data }),
      );

      const result = await service.createTransaction('org-01', 'user-01', PAYMENT_PROVIDER.PAYSTACK, {
        currency: 'NGN',
        paymentPurpose: PAYMENT_PURPOSE.INITIAL_SUBSCRIPTION,
        amountDecimal: 150000,
        customerEmail: 'ceo@acme.ng',
      });

      expect(result.id).toEqual('tx-new-01');
      expect(result.status).toEqual(PAYMENT_TRANSACTION_STATUS.CREATED);
      expect(result.currency).toEqual('NGN');
      expect(result.amountMinorUnits).toEqual(BigInt(15000000));
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'payment.initialized',
          resource: 'PaymentTransaction',
        }),
      );
    });
  });

  describe('transitionStatus', () => {
    it('should permit valid transition from INITIALIZED to SUCCEEDED', async () => {
      prisma.paymentTransaction.findUnique.mockResolvedValue({
        id: 'tx-01',
        transactionReference: 'TXN_FR_01',
        organisationId: 'org-01',
        status: PAYMENT_TRANSACTION_STATUS.INITIALIZED,
        provider: 'PAYSTACK',
        amountDecimal: 100,
        currency: 'USD',
      });

      prisma.paymentTransaction.update.mockResolvedValue({
        id: 'tx-01',
        status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      });

      const updated = await service.transitionStatus('tx-01', PAYMENT_TRANSACTION_STATUS.SUCCEEDED);

      expect(updated.status).toEqual(PAYMENT_TRANSACTION_STATUS.SUCCEEDED);
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'payment.succeeded',
        }),
      );
    });

    it('should forbid illegal state transition from SUCCEEDED to PENDING', async () => {
      prisma.paymentTransaction.findUnique.mockResolvedValue({
        id: 'tx-01',
        transactionReference: 'TXN_FR_01',
        status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      });

      await expect(
        service.transitionStatus('tx-01', PAYMENT_TRANSACTION_STATUS.PENDING),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
