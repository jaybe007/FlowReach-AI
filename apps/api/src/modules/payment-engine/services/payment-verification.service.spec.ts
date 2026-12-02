// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT VERIFICATION SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { PaymentVerificationService } from './payment-verification.service';
import { PaymentTransactionService } from './payment-transaction.service';
import { PaymentProviderRegistryService } from './payment-provider-registry.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';
import {
  PAYMENT_PROVIDER,
  PAYMENT_TRANSACTION_STATUS,
} from '@flowreach/shared';

describe('PaymentVerificationService', () => {
  let service: PaymentVerificationService;
  let prisma: any;
  let transactionService: any;
  let providerRegistry: any;
  let mockAdapter: any;

  beforeEach(async () => {
    prisma = {
      paymentTransaction: {
        findUnique: jest.fn(),
      },
    };

    transactionService = {
      transitionStatus: jest.fn(),
    };

    mockAdapter = {
      verifyPayment: jest.fn(),
    };

    providerRegistry = {
      getProvider: jest.fn().mockReturnValue(mockAdapter),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentVerificationService,
        { provide: PrismaService, useValue: prisma },
        { provide: PaymentTransactionService, useValue: transactionService },
        { provide: PaymentProviderRegistryService, useValue: providerRegistry },
      ],
    }).compile();

    service = module.get<PaymentVerificationService>(PaymentVerificationService);
  });

  it('should return alreadyProcessed: true if transaction is already in SUCCEEDED state', async () => {
    prisma.paymentTransaction.findUnique.mockResolvedValue({
      id: 'tx-001',
      transactionReference: 'TXN_FR_001',
      status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      amountDecimal: 100,
      currency: 'USD',
      paidAt: new Date(),
    });

    const result = await service.verifyTransaction('TXN_FR_001');

    expect(result.isVerified).toBe(true);
    expect(result.alreadyProcessed).toBe(true);
    expect(mockAdapter.verifyPayment).not.toHaveBeenCalled();
  });

  it('should transition transaction to SUCCEEDED when provider verifies payment successfully', async () => {
    prisma.paymentTransaction.findUnique.mockResolvedValue({
      id: 'tx-002',
      transactionReference: 'TXN_FR_002',
      status: PAYMENT_TRANSACTION_STATUS.INITIALIZED,
      provider: PAYMENT_PROVIDER.STRIPE,
      amountDecimal: 250,
      currency: 'USD',
    });

    mockAdapter.verifyPayment.mockResolvedValue({
      isSuccessful: true,
      status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      amountDecimal: 250,
      currency: 'USD',
      transactionReference: 'TXN_FR_002',
      providerTransactionId: 'pi_mock_123',
      paymentMethodType: 'card',
      paymentChannel: 'stripe_elements',
      paidAt: new Date(),
    });

    transactionService.transitionStatus.mockResolvedValue({
      id: 'tx-002',
      status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
    });

    const result = await service.verifyTransaction('TXN_FR_002');

    expect(result.isVerified).toBe(true);
    expect(result.status).toBe(PAYMENT_TRANSACTION_STATUS.SUCCEEDED);
    expect(transactionService.transitionStatus).toHaveBeenCalledWith(
      'tx-002',
      PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      expect.objectContaining({
        providerTransactionId: 'pi_mock_123',
      }),
      undefined,
    );
  });

  it('should flag REQUIRES_REVIEW if amount mismatch is detected between platform and provider', async () => {
    prisma.paymentTransaction.findUnique.mockResolvedValue({
      id: 'tx-003',
      transactionReference: 'TXN_FR_003',
      status: PAYMENT_TRANSACTION_STATUS.INITIALIZED,
      provider: PAYMENT_PROVIDER.PAYSTACK,
      amountDecimal: 500, // Expected $500
      currency: 'USD',
    });

    mockAdapter.verifyPayment.mockResolvedValue({
      isSuccessful: true,
      amountDecimal: 50, // Provider received only $50!
      currency: 'USD',
      transactionReference: 'TXN_FR_003',
      providerTransactionId: 'pstk_123',
    });

    const result = await service.verifyTransaction('TXN_FR_003');

    expect(result.isVerified).toBe(false);
    expect(result.status).toBe(PAYMENT_TRANSACTION_STATUS.REQUIRES_REVIEW);
    expect(transactionService.transitionStatus).toHaveBeenCalledWith(
      'tx-003',
      PAYMENT_TRANSACTION_STATUS.REQUIRES_REVIEW,
      expect.objectContaining({
        failureReason: expect.stringContaining('Amount mismatch'),
      }),
      undefined,
    );
  });

  it('should throw NotFoundException if reference does not exist', async () => {
    prisma.paymentTransaction.findUnique.mockResolvedValue(null);

    await expect(service.verifyTransaction('INVALID_REF')).rejects.toThrow(NotFoundException);
  });
});
