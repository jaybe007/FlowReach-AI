// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: PRICE BOOK SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { CommercialPriceBookService } from './commercial-price-book.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { ConflictException, BadRequestException, NotFoundException } from '@nestjs/common';
import { COMMERCIAL_STATUS } from '@flowreach/shared';

describe('CommercialPriceBookService', () => {
  let service: CommercialPriceBookService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      commercialPrice: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };

    auditService = {
      log: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommercialPriceBookService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<CommercialPriceBookService>(CommercialPriceBookService);
  });

  describe('Financial Minor-Unit Precision Calculations', () => {
    it('should compute exact integer minor units for USD ($29.00 -> 2900 cents)', () => {
      const res = service.computePriceFinancials('USD', 29.0, 'monthly');
      expect(res.amountMinorUnits).toBe(BigInt(2900));
      expect(res.displayFormatted).toBe('$29.00 / month');
    });

    it('should compute exact integer minor units for NGN (₦45,000.00 -> 4500000 kobo)', () => {
      const res = service.computePriceFinancials('NGN', 45000.0, 'monthly');
      expect(res.amountMinorUnits).toBe(BigInt(4500000));
      expect(res.displayFormatted).toContain('45,000.00 / month');
    });

    it('should throw BadRequestException if amount is negative', () => {
      expect(() => service.computePriceFinancials('USD', -10, 'monthly')).toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for unsupported currency code', () => {
      expect(() => service.computePriceFinancials('XYZ' as any, 100, 'monthly')).toThrow(
        BadRequestException,
      );
    });
  });

  describe('createPrice', () => {
    it('should create price entry when no active price duplicate exists', async () => {
      prisma.commercialPrice.findFirst.mockResolvedValue(null);
      prisma.commercialPrice.create.mockImplementation((args: any) => ({
        id: 'price-1',
        ...args.data,
      }));

      const res = await service.createPrice(
        {
          planId: 'plan-starter',
          currency: 'USD',
          billingInterval: 'monthly',
          amountDecimal: 29.0,
        },
        'user-1',
      );

      expect(res.id).toBe('price-1');
      expect(res.amountDecimal).toBe(29);
      expect(res.amountMinorUnits).toBe('2900');
      expect(auditService.log).toHaveBeenCalled();
    });

    it('should throw ConflictException if duplicate active price already exists for plan and currency', async () => {
      prisma.commercialPrice.findFirst.mockResolvedValue({
        id: 'existing-price',
        status: COMMERCIAL_STATUS.ACTIVE,
      });

      await expect(
        service.createPrice({
          planId: 'plan-starter',
          currency: 'USD',
          billingInterval: 'monthly',
          amountDecimal: 29.0,
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('retirePrice', () => {
    it('should mark price RETIRED with effectiveTo timestamp preserving auditability', async () => {
      prisma.commercialPrice.findUnique.mockResolvedValue({
        id: 'price-1',
        status: COMMERCIAL_STATUS.ACTIVE,
        planId: 'plan-starter',
        amountMinorUnits: BigInt(2900),
        amountDecimal: 29.0,
      });

      prisma.commercialPrice.update.mockResolvedValue({
        id: 'price-1',
        status: COMMERCIAL_STATUS.RETIRED,
        effectiveTo: new Date(),
        amountMinorUnits: BigInt(2900),
        amountDecimal: 29.0,
      });

      const res = await service.retirePrice('price-1', 'user-1');

      expect(res.status).toBe(COMMERCIAL_STATUS.RETIRED);
      expect(res.amountMinorUnits).toBe('2900');
      expect(auditService.log).toHaveBeenCalled();
    });
  });
});
