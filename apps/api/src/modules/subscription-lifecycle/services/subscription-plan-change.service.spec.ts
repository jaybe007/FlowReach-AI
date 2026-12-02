// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION PLAN CHANGE SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { SubscriptionPlanChangeService } from './subscription-plan-change.service';
import { SubscriptionProvisioningService } from './subscription-provisioning.service';
import { CommercialPriceBookService } from '../../commercial-catalogue/services/commercial-price-book.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { ConflictException } from '@nestjs/common';
import { SUBSCRIPTION_STATUS, SUBSCRIPTION_CHANGE_TYPE } from '@flowreach/shared';

describe('SubscriptionPlanChangeService', () => {
  let service: SubscriptionPlanChangeService;
  let prisma: any;
  let auditService: any;
  let provisioningService: any;
  let priceBookService: any;

  beforeEach(async () => {
    prisma = {
      saasSubscription: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      saasPlan: {
        findFirst: jest.fn(),
      },
      commercialPrice: {
        findFirst: jest.fn(),
      },
      enterpriseWorkflow: {
        count: jest.fn().mockResolvedValue(5),
      },
      organisationMember: {
        count: jest.fn().mockResolvedValue(3),
      },
      enterpriseWorkflowQuota: {
        findUnique: jest.fn().mockResolvedValue({ executionsThisMonth: 1200 }),
      },
      subscriptionChangeRequest: {
        create: jest.fn(),
      },
      saasSubscriptionHistory: {
        create: jest.fn(),
      },
      subscriptionContractSnapshot: {
        create: jest.fn(),
      },
      $transaction: jest.fn((cb) => cb(prisma)),
    };

    auditService = {
      log: jest.fn(),
    };

    provisioningService = {
      provisionSubscription: jest.fn().mockResolvedValue({ success: true }),
    };

    priceBookService = {
      computePriceFinancials: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionPlanChangeService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
        { provide: SubscriptionProvisioningService, useValue: provisioningService },
        { provide: CommercialPriceBookService, useValue: priceBookService },
      ],
    }).compile();

    service = module.get<SubscriptionPlanChangeService>(SubscriptionPlanChangeService);
  });

  describe('previewPlanChange', () => {
    it('should compute exact prorated credits and charges', async () => {
      const now = new Date();
      const periodStart = new Date(now.getTime() - 10 * 86400000); // 10 days elapsed
      const periodEnd = new Date(now.getTime() + 20 * 86400000); // 20 days remaining

      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-upgrade-1',
        organisationId: 'org-1',
        currency: 'USD',
        billingCycle: 'monthly',
        currentPrice: 30.0,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        plan: { id: 'plan-starter', name: 'Starter Plan', code: 'starter', monthlyPrice: 30.0 },
      });

      prisma.saasPlan.findFirst.mockResolvedValue({
        id: 'plan-pro',
        name: 'Professional Plan',
        code: 'pro',
        monthlyPrice: 90.0,
        isActive: true,
        limits: { maxWorkflows: 50, maxSeats: 10, monthlyExecutionLimit: 50000 },
      });

      prisma.commercialPrice.findFirst.mockResolvedValue({
        amountDecimal: 90.0,
        amountMinorUnits: BigInt(9000),
      });

      const preview = await service.previewPlanChange('sub-upgrade-1', 'plan-pro');

      expect(preview.changeType).toBe('UPGRADE');
      expect(preview.sourcePlan.currentPrice).toBe(30.0);
      expect(preview.targetPlan.newPrice).toBe(90.0);
      expect(preview.prorationRatio).toBeGreaterThan(0.6);
      expect(preview.prorationRatio).toBeLessThan(0.7);
      expect(preview.netPayableOrCredit).toBeGreaterThan(0);
      expect(preview.impactAssessment.canApplyImmediately).toBe(true);
      expect(preview.impactAssessment.hasBlockers).toBe(false);
    });
  });

  describe('upgradePlan', () => {
    it('should execute immediate upgrade, create change request and trigger provisioning', async () => {
      const now = new Date();
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-1',
        organisationId: 'org-1',
        currency: 'USD',
        billingCycle: 'monthly',
        currentPrice: 29.0,
        status: SUBSCRIPTION_STATUS.ACTIVE,
        planId: 'plan-basic',
        currentPeriodStart: now,
        currentPeriodEnd: new Date(now.getTime() + 30 * 86400000),
        plan: { id: 'plan-basic', name: 'Basic', code: 'basic', monthlyPrice: 29.0 },
      });

      prisma.saasPlan.findFirst.mockResolvedValue({
        id: 'plan-ent',
        name: 'Enterprise',
        code: 'enterprise',
        version: 1,
        monthlyPrice: 299.0,
        isActive: true,
        limits: { maxWorkflows: 500, maxSeats: 100, monthlyExecutionLimit: 500000 },
      });

      prisma.commercialPrice.findFirst.mockResolvedValue({
        id: 'price-ent-usd',
        amountDecimal: 299.0,
        amountMinorUnits: BigInt(29900),
      });

      prisma.subscriptionChangeRequest.create.mockResolvedValue({ id: 'change-req-1' });
      prisma.saasSubscription.update.mockResolvedValue({
        id: 'sub-1',
        status: SUBSCRIPTION_STATUS.ACTIVE,
        planId: 'plan-ent',
      });

      const result = await service.upgradePlan('sub-1', {
        targetPlanId: 'plan-ent',
      });

      expect(result.success).toBe(true);
      expect(prisma.subscriptionChangeRequest.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            requestType: SUBSCRIPTION_CHANGE_TYPE.UPGRADE,
            targetPlanId: 'plan-ent',
            status: 'APPLIED',
          }),
        }),
      );
      expect(provisioningService.provisionSubscription).toHaveBeenCalledWith('sub-1', expect.anything());
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'subscription.upgraded' }),
      );
    });
  });

  describe('downgradePlan', () => {
    it('should block downgrade if active usage exceeds target plan limits without acknowledgement', async () => {
      const now = new Date();
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-2',
        organisationId: 'org-2',
        currency: 'USD',
        billingCycle: 'monthly',
        currentPrice: 200.0,
        status: SUBSCRIPTION_STATUS.ACTIVE,
        currentPeriodEnd: new Date(now.getTime() + 15 * 86400000),
        plan: { id: 'plan-large', name: 'Large', code: 'large', monthlyPrice: 200.0 },
      });

      prisma.saasPlan.findFirst.mockResolvedValue({
        id: 'plan-mini',
        name: 'Mini Plan',
        code: 'mini',
        version: 1,
        monthlyPrice: 20.0,
        isActive: true,
        limits: { maxWorkflows: 2, maxSeats: 1 }, // Limits lower than current usage (5 workflows, 3 members)
      });

      prisma.commercialPrice.findFirst.mockResolvedValue({
        amountDecimal: 20.0,
        amountMinorUnits: BigInt(2000),
      });

      // Without confirmation acknowledgement, should throw ConflictException
      await expect(
        service.downgradePlan('sub-2', {
          targetPlanId: 'plan-mini',
          confirmUsageLossAcknowledgement: false,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should schedule downgrade for end of period when acknowledged', async () => {
      const now = new Date();
      const periodEnd = new Date(now.getTime() + 15 * 86400000);

      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-3',
        organisationId: 'org-3',
        currency: 'USD',
        billingCycle: 'monthly',
        currentPrice: 100.0,
        status: SUBSCRIPTION_STATUS.ACTIVE,
        currentPeriodEnd: periodEnd,
        plan: { id: 'plan-large', name: 'Large', code: 'large', monthlyPrice: 100.0 },
      });

      prisma.saasPlan.findFirst.mockResolvedValue({
        id: 'plan-mini',
        name: 'Mini Plan',
        code: 'mini',
        version: 1,
        monthlyPrice: 20.0,
        isActive: true,
        limits: { maxWorkflows: 2, maxSeats: 1 },
      });

      prisma.commercialPrice.findFirst.mockResolvedValue({
        id: 'price-mini-usd',
        amountDecimal: 20.0,
        amountMinorUnits: BigInt(2000),
      });

      prisma.subscriptionChangeRequest.create.mockResolvedValue({ id: 'change-down-1' });

      const result = await service.downgradePlan('sub-3', {
        targetPlanId: 'plan-mini',
        confirmUsageLossAcknowledgement: true,
      });

      expect(result.success).toBe(true);
      expect(result.isImmediate).toBe(false);
      expect(result.scheduledEffectiveDate).toEqual(periodEnd);
      expect(prisma.subscriptionChangeRequest.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            requestType: SUBSCRIPTION_CHANGE_TYPE.DOWNGRADE,
            status: 'SCHEDULED',
          }),
        }),
      );
    });
  });
});
