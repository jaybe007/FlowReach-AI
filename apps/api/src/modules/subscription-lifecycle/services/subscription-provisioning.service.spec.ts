// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION PROVISIONING SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { SubscriptionProvisioningService } from './subscription-provisioning.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { PROVISIONING_STATUS } from '@flowreach/shared';

describe('SubscriptionProvisioningService', () => {
  let service: SubscriptionProvisioningService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      saasSubscription: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      subscriptionProvisioningRecord: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        upsert: jest.fn().mockResolvedValue({ id: 'rec-1', status: PROVISIONING_STATUS.SUCCESS }),
      },
      saasEntitlement: {
        findMany: jest.fn().mockResolvedValue([]),
        upsert: jest.fn().mockResolvedValue({}),
      },
      enterpriseWorkflowQuota: {
        upsert: jest.fn().mockResolvedValue({}),
      },
      $transaction: jest.fn((cb) => cb(prisma)),
    };

    auditService = {
      log: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionProvisioningService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<SubscriptionProvisioningService>(SubscriptionProvisioningService);
  });

  describe('provisionSubscription', () => {
    it('should be idempotent and skip duplicate execution if already provisioned', async () => {
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-1',
        organisationId: 'org-1',
        planId: 'plan-pro',
        planVersionNumber: 1,
        plan: {
          id: 'plan-pro',
          code: 'professional',
          version: 1,
          features: ['workflow.unlimited', 'crm.leads'],
          limits: { monthlyExecutionLimit: 50000, maxConcurrentRuns: 30 },
        },
        addonAssignments: [],
      });

      prisma.subscriptionProvisioningRecord.findUnique.mockResolvedValue({
        id: 'rec-1',
        idempotencyKey: 'prov_sub-1_plan-pro_v1',
        status: PROVISIONING_STATUS.SUCCESS,
      });

      const result = await service.provisionSubscription('sub-1');

      expect(result.success).toBe(true);
      expect(result.isIdempotentHit).toBe(true);
      expect(prisma.enterpriseWorkflowQuota.upsert).not.toHaveBeenCalled();
    });

    it('should provision quotas and feature entitlements when not previously provisioned', async () => {
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-2',
        organisationId: 'org-2',
        planId: 'plan-ent',
        planVersionNumber: 2,
        currentPeriodStart: new Date('2026-01-01'),
        currentPeriodEnd: new Date('2026-12-31'),
        plan: {
          id: 'plan-ent',
          code: 'enterprise',
          name: 'Enterprise Plan',
          version: 2,
          features: ['workflow.custom_connectors', 'ai.insights'],
          limits: { monthlyExecutionLimit: 200000, maxConcurrentRuns: 75, aiTokensBudgetMonthly: 25000000 },
        },
        addonAssignments: [],
      });

      prisma.subscriptionProvisioningRecord.findUnique.mockResolvedValue(null);
      prisma.subscriptionProvisioningRecord.create.mockResolvedValue({ id: 'rec-2' });
      prisma.subscriptionProvisioningRecord.update.mockResolvedValue({ id: 'rec-2', status: PROVISIONING_STATUS.SUCCESS });

      const result = await service.provisionSubscription('sub-2');

      expect(result.success).toBe(true);
      expect(result.isIdempotentHit).toBe(false);

      // Verify Workflow Quotas upserted with Phase 21 model
      expect(prisma.enterpriseWorkflowQuota.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organisationId: 'org-2' },
          create: expect.objectContaining({
            organisationId: 'org-2',
            monthlyExecutionLimit: 200000,
            maxConcurrentRuns: 75,
            aiTokensBudgetMonthly: 25000000,
          }),
        }),
      );

      // Verify SaasSubscription provisioning status updated
      expect(prisma.saasSubscription.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'sub-2' },
          data: expect.objectContaining({
            provisioningStatus: PROVISIONING_STATUS.SUCCESS,
          }),
        }),
      );
    });
  });
});
