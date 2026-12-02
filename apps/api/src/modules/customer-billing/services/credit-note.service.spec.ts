// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: CREDIT NOTE SERVICE UNIT TESTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { CreditNoteService } from './credit-note.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { CREDIT_NOTE_STATUS, INVOICE_STATUS } from '@flowreach/shared';

describe('CreditNoteService', () => {
  let service: CreditNoteService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      invoiceSequence: {
        upsert: jest.fn(),
      },
      saasInvoice: {
        findUnique: jest.fn(),
      },
      creditNote: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      billingAuditEvent: {
        create: jest.fn().mockResolvedValue({ id: 'audit-01' }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreditNoteService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CreditNoteService>(CreditNoteService);
  });

  describe('generateCreditNoteNumber', () => {
    it('should generate sequence numbers prefixed with CN-YEAR-', async () => {
      prisma.invoiceSequence.upsert.mockResolvedValue({
        currentNumber: 15,
        padding: 6,
      });

      const cnNumber = await service.generateCreditNoteNumber('org-100', 'CN');
      const year = new Date().getFullYear();

      expect(cnNumber).toBe(`CN-${year}-000015`);
    });
  });

  describe('createCreditNote', () => {
    const orgId = 'org-100';

    it('should successfully issue a credit note and sign its cryptographic snapshot', async () => {
      const mockInvoice = {
        id: 'inv-100',
        invoiceNumber: 'INV-2026-000100',
        organisationId: orgId,
        status: INVOICE_STATUS.ISSUED,
        currency: 'USD',
        totalMinorUnits: BigInt(20000), // $200.00
        creditNotes: [],
        items: [],
        organisation: { billingProfile: {} },
      };

      prisma.saasInvoice.findUnique.mockResolvedValue(mockInvoice);
      prisma.invoiceSequence.upsert.mockResolvedValue({ currentNumber: 1, padding: 6 });

      const year = new Date().getFullYear();
      const mockCreatedCN = {
        id: 'cn-uuid-01',
        creditNoteNumber: `CN-${year}-000001`,
        organisationId: orgId,
        invoiceId: mockInvoice.id,
        status: CREDIT_NOTE_STATUS.ISSUED,
        totalMinorUnits: BigInt(5000), // $50.00 credit
        snapshotHash: '1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        lineItems: [],
      };

      prisma.creditNote.create.mockResolvedValue(mockCreatedCN);

      const cn = await service.createCreditNote(
        {
          invoiceId: 'inv-100',
          reason: 'Goodwill satisfaction credit',
          amountDecimal: 50.0,
        },
        orgId,
        'user-admin',
      );

      expect(cn.creditNoteNumber).toBe(`CN-${year}-000001`);
      expect(cn.status).toBe(CREDIT_NOTE_STATUS.ISSUED);
      expect(prisma.billingAuditEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'billing.credit_note_issued',
          }),
        }),
      );
    });

    it('should reject credit note creation on DRAFT invoices', async () => {
      prisma.saasInvoice.findUnique.mockResolvedValue({
        id: 'inv-draft',
        organisationId: orgId,
        status: INVOICE_STATUS.DRAFT,
        creditNotes: [],
      });

      await expect(
        service.createCreditNote(
          { invoiceId: 'inv-draft', reason: 'Attempt on draft' },
          orgId,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject credit note exceeding remaining invoice total', async () => {
      const mockInvoice = {
        id: 'inv-limit',
        invoiceNumber: 'INV-2026-000200',
        organisationId: orgId,
        status: INVOICE_STATUS.PAID,
        currency: 'USD',
        totalMinorUnits: BigInt(10000), // $100.00
        creditNotes: [
          {
            id: 'cn-existing',
            status: CREDIT_NOTE_STATUS.ISSUED,
            totalMinorUnits: BigInt(8000), // $80.00 already credited
          },
        ],
      };

      prisma.saasInvoice.findUnique.mockResolvedValue(mockInvoice);

      // Attempting to credit $30 when only $20 is creditable
      await expect(
        service.createCreditNote(
          { invoiceId: 'inv-limit', reason: 'Excessive credit', amountDecimal: 30.0 },
          orgId,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
