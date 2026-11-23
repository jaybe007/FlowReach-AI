import { Test, TestingModule } from '@nestjs/testing';
import { SaasSubscriptionService } from './saas-subscription.service';
import { SaasPlanService } from './saas-plan.service';
import { SaasEntitlementService } from './saas-entitlement.service';
import { SaasInvoiceService } from './saas-invoice.service';
import { SaasCouponService } from './saas-coupon.service';
import { SaasTaxService } from './saas-tax.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

describe('SaasSubscriptionService', () => {
  let service: SaasSubscriptionService;

  const mockPrisma = {
    saasSubscription: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    saasSubscriptionHistory: {
      create: jest.fn(),
    },
    saasPlan: {
      findUnique: jest.fn(),
    },
  };

  const mockPlanService = {
    getPlanById: jest.fn(),
  };

  const mockEntitlementService = {
    syncEntitlementsFromPlan: jest.fn(),
  };

  const mockInvoiceService = {
    generateInvoice: jest.fn(),
  };

  const mockCouponService = {
    validateAndApplyCoupon: jest.fn(),
    recordRedemption: jest.fn(),
  };

  const mockTaxService = {
    getTaxForCountry: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SaasSubscriptionService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: SaasPlanService, useValue: mockPlanService },
        { provide: SaasEntitlementService, useValue: mockEntitlementService },
        { provide: SaasInvoiceService, useValue: mockInvoiceService },
        { provide: SaasCouponService, useValue: mockCouponService },
        { provide: SaasTaxService, useValue: mockTaxService },
      ],
    }).compile();

    service = module.get<SaasSubscriptionService>(SaasSubscriptionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Proration Calculation Engine', () => {
    it('should calculate unused credit and prorated due amount accurately', async () => {
      const now = new Date();
      // Subscription period: 30 days total, started 15 days ago, ending in 15 days
      const periodStart = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
      const periodEnd = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

      const currentSub = {
        currentPrice: new Prisma.Decimal(100.0),
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      };

      const newPlan = {
        monthlyPrice: new Prisma.Decimal(250.0),
        annualPrice: new Prisma.Decimal(2400.0),
      };

      const proration = await service.calculateProration(currentSub, newPlan, 'monthly');

      expect(proration.newCycleAmount).toBe(250.0);
      // Roughly 15 days out of 30 days = ~50% of $100 = ~$50 unused credit
      expect(proration.unusedCredit).toBeGreaterThanOrEqual(48);
      expect(proration.unusedCredit).toBeLessThanOrEqual(52);
      expect(proration.proratedDue).toBeGreaterThanOrEqual(198);
      expect(proration.proratedDue).toBeLessThanOrEqual(202);
    });
  });
});
