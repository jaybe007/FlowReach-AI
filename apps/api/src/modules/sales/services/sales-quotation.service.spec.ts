import { Test, TestingModule } from '@nestjs/testing';
import { SalesQuotationService } from './sales-quotation.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { QuotationStatus, DISCOUNT_THRESHOLDS } from '@flowreach/shared';
import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

describe('SalesQuotationService', () => {
  let service: SalesQuotationService;

  const mockPrisma = {
    salesOpportunity: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    salesQuotation: {
      count: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    salesDiscountRequest: {
      create: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesQuotationService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<SalesQuotationService>(SalesQuotationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Precise Decimal Arithmetic Calculation', () => {
    it('should calculate line items, discounts, taxes and grand total using exact Decimal arithmetic without floating point errors', () => {
      // Classic JS float bug: 0.1 + 0.2 === 0.30000000000000004
      // Here: item 1: 3 units @ $19.99 = $59.97
      // Item 2: 2 units @ $0.10 = $0.20
      // Item 3: 1 unit @ $0.20 = $0.20
      // Subtotal = $60.37
      const items = [
        { description: 'Item 1', quantity: 3, unitPrice: 19.99, discountPercent: 0, taxRate: 10 },
        { description: 'Item 2', quantity: 2, unitPrice: 0.1, discountPercent: 0, taxRate: 0 },
        { description: 'Item 3', quantity: 1, unitPrice: 0.2, discountPercent: 0, taxRate: 0 },
      ];

      const result = service.calculateTotals(items, 5); // 5% overall discount

      // Subtotal = (3 * 19.99) + (2 * 0.10) + (1 * 0.20) = 59.97 + 0.20 + 0.20 = 60.37
      expect(result.subtotal.toFixed(2)).toBe('60.37');

      // Overall discount = 5% of 60.37 = 3.0185 -> rounds to 3.02
      expect(result.discountAmount.toFixed(2)).toBe('3.02');

      // Tax = 10% of 59.97 = 5.997 -> rounds to 6.00
      expect(result.taxAmount.toFixed(2)).toBe('6.00');

      // Grand Total = (60.37 - 3.02) + 6.00 = 63.35
      expect(result.grandTotal.toFixed(2)).toBe('63.35');
    });

    it('should apply per-item discount before tax calculation', () => {
      const items = [
        { description: 'Product A', quantity: 1, unitPrice: 100, discountPercent: 20, taxRate: 10 },
      ];
      // 100 with 20% discount = 80 net. Tax 10% of 80 = 8. Grand total = 88.
      const result = service.calculateTotals(items, 0);

      expect(result.subtotal.toFixed(2)).toBe('100.00');
      expect(result.discountAmount.toFixed(2)).toBe('20.00');
      expect(result.taxAmount.toFixed(2)).toBe('8.00');
      expect(result.grandTotal.toFixed(2)).toBe('88.00');
    });
  });

  describe('Discount Governance Thresholds', () => {
    it('should assign status DRAFT if discount is within rep authority limit (<= 15%)', async () => {
      mockPrisma.salesOpportunity.findFirst.mockResolvedValue({
        id: 'opp-1',
        currency: 'USD',
      });
      mockPrisma.salesQuotation.count.mockResolvedValue(0);
      mockPrisma.salesQuotation.create.mockImplementation(({ data }) => Promise.resolve({ id: 'quote-1', ...data }));
      mockPrisma.salesOpportunity.update.mockResolvedValue({});

      const quote = await service.createQuotation('org-1', 'user-1', {
        opportunityId: 'opp-1',
        items: [{ description: 'Standard Plan', quantity: 1, unitPrice: 1000 }],
        discountPercent: 10, // 10% <= 15%
      });

      expect(quote.status).toBe(QuotationStatus.DRAFT);
      expect(mockPrisma.salesDiscountRequest.create).not.toHaveBeenCalled();
    });

    it('should assign status PENDING_APPROVAL and auto-create SalesDiscountRequest if discount > 15%', async () => {
      mockPrisma.salesOpportunity.findFirst.mockResolvedValue({
        id: 'opp-1',
        currency: 'USD',
      });
      mockPrisma.salesQuotation.count.mockResolvedValue(1);
      mockPrisma.salesQuotation.create.mockImplementation(({ data }) => Promise.resolve({ id: 'quote-2', quotationNumber: 'QT-2026-0002', ...data }));
      mockPrisma.salesDiscountRequest.create.mockResolvedValue({ id: 'req-1' });
      mockPrisma.salesOpportunity.update.mockResolvedValue({});

      const quote = await service.createQuotation('org-1', 'user-1', {
        opportunityId: 'opp-1',
        items: [{ description: 'Enterprise Plan', quantity: 1, unitPrice: 2000 }],
        discountPercent: 25, // 25% > 15% rep limit
        notes: 'Strategic deal margin concession',
      });

      expect(quote.status).toBe(QuotationStatus.PENDING_APPROVAL);
      expect(mockPrisma.salesDiscountRequest.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organisationId: 'org-1',
            status: 'pending',
            requestedById: 'user-1',
          }),
        }),
      );
    });
  });

  describe('Quotation Immutability & Revisions', () => {
    it('should mark old quotation as revised and spawn new version (v+1)', async () => {
      const existing = {
        id: 'quote-old',
        organisationId: 'org-1',
        opportunityId: 'opp-1',
        quotationNumber: 'QT-2026-0005',
        versionNumber: 1,
        status: QuotationStatus.DRAFT,
        currency: 'USD',
        paymentTerms: '30_days_net',
        validUntil: new Date(),
        notes: 'Original',
        items: [],
      };

      mockPrisma.salesQuotation.findFirst.mockResolvedValue(existing);
      mockPrisma.salesQuotation.update.mockResolvedValue({ ...existing, status: QuotationStatus.REVISED });
      mockPrisma.salesQuotation.create.mockImplementation(({ data }) => Promise.resolve({ id: 'quote-new', ...data }));

      const revision = await service.reviseQuotation('org-1', 'user-1', 'quote-old', {
        opportunityId: 'opp-1',
        items: [{ description: 'Revised Scope Item', quantity: 2, unitPrice: 500 }],
        discountPercent: 5,
      });

      expect(mockPrisma.salesQuotation.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'quote-old' },
          data: { status: QuotationStatus.REVISED },
        }),
      );
      expect(revision.versionNumber).toBe(2);
      expect(revision.quotationNumber).toBe('QT-2026-0005-v2');
    });
  });
});
