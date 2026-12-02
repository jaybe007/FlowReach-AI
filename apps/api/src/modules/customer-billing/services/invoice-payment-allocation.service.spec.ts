// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: PAYMENT ALLOCATION UNIT TESTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { InvoicePaymentAllocationService } from './invoice-payment-allocation.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { INVOICE_STATUS, PAYMENT_ALLOCATION_STATUS } from '@flowreach/shared';

describe('InvoicePaymentAllocationService', () => {
  let service: InvoicePaymentAllocationService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      paymentTransaction: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      saasInvoice: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      invoicePaymentAllocation: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      billingAuditEvent: {
        create: jest.fn().mockResolvedValue({ id: 'audit-01' }),
      },
      $transaction: jest.fn((callback) => callback(prisma)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvoicePaymentAllocationService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<InvoicePaymentAllocationService>(InvoicePaymentAllocationService);
  });

  describe('allocatePayment', () => {
    const orgId = 'org-1';

    it('should allocate payment funds to invoice and transition to PAID when balance reaches zero', async () => {
      const mockTx = {
        id: 'tx-01',
        transactionReference: 'TXN_FR_1001',
        organisationId: orgId,
        status: 'SUCCESSFUL',
        currency: 'USD',
        amountMinorUnits: BigInt(15000), // $150.00
        provider: 'STRIPE',
        invoiceAllocations: [],
      };

      const mockInvoice = {
        id: 'inv-01',
        invoiceNumber: 'INV-2026-000010',
        organisationId: orgId,
        status: INVOICE_STATUS.ISSUED,
        currency: 'USD',
        totalMinorUnits: BigInt(15000),
        amountPaidMinorUnits: BigInt(0),
        balanceDueMinorUnits: BigInt(15000),
        paidAt: null,
      };

      prisma.paymentTransaction.findUnique.mockResolvedValue(mockTx);
      prisma.saasInvoice.findUnique.mockResolvedValue(mockInvoice);

      prisma.invoicePaymentAllocation.create.mockResolvedValue({
        id: 'alloc-01',
        invoiceId: mockInvoice.id,
        transactionId: mockTx.id,
        allocatedAmountMinorUnits: BigInt(15000),
        status: PAYMENT_ALLOCATION_STATUS.ALLOCATED,
      });

      prisma.saasInvoice.update.mockResolvedValue({
        ...mockInvoice,
        amountPaidMinorUnits: BigInt(15000),
        balanceDueMinorUnits: BigInt(0),
        status: INVOICE_STATUS.PAID,
        paidAt: new Date(),
      });

      const result = await service.allocatePayment(
        {
          transactionId: 'tx-01',
          invoiceId: 'inv-01',
          amountDecimal: 150.0,
        },
        orgId,
      );

      expect(result.updatedInvoice.status).toBe(INVOICE_STATUS.PAID);
      expect(result.updatedInvoice.balanceDueMinorUnits).toBe(BigInt(0));
      expect(prisma.billingAuditEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'billing.payment_allocated',
          }),
        }),
      );
    });

    it('should transition invoice to PARTIALLY_PAID when payment is less than total balance', async () => {
      const mockTx = {
        id: 'tx-02',
        transactionReference: 'TXN_FR_1002',
        organisationId: orgId,
        status: 'SUCCESSFUL',
        currency: 'USD',
        amountMinorUnits: BigInt(5000), // $50.00
        provider: 'PAYSTACK',
        invoiceAllocations: [],
      };

      const mockInvoice = {
        id: 'inv-02',
        invoiceNumber: 'INV-2026-000020',
        organisationId: orgId,
        status: INVOICE_STATUS.ISSUED,
        currency: 'USD',
        totalMinorUnits: BigInt(10000), // $100.00
        amountPaidMinorUnits: BigInt(0),
        balanceDueMinorUnits: BigInt(10000),
        paidAt: null,
      };

      prisma.paymentTransaction.findUnique.mockResolvedValue(mockTx);
      prisma.saasInvoice.findUnique.mockResolvedValue(mockInvoice);

      prisma.invoicePaymentAllocation.create.mockResolvedValue({
        id: 'alloc-02',
        invoiceId: mockInvoice.id,
        transactionId: mockTx.id,
        allocatedAmountMinorUnits: BigInt(5000),
        status: PAYMENT_ALLOCATION_STATUS.ALLOCATED,
      });

      prisma.saasInvoice.update.mockResolvedValue({
        ...mockInvoice,
        amountPaidMinorUnits: BigInt(5000),
        balanceDueMinorUnits: BigInt(5000),
        status: INVOICE_STATUS.PARTIALLY_PAID,
      });

      const result = await service.allocatePayment(
        {
          transactionId: 'tx-02',
          invoiceId: 'inv-02',
          amountDecimal: 50.0,
        },
        orgId,
      );

      expect(result.updatedInvoice.status).toBe(INVOICE_STATUS.PARTIALLY_PAID);
      expect(result.updatedInvoice.balanceDueMinorUnits).toBe(BigInt(5000));
    });

    it('should reject allocation if transaction is not in SUCCESSFUL status', async () => {
      prisma.paymentTransaction.findUnique.mockResolvedValue({
        id: 'tx-pending',
        organisationId: orgId,
        status: 'PENDING',
        invoiceAllocations: [],
      });

      await expect(
        service.allocatePayment(
          { transactionId: 'tx-pending', invoiceId: 'inv-01' },
          orgId,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject allocation if allocated amount exceeds remaining invoice balance', async () => {
      const mockTx = {
        id: 'tx-03',
        transactionReference: 'TXN_FR_1003',
        organisationId: orgId,
        status: 'SUCCESSFUL',
        currency: 'USD',
        amountMinorUnits: BigInt(50000), // $500.00
        provider: 'STRIPE',
        invoiceAllocations: [],
      };

      const mockInvoice = {
        id: 'inv-03',
        invoiceNumber: 'INV-2026-000030',
        organisationId: orgId,
        status: INVOICE_STATUS.ISSUED,
        currency: 'USD',
        totalMinorUnits: BigInt(10000),
        balanceDueMinorUnits: BigInt(10000), // $100.00
        amountPaidMinorUnits: BigInt(0),
      };

      prisma.paymentTransaction.findUnique.mockResolvedValue(mockTx);
      prisma.saasInvoice.findUnique.mockResolvedValue(mockInvoice);

      // Attempting to allocate $200 to a $100 invoice
      await expect(
        service.allocatePayment(
          { transactionId: 'tx-03', invoiceId: 'inv-03', amountDecimal: 200.0 },
          orgId,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('reverseAllocation', () => {
    it('should reverse allocation, restore invoice balance due, and record audit event', async () => {
      const mockAllocation = {
        id: 'alloc-rev-01',
        organisationId: 'org-1',
        status: PAYMENT_ALLOCATION_STATUS.ALLOCATED,
        allocatedAmountMinorUnits: BigInt(5000),
        invoice: {
          id: 'inv-rev-01',
          organisationId: 'org-1',
          invoiceNumber: 'INV-2026-000050',
          currency: 'USD',
          amountPaidMinorUnits: BigInt(5000),
          balanceDueMinorUnits: BigInt(0),
          dueDate: new Date(Date.now() + 86400000), // future
        },
        transaction: {
          id: 'tx-01',
        },
      };

      prisma.invoicePaymentAllocation.findUnique.mockResolvedValue(mockAllocation);
      prisma.invoicePaymentAllocation.update.mockResolvedValue({
        ...mockAllocation,
        status: PAYMENT_ALLOCATION_STATUS.REVERSED,
      });

      prisma.saasInvoice.update.mockResolvedValue({
        ...mockAllocation.invoice,
        amountPaidMinorUnits: BigInt(0),
        balanceDueMinorUnits: BigInt(5000),
        status: INVOICE_STATUS.ISSUED,
      });

      const res = await service.reverseAllocation('alloc-rev-01', 'org-1', 'admin-01', 'Refund processed');

      expect(res.updatedAllocation.status).toBe(PAYMENT_ALLOCATION_STATUS.REVERSED);
      expect(res.updatedInvoice.status).toBe(INVOICE_STATUS.ISSUED);
      expect(res.updatedInvoice.balanceDueMinorUnits).toBe(BigInt(5000));
    });
  });
});
