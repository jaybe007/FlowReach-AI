// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT REFUND SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { PaymentRefundService } from './payment-refund.service';
import { PaymentProviderRegistryService } from './payment-provider-registry.service';
import { AuditService } from '../../audit/audit.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';
import {
  PAYMENT_PROVIDER,
  PAYMENT_TRANSACTION_STATUS,
  PAYMENT_REFUND_STATUS,
} from '@flowreach/shared';

describe('PaymentRefundService', () => {
  let service: PaymentRefundService;
  let prisma: any;
  let providerRegistry: any;
  let auditService: any;
  let mockAdapter: any;

  beforeEach(async () => {
    prisma = {
      paymentTransaction: {
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      paymentRefund: {
        create: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
    };

    mockAdapter = {
      refundPayment: jest.fn(),
    };

    providerRegistry = {
      getAdapter: jest.fn().mockReturnValue(mockAdapter),
    };

    auditService = {
      log: jest.fn().mockResolvedValue({ id: 'audit-01' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentRefundService,
        { provide: PrismaService, useValue: prisma },
        { provide: PaymentProviderRegistryService, useValue: providerRegistry },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<PaymentRefundService>(PaymentRefundService);
  });

  it('should successfully execute full refund on a SUCCEEDED transaction', async () => {
    prisma.paymentTransaction.findFirst.mockResolvedValue({
      id: 'tx-001',
      transactionReference: 'TXN_FR_REF_01',
      organisationId: 'org-01',
      status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      provider: PAYMENT_PROVIDER.PAYSTACK,
      currency: 'NGN',
      amountDecimal: 50000,
      amountMinorUnits: BigInt(5000000), // 50,000 NGN in kobo
      refunds: [],
    });

    mockAdapter.refundPayment.mockResolvedValue({
      isSuccessful: true,
      status: PAYMENT_REFUND_STATUS.SUCCEEDED,
      refundReference: 'REF_FR_01',
      providerRefundId: 'pstk_rfnd_123',
    });

    prisma.paymentRefund.create.mockImplementation((args: any) =>
      Promise.resolve({ id: 'rfnd-rec-01', ...args.data }),
    );

    const result = await service.processRefund('org-01', 'TXN_FR_REF_01', {
      reason: 'Customer requested refund within statutory period',
    });

    expect(result.isPartial).toBe(false);
    expect(result.refund.status).toBe(PAYMENT_REFUND_STATUS.SUCCEEDED);
    expect(prisma.paymentTransaction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'tx-001' },
        data: { status: PAYMENT_TRANSACTION_STATUS.REFUNDED },
      }),
    );
  });

  it('should successfully execute partial refund and transition status to PARTIALLY_REFUNDED', async () => {
    prisma.paymentTransaction.findFirst.mockResolvedValue({
      id: 'tx-002',
      transactionReference: 'TXN_FR_PART_01',
      organisationId: 'org-01',
      status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      provider: PAYMENT_PROVIDER.STRIPE,
      currency: 'USD',
      amountDecimal: 100,
      amountMinorUnits: BigInt(10000), // $100.00
      refunds: [],
    });

    mockAdapter.refundPayment.mockResolvedValue({
      isSuccessful: true,
      status: PAYMENT_REFUND_STATUS.SUCCEEDED,
      refundReference: 'REF_FR_PART',
      providerRefundId: 're_mock_456',
    });

    prisma.paymentRefund.create.mockImplementation((args: any) =>
      Promise.resolve({ id: 'rfnd-part-01', ...args.data }),
    );

    const result = await service.processRefund('org-01', 'TXN_FR_PART_01', {
      amountDecimal: 30, // Refund $30 out of $100
      reason: 'Partial discount applied',
    });

    expect(result.isPartial).toBe(true);
    expect(prisma.paymentTransaction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'tx-002' },
        data: { status: PAYMENT_TRANSACTION_STATUS.PARTIALLY_REFUNDED },
      }),
    );
  });

  it('should reject refund request exceeding remaining refundable balance', async () => {
    prisma.paymentTransaction.findFirst.mockResolvedValue({
      id: 'tx-003',
      transactionReference: 'TXN_FR_OVER_01',
      organisationId: 'org-01',
      status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      currency: 'USD',
      amountDecimal: 100,
      amountMinorUnits: BigInt(10000),
      refunds: [
        {
          status: PAYMENT_REFUND_STATUS.SUCCEEDED,
          refundAmountMinorUnits: BigInt(8000), // $80 already refunded
        },
      ],
    });

    await expect(
      service.processRefund('org-01', 'TXN_FR_OVER_01', {
        amountDecimal: 50, // Requesting $50 when only $20 is left
        reason: 'Over-limit refund',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  describe('Database Idempotency & Parameter Immutability', () => {
    it('should replay existing refund when identical idempotencyKey and parameters are supplied', async () => {
      prisma.paymentRefund.findFirst.mockResolvedValueOnce({
        id: 'rfnd-existing-01',
        organisationId: 'org-01',
        transactionId: 'tx-001',
        refundReference: 'REF_FR_EXISTING',
        idempotencyKey: 'idem-key-100',
        currency: 'USD',
        refundAmountDecimal: 50,
        refundAmountMinorUnits: BigInt(5000),
        reason: 'Duplicate payment refund',
        isPartial: true,
        status: PAYMENT_REFUND_STATUS.SUCCEEDED,
        transaction: { transactionReference: 'TXN_FR_EXIST_01' },
      });

      const result = await service.processRefund('org-01', 'TXN_FR_EXIST_01', {
        amountMinor: 5000,
        reason: 'Duplicate payment refund',
        idempotencyKey: 'idem-key-100',
      });

      expect(result.isIdempotentReplay).toBe(true);
      expect(result.refund.id).toBe('rfnd-existing-01');
      expect(mockAdapter.refundPayment).not.toHaveBeenCalled();
    });

    it('should reject idempotency key reuse across different transactions', async () => {
      prisma.paymentRefund.findFirst.mockResolvedValueOnce({
        id: 'rfnd-existing-02',
        organisationId: 'org-01',
        transactionId: 'tx-001',
        refundReference: 'REF_FR_EXISTING_2',
        idempotencyKey: 'idem-key-101',
        currency: 'USD',
        refundAmountMinorUnits: BigInt(5000),
        reason: 'Customer refund',
        transaction: { transactionReference: 'TXN_FR_DIFF_01' },
      });

      await expect(
        service.processRefund('org-01', 'TXN_FR_TARGET_02', {
          amountMinor: 5000,
          reason: 'Customer refund',
          idempotencyKey: 'idem-key-101',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject idempotency key reuse with mismatched amount', async () => {
      prisma.paymentRefund.findFirst.mockResolvedValueOnce({
        id: 'rfnd-existing-03',
        organisationId: 'org-01',
        transactionId: 'tx-001',
        refundReference: 'REF_FR_EXISTING_3',
        idempotencyKey: 'idem-key-102',
        currency: 'USD',
        refundAmountMinorUnits: BigInt(5000), // $50
        reason: 'Customer return',
        transaction: { transactionReference: 'TXN_FR_EXIST_03' },
      });

      await expect(
        service.processRefund('org-01', 'TXN_FR_EXIST_03', {
          amountMinor: 3000, // $30 != $50
          reason: 'Customer return',
          idempotencyKey: 'idem-key-102',
        }),
      ).rejects.toThrow('mismatched parameters');
    });

    it('should reject idempotency key reuse with mismatched reason', async () => {
      prisma.paymentRefund.findFirst.mockResolvedValueOnce({
        id: 'rfnd-existing-04',
        organisationId: 'org-01',
        transactionId: 'tx-001',
        refundReference: 'REF_FR_EXISTING_4',
        idempotencyKey: 'idem-key-103',
        currency: 'USD',
        refundAmountMinorUnits: BigInt(5000),
        reason: 'Original reason',
        transaction: { transactionReference: 'TXN_FR_EXIST_04' },
      });

      await expect(
        service.processRefund('org-01', 'TXN_FR_EXIST_04', {
          amountMinor: 5000,
          reason: 'Completely different reason',
          idempotencyKey: 'idem-key-103',
        }),
      ).rejects.toThrow('mismatched parameters');
    });

    it('should recover gracefully and return winning record when P2002 unique constraint fires concurrently', async () => {
      prisma.paymentRefund.findFirst
        .mockResolvedValueOnce(null) // First check finds nothing
        .mockResolvedValueOnce({
          id: 'rfnd-winning-05',
          organisationId: 'org-01',
          transactionId: 'tx-005',
          refundReference: 'REF_FR_WINNING',
          idempotencyKey: 'idem-key-race',
          currency: 'USD',
          refundAmountMinorUnits: BigInt(2500),
          reason: 'Race test',
          isPartial: true,
          status: PAYMENT_REFUND_STATUS.SUCCEEDED,
        }); // Second check after P2002 finds winning insert

      prisma.paymentTransaction.findFirst.mockResolvedValue({
        id: 'tx-005',
        transactionReference: 'TXN_FR_RACE_05',
        organisationId: 'org-01',
        status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
        provider: PAYMENT_PROVIDER.STRIPE,
        currency: 'USD',
        amountDecimal: 100,
        amountMinorUnits: BigInt(10000),
        refunds: [],
      });

      mockAdapter.refundPayment.mockResolvedValue({
        isSuccessful: true,
        status: PAYMENT_REFUND_STATUS.SUCCEEDED,
        refundReference: 'REF_FR_RACE',
        providerRefundId: 're_mock_race',
      });

      const p2002Error: any = new Error('Unique constraint failed on the fields: (`idempotency_key`)');
      p2002Error.code = 'P2002';
      p2002Error.meta = { target: ['idempotency_key'] };

      prisma.paymentRefund.create.mockRejectedValueOnce(p2002Error);

      const result = await service.processRefund('org-01', 'TXN_FR_RACE_05', {
        amountMinor: 2500,
        reason: 'Race test',
        idempotencyKey: 'idem-key-race',
      });

      expect(result.isIdempotentReplay).toBe(true);
      expect(result.refund.id).toBe('rfnd-winning-05');
    });
  });
});
