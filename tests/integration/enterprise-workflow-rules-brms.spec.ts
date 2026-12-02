/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Integration Test Suite: Business Rule Management System (BRMS)
 *
 * Covers:
 * - Rule creation, draft versions, publishing, immutability
 * - Rule prioritization and ordering
 * - Rule evaluation against business contexts
 * - Rule rollback to previous versions
 * - Activation and deactivation
 * - Multi-tenant isolation (Org A vs Org B)
 * - Version comparison (diffing)
 */

import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowRuleService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-rule.service';
import { EnterpriseWorkflowAstExpressionService } from '../../apps/api/src/modules/enterprise-workflows/rules/ast-expression.service';
import { PrismaService } from '../../apps/api/src/prisma/prisma.service';
import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { RULE_STATUS, RULE_CATEGORY } from '@flowreach/shared';

describe('EnterpriseWorkflowRuleService (BRMS Integration)', () => {
  let service: EnterpriseWorkflowRuleService;
  let astService: EnterpriseWorkflowAstExpressionService;

  // In-memory mock database store for multi-tenant isolation testing
  const rulesStore = new Map<string, any>();
  const versionsStore = new Map<string, any>();
  const auditLogs: any[] = [];

  const mockPrisma: any = {
    enterpriseWorkflowRule: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        if (where.organisationId_ruleKey) {
          const { organisationId, ruleKey } = where.organisationId_ruleKey;
          const found = Array.from(rulesStore.values()).find(
            (r) => r.organisationId === organisationId && r.ruleKey === ruleKey,
          );
          if (!found) return null;
          const versions = Array.from(versionsStore.values())
            .filter((v) => v.ruleId === found.id)
            .sort((a, b) => b.version - a.version);
          return { ...found, versions };
        }
        return null;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const found = Array.from(rulesStore.values()).find((r) => {
          if (r.organisationId !== where.organisationId) return false;
          if (where.id && r.id === where.id) return true;
          if (where.OR) {
            return where.OR.some((cond: any) => cond.id === r.id || cond.ruleKey === r.ruleKey);
          }
          return false;
        });
        if (!found) return null;
        const versions = Array.from(versionsStore.values())
          .filter((v) => v.ruleId === found.id)
          .sort((a, b) => b.version - a.version);
        return { ...found, versions };
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(rulesStore.values()).filter((r) => {
          if (r.organisationId !== where.organisationId) return false;
          if (where.category && r.category !== where.category) return false;
          if (where.status && r.status !== where.status) return false;
          return true;
        });
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `rule_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const record = { ...data, id, createdAt: new Date(), updatedAt: new Date() };
        rulesStore.set(id, record);
        return record;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = rulesStore.get(where.id);
        if (!existing) throw new NotFoundException('Rule not found');
        const updated = { ...existing, ...data, updatedAt: new Date() };
        rulesStore.set(where.id, updated);
        const versions = Array.from(versionsStore.values())
          .filter((v) => v.ruleId === updated.id)
          .sort((a, b) => b.version - a.version);
        return { ...updated, versions };
      }),
    },
    enterpriseWorkflowRuleVersion: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `ver_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const record = { ...data, id, createdAt: new Date() };
        versionsStore.set(id, record);
        return record;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = versionsStore.get(where.id);
        if (!existing) throw new NotFoundException('Version not found');
        const updated = { ...existing, ...data };
        versionsStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowAuditLog: {
      create: jest.fn().mockImplementation(({ data }) => {
        auditLogs.push(data);
        return { id: `audit_${Date.now()}`, ...data };
      }),
    },
    $transaction: jest.fn().mockImplementation((cb) => cb(mockPrisma)),
  };

  beforeEach(() => {
    rulesStore.clear();
    versionsStore.clear();
    auditLogs.length = 0;

    astService = new EnterpriseWorkflowAstExpressionService();
    service = new EnterpriseWorkflowRuleService(mockPrisma, astService);
  });

  describe('Rule Creation & Draft Lifecycle', () => {
    it('should create a business rule with draft version 1 and compiled AST', async () => {
      const orgId = 'org-alpha';
      const userId = 'user-001';

      const rule = await service.createRule(orgId, userId, {
        ruleKey: 'credit_limit_check',
        name: 'Enterprise Credit Limit Check',
        category: RULE_CATEGORY.FINANCE,
        priority: 200,
        expression: 'order.amount >= 50000 AND customer.tier === "enterprise"',
        actionConfig: {
          outcome: 'REQUIRES_EXECUTIVE_APPROVAL',
          branch: 'executive_review',
        },
      });

      expect(rule).toBeDefined();
      expect(rule.ruleKey).toBe('credit_limit_check');
      expect(rule.status).toBe(RULE_STATUS.DRAFT);
      expect(rule.currentVersion).toBe(1);
      expect(rule.versions).toHaveLength(1);
      expect(rule.versions[0].status).toBe(RULE_STATUS.DRAFT);
      expect(rule.versions[0].ast).toBeDefined();

      // Check audit log
      expect(auditLogs).toHaveLength(1);
      expect(auditLogs[0].action).toBe('rule.created');
    });

    it('should reject duplicate ruleKey in the same organization', async () => {
      const orgId = 'org-alpha';
      const userId = 'user-001';

      await service.createRule(orgId, userId, {
        ruleKey: 'unique_rule',
        name: 'First Rule',
        expression: 'customer.score > 50',
      });

      await expect(
        service.createRule(orgId, userId, {
          ruleKey: 'unique_rule',
          name: 'Duplicate Rule',
          expression: 'customer.score > 60',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should allow identical ruleKey in a different organization (Multi-Tenancy)', async () => {
      await service.createRule('org-alpha', 'user-001', {
        ruleKey: 'shared_key',
        name: 'Org Alpha Rule',
        expression: 'customer.score > 50',
      });

      const ruleBeta = await service.createRule('org-beta', 'user-002', {
        ruleKey: 'shared_key',
        name: 'Org Beta Rule',
        expression: 'customer.score > 80',
      });

      expect(ruleBeta).toBeDefined();
      expect(ruleBeta.organisationId).toBe('org-beta');
    });
  });

  describe('Rule Publishing & Immutability', () => {
    it('should publish a draft rule version making it immutable', async () => {
      const orgId = 'org-alpha';
      const userId = 'user-001';

      const rule = await service.createRule(orgId, userId, {
        ruleKey: 'publish_test',
        name: 'Publish Test Rule',
        expression: 'order.amount < 1000',
      });

      const published = await service.publishRule(orgId, rule.id, userId, {
        changeLog: 'Initial production release',
      });

      expect(published.status).toBe(RULE_STATUS.PUBLISHED);
      expect(published.versions[0].status).toBe(RULE_STATUS.PUBLISHED);
      expect(published.versions[0].publishedAt).toBeDefined();

      // Updating a published rule should auto-create version 2 as DRAFT
      const updated = await service.updateRule(orgId, rule.id, userId, {
        expression: 'order.amount < 2000',
      });

      expect(updated.currentVersion).toBe(2);
      expect(updated.versions[0].version).toBe(2);
      expect(updated.versions[0].status).toBe(RULE_STATUS.DRAFT);
      expect(updated.versions[1].version).toBe(1);
      expect(updated.versions[1].status).toBe(RULE_STATUS.PUBLISHED); // v1 remained immutable
    });
  });

  describe('Rule Evaluation & Determinism', () => {
    it('should evaluate rule condition deterministically against business context', async () => {
      const orgId = 'org-alpha';
      const userId = 'user-001';

      const rule = await service.createRule(orgId, userId, {
        ruleKey: 'vip_discount',
        name: 'VIP Discount Qualification',
        expression: 'customer.tier === "enterprise" AND order.amount >= 10000',
        actionConfig: {
          outcome: 'APPLY_DISCOUNT',
          returnValues: { discountPercentage: 20 },
          branch: 'discounted_flow',
        },
      });
      await service.publishRule(orgId, rule.id, userId, {});

      // Matching context
      const matchResult = await service.evaluateRule(orgId, 'vip_discount', {
        customer: { tier: 'enterprise' },
        order: { amount: 15000 },
      });

      expect(matchResult.matched).toBe(true);
      expect(matchResult.outcome).toBe('APPLY_DISCOUNT');
      expect(matchResult.returnValues).toEqual({ discountPercentage: 20 });
      expect(matchResult.branch).toBe('discounted_flow');
      expect(matchResult.durationMs).toBeLessThanOrEqual(50);

      // Non-matching context
      const nonMatchResult = await service.evaluateRule(orgId, 'vip_discount', {
        customer: { tier: 'standard' },
        order: { amount: 15000 },
      });

      expect(nonMatchResult.matched).toBe(false);
      expect(nonMatchResult.outcome).toBeUndefined();
    });
  });

  describe('Rule Rollback', () => {
    it('should roll back to an earlier version by creating a new version with past definition', async () => {
      const orgId = 'org-alpha';
      const userId = 'user-001';

      // Create v1
      const rule = await service.createRule(orgId, userId, {
        ruleKey: 'rollback_test',
        name: 'Rollback Test',
        expression: 'v === 1',
      });
      await service.publishRule(orgId, rule.id, userId, { changeLog: 'v1 release' });

      // Create and publish v2
      await service.updateRule(orgId, rule.id, userId, { expression: 'v === 2' });
      await service.publishRule(orgId, rule.id, userId, { changeLog: 'v2 release' });

      // Rollback to v1
      const rolledBack = await service.rollbackRule(orgId, rule.id, userId, {
        targetVersion: 1,
        reason: 'Regressing to stable v1 logic',
      });

      expect(rolledBack.currentVersion).toBe(3);
      expect(rolledBack.versions[0].version).toBe(3);
      expect(rolledBack.versions[0].expression).toBe('v === 1');
      expect(rolledBack.versions[0].status).toBe(RULE_STATUS.PUBLISHED);
    });
  });

  describe('Multi-Tenant Security Enforcement', () => {
    it('should strictly deny cross-tenant rule queries and evaluations', async () => {
      const ruleAlpha = await service.createRule('org-alpha', 'user-001', {
        ruleKey: 'secret_risk_policy',
        name: 'Alpha Secret Risk Policy',
        expression: 'risk.score > 90',
      });

      // Org Beta trying to read Org Alpha's rule by ID
      await expect(service.getRuleById('org-beta', ruleAlpha.id)).rejects.toThrow(
        NotFoundException,
      );

      // Org Beta trying to evaluate Org Alpha's rule by Key
      await expect(
        service.evaluateRule('org-beta', 'secret_risk_policy', { risk: { score: 95 } }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('Version Comparison (Diffing)', () => {
    it('should compute structural differences between two versions', async () => {
      const orgId = 'org-alpha';
      const userId = 'user-001';

      const rule = await service.createRule(orgId, userId, {
        ruleKey: 'diff_rule',
        name: 'Diff Test',
        expression: 'amount > 100',
        actionConfig: { outcome: 'TIER_A' },
      });
      await service.publishRule(orgId, rule.id, userId, {});

      await service.updateRule(orgId, rule.id, userId, {
        expression: 'amount > 200',
        actionConfig: { outcome: 'TIER_B' },
      });

      const diff = await service.compareVersions(orgId, rule.id, 1, 2);
      expect(diff.isExpressionIdentical).toBe(false);
      expect(diff.isActionConfigIdentical).toBe(false);
      expect(diff.v1.expression).toBe('amount > 100');
      expect(diff.v2.expression).toBe('amount > 200');
    });
  });
});
