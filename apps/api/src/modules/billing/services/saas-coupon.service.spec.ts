import { Test, TestingModule } from '@nestjs/testing';
import { SaasCouponService } from './saas-coupon.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

describe('SaasCouponService', () => {
  let service: SaasCouponService;

  const mockPrisma = {
    saasCoupon: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    saasCouponRedemption: {
      upsert: jest.fn(),
    },
    saasPlan: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SaasCouponService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<SaasCouponService>(SaasCouponService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Coupon Validation & Discount Calculation', () => {
    it('should apply 20% discount correctly on $100.00 subtotal', async () => {
      mockPrisma.saasCoupon.findUnique.mockResolvedValue({
        id: 'coupon-1',
        code: 'LAUNCH20',
        name: 'Launch Discount',
        discountType: 'percentage',
        discountValue: new Prisma.Decimal(20),
        timesRedeemed: 5,
        maxRedemptions: 100,
        validFrom: new Date(Date.now() - 100000),
        validUntil: new Date(Date.now() + 1000000),
        applicablePlans: [],
        isActive: true,
      });

      const result = await service.validateAndApplyCoupon(
        { code: 'LAUNCH20', planId: 'plan-1' },
        100.0,
      );

      expect(result.discountAmount).toBe(20.0);
      expect(result.finalSubtotal).toBe(80.0);
    });

    it('should apply fixed discount ($50 off) correctly', async () => {
      mockPrisma.saasCoupon.findUnique.mockResolvedValue({
        id: 'coupon-2',
        code: 'SAVE50',
        name: 'Fifty Bucks Off',
        discountType: 'fixed_amount',
        discountValue: new Prisma.Decimal(50),
        timesRedeemed: 2,
        maxRedemptions: 50,
        validFrom: new Date(Date.now() - 100000),
        validUntil: new Date(Date.now() + 1000000),
        applicablePlans: [],
        isActive: true,
      });

      const result = await service.validateAndApplyCoupon(
        { code: 'SAVE50', planId: 'plan-2' },
        149.0,
      );

      expect(result.discountAmount).toBe(50.0);
      expect(result.finalSubtotal).toBe(99.0);
    });

    it('should throw BadRequestException if coupon has expired', async () => {
      mockPrisma.saasCoupon.findUnique.mockResolvedValue({
        id: 'coupon-expired',
        code: 'EXPIRED10',
        name: 'Expired Code',
        discountType: 'percentage',
        discountValue: new Prisma.Decimal(10),
        timesRedeemed: 10,
        maxRedemptions: 50,
        validFrom: new Date(Date.now() - 200000),
        validUntil: new Date(Date.now() - 10000), // in the past
        applicablePlans: [],
        isActive: true,
      });

      await expect(
        service.validateAndApplyCoupon({ code: 'EXPIRED10', planId: 'plan-1' }, 100.0),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
