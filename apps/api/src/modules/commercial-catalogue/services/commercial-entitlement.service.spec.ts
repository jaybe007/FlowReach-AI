// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL ENTITLEMENT SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { CommercialEntitlementService } from './commercial-entitlement.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { ConflictException } from '@nestjs/common';
import {
  COMMERCIAL_STATUS,
  CANONICAL_FEATURE_KEYS,
  FEATURE_CATEGORY,
  FEATURE_VALUE_TYPE,
} from '@flowreach/shared';

describe('CommercialEntitlementService', () => {
  let service: CommercialEntitlementService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      commercialFeature: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      saasPlan: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
      },
      saasSubscription: {
        findFirst: jest.fn(),
      },
      saasEntitlement: {
        findMany: jest.fn(),
      },
    };

    auditService = {
      log: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommercialEntitlementService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<CommercialEntitlementService>(CommercialEntitlementService);
  });

  describe('createFeature', () => {
    it('should register a feature in the catalogue and log audit event', async () => {
      prisma.commercialFeature.findUnique.mockResolvedValue(null);
      prisma.commercialFeature.create.mockImplementation((args: any) => ({
        id: 'feat-1',
        ...args.data,
      }));

      const res = await service.createFeature(
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER,
          name: 'Visual Workflow Studio',
          category: FEATURE_CATEGORY.WORKFLOW,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
        },
        'user-1',
      );

      expect(res.id).toBe('feat-1');
      expect(res.featureKey).toBe(CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER);
      expect(prisma.commercialFeature.create).toHaveBeenCalled();
      expect(auditService.log).toHaveBeenCalled();
    });

    it('should throw ConflictException if featureKey already exists', async () => {
      prisma.commercialFeature.findUnique.mockResolvedValue({ id: 'existing' });

      await expect(
        service.createFeature({
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER,
          name: 'Duplicate',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('getPlanFeatureMatrix', () => {
    it('should generate cross-plan feature and quota comparison matrix', async () => {
      prisma.saasPlan.findMany.mockResolvedValue([
        {
          id: 'p1',
          code: 'starter',
          name: 'Starter',
          category: 'starter',
          sortOrder: 1,
          features: [CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER],
          limits: { monthlyExecutionLimit: 5000, maxConcurrentRuns: 5 },
        },
        {
          id: 'p2',
          code: 'professional',
          name: 'Professional',
          category: 'professional',
          sortOrder: 2,
          features: [
            CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER,
            CANONICAL_FEATURE_KEYS.WORKFLOW_AI_GENERATION,
          ],
          limits: { monthlyExecutionLimit: 25000, maxConcurrentRuns: 15 },
        },
      ]);

      prisma.commercialFeature.findMany.mockResolvedValue([
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER,
          name: 'Visual Workflow Builder',
          category: 'workflow',
          valueType: 'boolean',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_AI_GENERATION,
          name: 'AI Workflow Synthesis',
          category: 'ai',
          valueType: 'boolean',
        },
      ]);

      const matrix = await service.getPlanFeatureMatrix();

      expect(matrix.plans).toHaveLength(2);
      expect(matrix.features).toHaveLength(2);

      // Starter has workflow.builder but not ai_generation
      const builderFeat = matrix.features.find(
        (f) => f.featureKey === CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER,
      );
      expect(builderFeat?.planValues['starter']).toBe(true);
      expect(builderFeat?.planValues['professional']).toBe(true);

      const aiFeat = matrix.features.find(
        (f) => f.featureKey === CANONICAL_FEATURE_KEYS.WORKFLOW_AI_GENERATION,
      );
      expect(aiFeat?.planValues['starter']).toBe(false);
      expect(aiFeat?.planValues['professional']).toBe(true);

      // Quotas check
      expect(matrix.quotas.length).toBeGreaterThan(0);
      const runQuota = matrix.quotas.find((q) => q.quotaKey === 'monthlyExecutionLimit');
      expect(runQuota?.planValues['starter']).toBe(5000);
      expect(runQuota?.planValues['professional']).toBe(25000);
    });
  });

  describe('Phase 21 Integration & Safe Defaults', () => {
    it('should verify workflow feature access considering plan and admin overrides', async () => {
      prisma.saasSubscription.findFirst.mockResolvedValue({
        id: 'sub-1',
        plan: {
          code: 'starter',
          features: [CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER],
          limits: { maxConcurrentRuns: 5 },
        },
      });

      // Admin explicitly granted SAGA override
      prisma.saasEntitlement.findMany.mockResolvedValue([
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_SAGA,
          isEnabled: true,
          expiresAt: null,
        },
      ]);

      const hasBuilder = await service.checkWorkflowFeature(
        'org-1',
        CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER,
      );
      const hasSaga = await service.checkWorkflowFeature(
        'org-1',
        CANONICAL_FEATURE_KEYS.WORKFLOW_SAGA,
      );
      const hasCustomConnectors = await service.checkWorkflowFeature(
        'org-1',
        CANONICAL_FEATURE_KEYS.WORKFLOW_CUSTOM_CONNECTORS,
      );

      expect(hasBuilder).toBe(true);
      expect(hasSaga).toBe(true);
      expect(hasCustomConnectors).toBe(false); // safe default fallback
    });

    it('should return safe default quota ceiling if plan or tenant has no explicit limit', async () => {
      prisma.saasSubscription.findFirst.mockResolvedValue(null);
      prisma.saasPlan.findFirst.mockResolvedValue(null);
      prisma.saasEntitlement.findMany.mockResolvedValue([]);

      const concurrency = await service.checkWorkflowQuota('org-fresh', 'maxConcurrentRuns');
      const monthlyRuns = await service.checkWorkflowQuota('org-fresh', 'monthlyExecutionLimit');

      expect(concurrency).toBe(25); // default Phase 21 ceiling
      expect(monthlyRuns).toBe(10000); // default Phase 21 allowance
    });
  });
});
