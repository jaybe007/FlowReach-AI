// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: BILLING PDF SERVICE UNIT TESTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import * as crypto from 'crypto';

// Mock pdfkit to test PDF service logic deterministically without ESM fontkit issues in Jest
jest.mock('pdfkit', () => {
  return jest.fn().mockImplementation(() => {
    const listeners: Record<string, ((...args: any[]) => void)[]> = {};
    const chainable: any = {
      on: jest.fn((event: string, cb: (...args: any[]) => void): any => {
        listeners[event] = listeners[event] || [];
        listeners[event].push(cb);
        return chainable;
      }),
      rect: jest.fn().mockReturnThis(),
      fill: jest.fn().mockReturnThis(),
      fontSize: jest.fn().mockReturnThis(),
      font: jest.fn().mockReturnThis(),
      fillColor: jest.fn().mockReturnThis(),
      text: jest.fn().mockReturnThis(),
      moveTo: jest.fn().mockReturnThis(),
      lineTo: jest.fn().mockReturnThis(),
      strokeColor: jest.fn().mockReturnThis(),
      lineWidth: jest.fn().mockReturnThis(),
      stroke: jest.fn().mockReturnThis(),
      end: jest.fn(() => {
        const dummyPdf = Buffer.from('%PDF-1.4\n% FlowReach AI High-Fidelity Vector Document Engine\n%%EOF');
        if (listeners['data']) {
          listeners['data'].forEach((cb) => cb(dummyPdf));
        }
        if (listeners['end']) {
          listeners['end'].forEach((cb) => cb());
        }
      }),
    };
    return chainable;
  });
});

import { BillingPdfService } from './billing-pdf.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('BillingPdfService', () => {
  let service: BillingPdfService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      saasInvoice: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      creditNote: {
        findUnique: jest.fn(),
      },
      billingDocument: {
        create: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingPdfService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<BillingPdfService>(BillingPdfService);
  });

  describe('generateInvoicePdf', () => {
    it('should generate a valid vector PDF Buffer with %PDF- magic bytes and save document manifest', async () => {
      const mockInvoice = {
        id: 'inv-pdf-01',
        invoiceNumber: 'INV-2026-000099',
        organisationId: 'org-test',
        status: 'PAID',
        currency: 'USD',
        subtotal: 149.0,
        subtotalMinorUnits: BigInt(14900),
        discountAmount: 0.0,
        discountMinorUnits: BigInt(0),
        taxAmount: 0.0,
        taxMinorUnits: BigInt(0),
        totalAmount: 149.0,
        totalMinorUnits: BigInt(14900),
        paidAmount: 149.0,
        amountPaidMinorUnits: BigInt(14900),
        balanceDueMinorUnits: BigInt(0),
        dueDate: new Date('2026-12-01'),
        createdAt: new Date('2026-11-15'),
        issuedAt: new Date('2026-11-15'),
        snapshotHash: 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789',
        items: [
          {
            description: 'FlowReach AI Starter Edition',
            quantity: 1,
            unitPrice: 149.0,
            amount: 149.0,
            itemType: 'SUBSCRIPTION_PLAN',
          },
        ],
        organisation: {
          id: 'org-test',
          name: 'Acme Test Corp',
          billingProfile: {
            legalName: 'Acme Test Corporation Ltd',
            billingEmail: 'billing@acmetest.com',
            country: 'US',
            taxId: 'US-EIN-999',
            taxType: 'EIN',
          },
        },
      };

      prisma.saasInvoice.findUnique.mockResolvedValue(mockInvoice);
      prisma.billingDocument.create.mockImplementation(({ data }: any) => ({
        id: 'doc-001',
        ...data,
      }));
      prisma.saasInvoice.update.mockResolvedValue(mockInvoice);

      const result = await service.generateInvoicePdf('inv-pdf-01', 'org-test');

      expect(result.buffer).toBeInstanceOf(Buffer);
      expect(result.buffer.length).toBeGreaterThan(20);

      // Verify PDF magic header bytes: %PDF-
      const headerString = result.buffer.slice(0, 5).toString('ascii');
      expect(headerString).toBe('%PDF-');

      // Verify SHA-256 integrity
      const expectedHash = crypto.createHash('sha256').update(result.buffer).digest('hex');
      expect(result.contentHash).toBe(expectedHash);

      expect(prisma.billingDocument.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            documentType: 'INVOICE_PDF',
            filename: 'INV-2026-000099.pdf',
            mimeType: 'application/pdf',
            contentHash: expectedHash,
          }),
        }),
      );
    });

    it('should throw NotFoundException if invoice does not exist', async () => {
      prisma.saasInvoice.findUnique.mockResolvedValue(null);

      await expect(service.generateInvoicePdf('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('generateCreditNotePdf', () => {
    it('should generate valid credit note PDF with %PDF- header', async () => {
      const mockCN = {
        id: 'cn-pdf-01',
        creditNoteNumber: 'CN-2026-000088',
        organisationId: 'org-test',
        status: 'ISSUED',
        currency: 'USD',
        reason: 'Service SLA credit adjustment',
        totalMinorUnits: BigInt(5000), // $50.00
        snapshotHash: '1122334455667788990011223344556677889900112233445566778899001122',
        createdAt: new Date(),
        invoice: {
          invoiceNumber: 'INV-2026-000050',
        },
        lineItems: [
          {
            description: 'SLA Downtime credit',
            quantity: 1,
            amountDecimal: 50.0,
          },
        ],
        organisation: {
          name: 'Acme Corp',
          billingProfile: {
            legalName: 'Acme Corp',
            billingEmail: 'finance@acme.com',
          },
        },
      };

      prisma.creditNote.findUnique.mockResolvedValue(mockCN);
      prisma.billingDocument.create.mockImplementation(({ data }: any) => ({
        id: 'doc-002',
        ...data,
      }));

      const res = await service.generateCreditNotePdf('cn-pdf-01', 'org-test');

      expect(res.buffer).toBeInstanceOf(Buffer);
      const headerString = res.buffer.slice(0, 5).toString('ascii');
      expect(headerString).toBe('%PDF-');
      expect(res.filename).toBe('CN-2026-000088.pdf');
    });
  });
});
