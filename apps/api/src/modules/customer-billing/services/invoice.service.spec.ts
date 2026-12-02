// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: INVOICE SERVICE UNIT TESTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { InvoiceService, canonicalizeJson } from './invoice.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { INVOICE_STATUS } from '@flowreach/shared';
import * as crypto from 'crypto';

describe('InvoiceService', () => {
  let service: InvoiceService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      invoiceSequence: {
        upsert: jest.fn(),
      },
      saasInvoice: {
        create: jest.fn(),
        update: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      organisation: {
        findUnique: jest.fn(),
      },
      billingProfile: {
        findUnique: jest.fn(),
      },
      saasSubscription: {
        findFirst: jest.fn(),
      },
      invoicePaymentAllocation: {
        findMany: jest.fn(),
      },
      billingContact: {
        findMany: jest.fn(),
      },
      billingAuditEvent: {
        create: jest.fn().mockResolvedValue({ id: 'audit-01' }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvoiceService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<InvoiceService>(InvoiceService);
  });

  describe('generateInvoiceNumber', () => {
    it('should generate properly padded invoice numbers using InvoiceSequence', async () => {
      prisma.invoiceSequence.upsert.mockResolvedValue({
        currentNumber: 42,
        padding: 6,
      });

      const invNumber = await service.generateInvoiceNumber('org-123', 'INV');
      const year = new Date().getFullYear();

      expect(invNumber).toBe(`INV-${year}-000042`);
      expect(prisma.invoiceSequence.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organisationId_prefix_year: {
              organisationId: 'org-123',
              prefix: 'INV',
              year,
            },
          },
          update: { currentNumber: { increment: 1 } },
        }),
      );
    });
  });

  describe('createInvoice', () => {
    it('should compute exact minor units for line items, subtotal, and balance due', async () => {
      const orgId = 'org-abc';
      prisma.organisation.findUnique.mockResolvedValue({
        id: orgId,
        name: 'Enterprise Client Corp',
        billingProfile: {
          currency: 'USD',
          legalName: 'Enterprise Client Corp Ltd',
          billingEmail: 'billing@client.com',
          country: 'US',
        },
      });

      prisma.invoiceSequence.upsert.mockResolvedValue({
        currentNumber: 1,
        padding: 6,
      });

      const year = new Date().getFullYear();
      const mockCreatedInvoice = {
        id: 'inv-uuid-1',
        invoiceNumber: `INV-${year}-000001`,
        organisationId: orgId,
        status: INVOICE_STATUS.DRAFT,
        currency: 'USD',
        subtotalMinorUnits: BigInt(29900), // $299.00
        discountMinorUnits: BigInt(0),
        taxMinorUnits: BigInt(0), // Stage 6 tax boundary: tax is strictly 0
        totalMinorUnits: BigInt(29900),
        balanceDueMinorUnits: BigInt(29900),
        amountPaidMinorUnits: BigInt(0),
        items: [
          {
            id: 'item-1',
            description: 'FlowReach AI Enterprise Monthly',
            quantity: 1,
            unitPriceDecimal: 299.0,
            amountMinorUnits: BigInt(29900),
          },
        ],
      };

      prisma.saasInvoice.create.mockResolvedValue(mockCreatedInvoice);

      const invoice = await service.createInvoice(
        {
          items: [
            {
              description: 'FlowReach AI Enterprise Monthly',
              quantity: 1,
              unitPriceDecimal: 299.0,
            },
          ],
        },
        orgId,
      );

      expect(invoice.invoiceNumber).toBe(`INV-${year}-000001`);
      expect(invoice.totalMinorUnits).toBe(BigInt(29900));
      expect(invoice.taxMinorUnits).toBe(BigInt(0));
      expect(prisma.billingAuditEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'billing.invoice_created',
            organisationId: orgId,
          }),
        }),
      );
    });

    it('should throw BadRequestException if invoice has no line items', async () => {
      prisma.organisation.findUnique.mockResolvedValue({
        id: 'org-abc',
        name: 'Acme',
      });

      await expect(
        service.createInvoice({ items: [] }, 'org-abc'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('issueInvoice & snapshot immutability', () => {
    it('should transition DRAFT invoice to ISSUED and sign canonical JSON snapshot with SHA-256', async () => {
      const orgId = 'org-xyz';
      const mockInvoice = {
        id: 'inv-draft-01',
        invoiceNumber: 'INV-2026-000005',
        organisationId: orgId,
        status: INVOICE_STATUS.DRAFT,
        currency: 'USD',
        subtotal: 100,
        subtotalMinorUnits: BigInt(10000),
        discountAmount: 0,
        discountMinorUnits: BigInt(0),
        taxAmount: 0,
        taxMinorUnits: BigInt(0),
        totalAmount: 100,
        totalMinorUnits: BigInt(10000),
        dueDate: new Date('2026-12-15T00:00:00Z'),
        items: [
          {
            id: 'it-1',
            description: 'Add-on Pack',
            quantity: 1,
            unitPrice: 100,
            unitPriceMinorUnits: BigInt(10000),
            amount: 100,
            amountMinorUnits: BigInt(10000),
            itemType: 'SUBSCRIPTION_ADDON',
          },
        ],
        organisation: {
          id: orgId,
          name: 'Nexus Corp',
          billingProfile: {
            legalName: 'Nexus Corp Global',
            billingEmail: 'billing@nexus.com',
            country: 'US',
          },
        },
      };

      prisma.saasInvoice.findUnique.mockResolvedValue(mockInvoice);
      prisma.saasInvoice.update.mockImplementation(({ data }: any) => ({
        ...mockInvoice,
        ...data,
      }));

      const issued = await service.issueInvoice('inv-draft-01', orgId);

      expect(issued.status).toBe(INVOICE_STATUS.ISSUED);
      expect(issued.snapshotHash).toBeDefined();
      expect(issued.snapshotHash).toHaveLength(64); // SHA-256 hex string
      expect(issued.immutableSnapshot).toBeDefined();
      expect(prisma.billingAuditEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'billing.invoice_issued',
            invoiceId: 'inv-draft-01',
          }),
        }),
      );
    });

    it('should prevent issuing an invoice that is already in PAID status', async () => {
      prisma.saasInvoice.findUnique.mockResolvedValue({
        id: 'inv-paid-01',
        invoiceNumber: 'INV-2026-000001',
        status: INVOICE_STATUS.PAID,
        organisationId: 'org-1',
        organisation: { billingProfile: {} },
        items: [],
      });

      await expect(service.issueInvoice('inv-paid-01', 'org-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('voidInvoice', () => {
    it('should allow voiding an ISSUED invoice and record reason in audit trail', async () => {
      const mockInvoice = {
        id: 'inv-issued-01',
        invoiceNumber: 'INV-2026-000008',
        organisationId: 'org-test',
        status: INVOICE_STATUS.ISSUED,
        notes: null,
      };

      prisma.saasInvoice.findUnique.mockResolvedValue(mockInvoice);
      prisma.saasInvoice.update.mockImplementation(({ data }: any) => ({
        ...mockInvoice,
        ...data,
      }));

      const voided = await service.voidInvoice(
        'inv-issued-01',
        'Customer requested billing consolidation',
        'org-test',
        'admin-01',
      );

      expect(voided.status).toBe(INVOICE_STATUS.VOID);
      expect(voided.voidedAt).toBeDefined();
      expect(prisma.billingAuditEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'billing.invoice_voided',
          }),
        }),
      );
    });

    it('should disallow voiding a PAID invoice and instruct to issue a Credit Note', async () => {
      prisma.saasInvoice.findUnique.mockResolvedValue({
        id: 'inv-paid-02',
        invoiceNumber: 'INV-2026-000002',
        organisationId: 'org-test',
        status: INVOICE_STATUS.PAID,
      });

      await expect(
        service.voidInvoice('inv-paid-02', 'Accidental charge', 'org-test'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('canonicalizeJson', () => {
    it('should deterministically order JSON keys regardless of insertion sequence', () => {
      const obj1 = { z: 1, a: 2, m: { y: 10, b: 20 } };
      const obj2 = { a: 2, m: { b: 20, y: 10 }, z: 1 };

      const str1 = canonicalizeJson(obj1);
      const str2 = canonicalizeJson(obj2);

      expect(str1).toEqual(str2);
      expect(str1).toBe('{"a":2,"m":{"b":20,"y":10},"z":1}');
    });
  });
});
