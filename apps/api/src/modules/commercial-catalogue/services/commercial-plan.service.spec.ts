// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL PLAN SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { CommercialPlanService } from './commercial-plan.service';
import { CommercialPriceBookService } from './commercial-price-book.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { COMMERCIAL_STATUS } from '@flowreach/shared';

describe('CommercialPlanService', () => {
  let service: CommercialPlanService;
  let prisma: any;
  let auditService: any;
  let priceBookService: any;

  beforeEach(async () => {
    prisma = {
      saasPlan: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      commercialPrice: {
        findFirst: jest.fn(),
      },
      commercialPlanVersion: {
        create: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    auditService = {
      log: jest.fn(),
    };

    priceBookService = {
      createPrice: jest.fn(),
      serializePrice: jest.fn((p) => p),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommercialPlanService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
        { provide: CommercialPriceBookService, useValue: priceBookService },
      ],
    }).compile();

    service = module.get<CommercialPlanService>(CommercialPlanService);
  });

  describe('createPlan', () => {
    it('should create a commercial plan extending SaasPlan', async () => {
      prisma.saasPlan.findUnique.mockResolvedValue(null);
      prisma.saasPlan.create.mockResolvedValue({
        id: 'plan-1',
        code: 'starter',
        name: 'Starter',
        category: 'starter',
        status: COMMERCIAL_STATUS.DRAFT,
        version: 1,
      });

      prisma.saasPlan.findFirst.mockResolvedValue({
        id: 'plan-1',
        code: 'starter',
        name: 'Starter',
        category: 'starter',
        status: COMMERCIAL_STATUS.DRAFT,
        version: 1,
        monthlyPrice: 29.0,
        annualPrice: 290.0,
        quarterlyPrice: 0,
        commercialPrices: [],
        eligibleAddons: [],
        planVersions: [],
      });

      const res = await service.createPlan(
        {
          code: 'starter',
          name: 'Starter',
          category: 'starter',
          description: 'Essential lead generation and workflow automation',
        },
        'user-1',
      );

      expect(res.id).toBe('plan-1');
      expect(prisma.saasPlan.create).toHaveBeenCalled();
      expect(auditService.log).toHaveBeenCalled();
    });

    it('should throw ConflictException if plan code already exists', async () => {
      prisma.saasPlan.findUnique.mockResolvedValue({ id: 'existing-plan' });

      await expect(
        service.createPlan({
          code: 'starter',
          name: 'Duplicate Starter',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('publishPlanVersion', () => {
    it('should create an immutable version snapshot and increment plan version', async () => {
      prisma.saasPlan.findFirst.mockResolvedValue({
        id: 'plan-1',
        code: 'professional',
        name: 'Professional',
        category: 'professional',
        version: 1,
        features: ['workflow.builder', 'workflow.execution'],
        limits: { monthlyExecutionLimit: 25000, maxConcurrentRuns: 15 },
        supportLevel: 'priority',
        commercialPrices: [{ id: 'p1', currency: 'USD', amountDecimal: 99.0 }],
        eligibleAddons: [],
        planVersions: [],
      });

      const mockVersionRecord = {
        id: 'ver-1',
        planId: 'plan-1',
        version: 2,
        changeReason: 'Q1 Enterprise price adjustment',
      };
      const mockUpdatedPlan = {
        id: 'plan-1',
        code: 'professional',
        version: 2,
        status: COMMERCIAL_STATUS.ACTIVE,
      };

      prisma.$transaction.mockResolvedValue([mockVersionRecord, mockUpdatedPlan]);

      const res = await service.publishPlanVersion(
        'plan-1',
        { changeReason: 'Q1 Enterprise price adjustment' },
        'user-admin-1',
      );

      expect(res.version.version).toBe(2);
      expect(prisma.$transaction).toHaveBeenCalled();
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          resource: 'CommercialPlanVersion',
          details: expect.objectContaining({
            version: 2,
          }),
        }),
      );
    });
  });

  describe('listPublicPlans', () => {
    it('should return only active public plans with prices formatted for target currency', async () => {
      prisma.saasPlan.findMany.mockResolvedValue([
        {
          id: 'plan-1',
          code: 'starter',
          name: 'Starter',
          category: 'starter',
          pricingModel: 'tiered',
          trialDurationDays: 14,
          features: ['workflow.builder'],
          limits: { maxUsers: 3 },
          supportLevel: 'standard',
          commercialPrices: [
            { id: 'price-usd', currency: 'USD', billingInterval: 'monthly', amountDecimal: 29.0 },
          ],
        },
      ]);

      const res = await service.listPublicPlans({ currency: 'USD' });

      expect(res).toHaveLength(1);
      expect(res[0].code).toBe('starter');
      expect(res[0].prices).toHaveLength(1);
      expect(res[0].prices[0].currency).toBe('USD');
    });
  });
});
