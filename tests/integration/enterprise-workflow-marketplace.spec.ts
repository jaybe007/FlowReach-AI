// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW MARKETPLACE INTEGRATION TEST SUITE
// Phase 21, Stage 13: Enterprise Workflow Marketplace, Sharing & Community Templates
// Tests: Search, Visibility Governance, Automated Sanitization, Isolated Import,
// Version Diffing, Sharing & Revocation, Community Reviews, Moderation & Security.
// ==============================================================================

import { BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { EnterpriseWorkflowMarketplacePublishingService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-marketplace-publishing.service';
import { EnterpriseWorkflowMarketplaceDiscoveryService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-marketplace-discovery.service';
import { EnterpriseWorkflowMarketplaceImportService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-marketplace-import.service';
import { EnterpriseWorkflowMarketplaceSharingService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-marketplace-sharing.service';
import { EnterpriseWorkflowMarketplaceReviewService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-marketplace-review.service';
import { EnterpriseWorkflowMarketplaceModerationService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-marketplace-moderation.service';
import {
  MARKETPLACE_STATUS,
  MARKETPLACE_VISIBILITY,
  MARKETPLACE_PERMISSION,
  MARKETPLACE_LICENSE,
  MARKETPLACE_MODERATION_ACTION,
  MARKETPLACE_REPORT_REASON,
} from '@flowreach/shared';

describe('Enterprise Workflow Marketplace (Phase 21, Stage 13)', () => {
  let publishingService: EnterpriseWorkflowMarketplacePublishingService;
  let discoveryService: EnterpriseWorkflowMarketplaceDiscoveryService;
  let importService: EnterpriseWorkflowMarketplaceImportService;
  let sharingService: EnterpriseWorkflowMarketplaceSharingService;
  let reviewService: EnterpriseWorkflowMarketplaceReviewService;
  let moderationService: EnterpriseWorkflowMarketplaceModerationService;

  // In-memory mock repositories
  const templatesStore = new Map<string, any>();
  const versionsStore = new Map<string, any>();
  const categoriesStore = new Map<string, any>();
  const tagsStore = new Map<string, any>();
  const sharesStore = new Map<string, any>();
  const importsStore = new Map<string, any>();
  const reviewsStore = new Map<string, any>();
  const votesStore = new Map<string, any>();
  const reportsStore = new Map<string, any>();
  const moderationStore = new Map<string, any>();
  const auditsStore: any[] = [];
  const workflowsStore = new Map<string, any>();
  const workflowVersionsStore = new Map<string, any>();
  const workflowNodesStore = new Map<string, any>();
  const workflowEdgesStore = new Map<string, any>();

  const mockGraphService: any = {
    validateGraphStructure: jest.fn().mockReturnValue({
      isValid: true,
      errors: [],
      warnings: [],
    }),
  };

  const mockPrisma: any = {
    enterpriseWorkflowMarketplaceTemplate: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = data.id || `tmpl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = {
          ...data,
          id,
          ratingAverage: data.ratingAverage || 0,
          ratingCount: data.ratingCount || 0,
          totalImports: data.totalImports || 0,
          reviewCount: data.reviewCount || 0,
          currentVersion: data.currentVersion || '1.0.0',
          activeVersion: data.activeVersion || '1.0.0',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        templatesStore.set(id, record);
        return record;
      }),
      findUnique: jest.fn().mockImplementation(({ where }) => {
        if (where.id) return templatesStore.get(where.id) || null;
        if (where.slug) {
          return Array.from(templatesStore.values()).find((t) => t.slug === where.slug) || null;
        }
        return null;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const all = Array.from(templatesStore.values());
        for (const t of all) {
          if (where.id && t.id !== where.id) continue;
          if (where.slug && t.slug !== where.slug) continue;
          if (where.organisationId && t.organisationId !== where.organisationId) continue;
          if (where.OR) {
            const matchesOr = where.OR.some((orClause: any) => {
              if (orClause.id && t.id === orClause.id) return true;
              if (orClause.slug && t.slug === orClause.slug) return true;
              return false;
            });
            if (!matchesOr) continue;
          }
          // Attach relations if requested
          const res = { ...t };
          res.versions = Array.from(versionsStore.values()).filter((v) => v.templateId === t.id);
          res.shares = Array.from(sharesStore.values()).filter((s) => s.templateId === t.id && !s.isRevoked);
          res.reviews = Array.from(reviewsStore.values()).filter((r) => r.templateId === t.id);
          res.templateTags = [];
          return res;
        }
        return null;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        let results = Array.from(templatesStore.values());
        if (where?.status) {
          results = results.filter((t) => t.status === where.status);
        }
        return results.map((t) => ({
          ...t,
          versions: Array.from(versionsStore.values()).filter((v) => v.templateId === t.id),
          templateTags: [],
        }));
      }),
      count: jest.fn().mockImplementation(() => templatesStore.size),
      update: jest.fn().mockImplementation(async ({ where, data }) => {
        const existing = templatesStore.get(where.id);
        if (!existing) throw new NotFoundException('Template not found');
        const updated = {
          ...existing,
          ...data,
          updatedAt: new Date(),
        };
        // Handle atomic increments
        if (typeof data.totalImports === 'object' && data.totalImports.increment) {
          updated.totalImports = (existing.totalImports || 0) + data.totalImports.increment;
        }
        if (typeof data.reviewCount === 'object' && data.reviewCount.increment) {
          updated.reviewCount = (existing.reviewCount || 0) + data.reviewCount.increment;
        }
        if (typeof data.viewCount === 'object' && data.viewCount.increment) {
          updated.viewCount = (existing.viewCount || 0) + data.viewCount.increment;
        }
        templatesStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowMarketplaceVersion: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `ver_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        versionsStore.set(id, record);
        return record;
      }),
      findUnique: jest.fn().mockImplementation(({ where }) => {
        if (where?.templateId_version) {
          return (
            Array.from(versionsStore.values()).find(
              (v) =>
                v.templateId === where.templateId_version.templateId &&
                v.version === where.templateId_version.version,
            ) || null
          );
        }
        return null;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const all = Array.from(versionsStore.values());
        return (
          all.find((v) => {
            if (where.templateId && v.templateId !== where.templateId) return false;
            if (where.version && v.version !== where.version) return false;
            return true;
          }) || null
        );
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(versionsStore.values()).filter((v) => v.templateId === where?.templateId);
      }),
    },
    enterpriseWorkflowMarketplaceCategory: {
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return Array.from(categoriesStore.values()).find((c) => c.slug === where.slug || c.id === where.id) || null;
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `cat_${Date.now()}`;
        const record = { ...data, id, templateCount: 0 };
        categoriesStore.set(id, record);
        return record;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = categoriesStore.get(where.id);
        if (existing) Object.assign(existing, data);
        return existing;
      }),
    },
    enterpriseWorkflowMarketplaceTag: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        return tagsStore.get(where.name) || tagsStore.get(where.slug) || null;
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `tag_${Date.now()}`;
        const record = { ...data, id, useCount: 1 };
        tagsStore.set(data.name, record);
        tagsStore.set(data.slug, record);
        return record;
      }),
      upsert: jest.fn().mockImplementation(({ where, create, update }) => {
        const key = where.slug || where.name;
        const existing = tagsStore.get(key);
        if (existing) {
          Object.assign(existing, update);
          return existing;
        }
        const id = `tag_${Date.now()}`;
        const record = { ...create, id };
        tagsStore.set(record.name, record);
        tagsStore.set(record.slug, record);
        return record;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = tagsStore.get(where.id);
        if (existing) Object.assign(existing, data);
        return existing;
      }),
    },
    enterpriseWorkflowMarketplaceTemplateTag: {
      create: jest.fn().mockResolvedValue({ id: 'tt_1' }),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      createMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    enterpriseWorkflowMarketplaceShare: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `share_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, isRevoked: false, createdAt: new Date() };
        sharesStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const all = Array.from(sharesStore.values());
        return (
          all.find((s) => {
            if (where.id && s.id !== where.id) return false;
            if (where.templateId && s.templateId !== where.templateId) return false;
            if (where.sharedByOrgId && s.sharedByOrgId !== where.sharedByOrgId) return false;
            if (where.sharedWithOrgId && s.sharedWithOrgId !== where.sharedWithOrgId) return false;
            if (where.sharedWithUserId && s.sharedWithUserId !== where.sharedWithUserId) return false;
            if (where.isRevoked !== undefined && s.isRevoked !== where.isRevoked) return false;
            return true;
          }) || null
        );
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(sharesStore.values()).filter((s) => {
          if (where?.templateId && s.templateId !== where.templateId) return false;
          if (where?.isRevoked !== undefined && s.isRevoked !== where.isRevoked) return false;
          return true;
        });
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = sharesStore.get(where.id);
        if (existing) Object.assign(existing, data);
        return existing;
      }),
    },
    enterpriseWorkflowMarketplaceImport: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `imp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        importsStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const all = Array.from(importsStore.values());
        return (
          all.find((i) => {
            if (where.templateId && i.templateId !== where.templateId) return false;
            if (where.importingOrgId && i.importingOrgId !== where.importingOrgId) return false;
            if (where.importingUserId && i.importingUserId !== where.importingUserId) return false;
            if (where.generatedWorkflowId && i.generatedWorkflowId !== where.generatedWorkflowId) return false;
            return true;
          }) || null
        );
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(importsStore.values()).filter((i) => {
          if (where?.templateId && i.templateId !== where.templateId) return false;
          if (where?.importingOrgId && i.importingOrgId !== where.importingOrgId) return false;
          return true;
        });
      }),
    },
    enterpriseWorkflowMarketplaceReview: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, helpfulCount: 0, reportCount: 0, createdAt: new Date() };
        reviewsStore.set(id, record);
        return record;
      }),
      findUnique: jest.fn().mockImplementation(({ where }) => {
        if (where.id) return reviewsStore.get(where.id) || null;
        return null;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const all = Array.from(reviewsStore.values());
        return (
          all.find((r) => {
            if (where.templateId && r.templateId !== where.templateId) return false;
            if (where.userId && r.userId !== where.userId) return false;
            return true;
          }) || null
        );
      }),
      upsert: jest.fn().mockImplementation(({ where, create, update }) => {
        const existing = Array.from(reviewsStore.values()).find(
          (r) =>
            r.templateId === where.templateId_userId?.templateId &&
            r.userId === where.templateId_userId?.userId,
        );
        if (existing) {
          Object.assign(existing, update);
          return existing;
        }
        const id = `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...create, id, helpfulCount: 0, createdAt: new Date() };
        reviewsStore.set(id, record);
        return record;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(reviewsStore.values()).filter((r) => {
          if (where?.templateId && r.templateId !== where.templateId) return false;
          return true;
        });
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = reviewsStore.get(where.id);
        if (existing) {
          if (typeof data.helpfulCount === 'object' && data.helpfulCount.increment) {
            existing.helpfulCount += data.helpfulCount.increment;
          } else {
            Object.assign(existing, data);
          }
        }
        return existing;
      }),
      aggregate: jest.fn().mockImplementation(({ where }) => {
        const matches = Array.from(reviewsStore.values()).filter((r) => r.templateId === where?.templateId);
        if (matches.length === 0) return { _avg: { rating: null }, _count: { rating: 0 } };
        const sum = matches.reduce((acc, r) => acc + r.rating, 0);
        return {
          _avg: { rating: sum / matches.length },
          _count: { rating: matches.length },
        };
      }),
    },
    enterpriseWorkflowMarketplaceReviewVote: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        const key = `${where.reviewId_userId.reviewId}_${where.reviewId_userId.userId}`;
        return votesStore.get(key) || null;
      }),
      upsert: jest.fn().mockImplementation(({ where, create }) => {
        const key = `${where.reviewId_userId.reviewId}_${where.reviewId_userId.userId}`;
        const existing = votesStore.get(key);
        if (existing) return existing;
        const record = { ...create, id: `vote_${Date.now()}`, createdAt: new Date() };
        votesStore.set(key, record);
        return record;
      }),
      count: jest.fn().mockImplementation(({ where }) => {
        let matches = Array.from(votesStore.values());
        if (where?.reviewId) {
          matches = matches.filter((v) => v.reviewId === where.reviewId);
        }
        if (where?.isHelpful !== undefined) {
          matches = matches.filter((v) => v.isHelpful === where.isHelpful);
        }
        return Promise.resolve(matches.length);
      }),
    },
    enterpriseWorkflowMarketplaceReport: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `rep_${Date.now()}`;
        const record = { ...data, id, status: 'PENDING', createdAt: new Date() };
        reportsStore.set(id, record);
        return record;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(reportsStore.values()).filter((r) => {
          if (where?.status && r.status !== where.status) return false;
          return true;
        });
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = reportsStore.get(where.id);
        if (existing) Object.assign(existing, data);
        return existing;
      }),
    },
    enterpriseWorkflowMarketplaceModeration: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `mod_${Date.now()}`;
        const record = { ...data, id, decidedAt: new Date() };
        moderationStore.set(id, record);
        return record;
      }),
    },
    enterpriseWorkflowMarketplaceAudit: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `aud_${Date.now()}`;
        const record = { ...data, id, timestamp: new Date() };
        auditsStore.push(record);
        return record;
      }),
    },
    enterpriseWorkflow: {
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const w = workflowsStore.get(where.id);
        if (!w) return null;
        if (where.organisationId && w.organisationId !== where.organisationId) return null;
        const res = { ...w };
        res.versions = Array.from(workflowVersionsStore.values())
          .filter((v) => v.workflowId === w.id)
          .map((v) => ({
            ...v,
            nodes: Array.from(workflowNodesStore.values()).filter((n) => n.versionId === v.id),
            edges: Array.from(workflowEdgesStore.values()).filter((e) => e.versionId === v.id),
          }));
        return res;
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const id = data.id || `wf_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        workflowsStore.set(id, record);
        return record;
      }),
    },
    enterpriseWorkflowVersion: {
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return (
          Array.from(workflowVersionsStore.values()).find((v) => {
            if (where.workflowId && v.workflowId !== where.workflowId) return false;
            if (where.version && v.version !== where.version) return false;
            return true;
          }) || null
        );
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const id = data.id || `ver_${Date.now()}`;
        const record = { ...data, id, createdAt: new Date() };
        workflowVersionsStore.set(id, record);
        return record;
      }),
    },
    enterpriseWorkflowNode: {
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(workflowNodesStore.values()).filter((n) => n.versionId === where.versionId);
      }),
      createMany: jest.fn().mockImplementation(({ data }) => {
        for (const item of data) {
          const id = item.id || `node_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
          workflowNodesStore.set(id, { ...item, id });
        }
        return { count: data.length };
      }),
    },
    enterpriseWorkflowEdge: {
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(workflowEdgesStore.values()).filter((e) => e.versionId === where.versionId);
      }),
      createMany: jest.fn().mockImplementation(({ data }) => {
        for (const item of data) {
          const id = item.id || `edge_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
          workflowEdgesStore.set(id, { ...item, id });
        }
        return { count: data.length };
      }),
    },
    $transaction: jest.fn().mockImplementation(async (callback) => {
      if (typeof callback === 'function') {
        return callback(mockPrisma);
      }
      return Promise.all(callback);
    }),
  };

  beforeAll(() => {
    publishingService = new EnterpriseWorkflowMarketplacePublishingService(mockPrisma, mockGraphService);
    discoveryService = new EnterpriseWorkflowMarketplaceDiscoveryService(mockPrisma);
    importService = new EnterpriseWorkflowMarketplaceImportService(mockPrisma);
    sharingService = new EnterpriseWorkflowMarketplaceSharingService(mockPrisma);
    reviewService = new EnterpriseWorkflowMarketplaceReviewService(mockPrisma);
    moderationService = new EnterpriseWorkflowMarketplaceModerationService(mockPrisma);
  });

  beforeEach(() => {
    templatesStore.clear();
    versionsStore.clear();
    categoriesStore.clear();
    tagsStore.clear();
    sharesStore.clear();
    importsStore.clear();
    reviewsStore.clear();
    votesStore.clear();
    reportsStore.clear();
    moderationStore.clear();
    auditsStore.length = 0;
    workflowsStore.clear();
    workflowVersionsStore.clear();
    workflowNodesStore.clear();
    workflowEdgesStore.clear();
    jest.clearAllMocks();
  });

  // --------------------------------------------------------------------------
  // TEST SUITE 1: AUTOMATED SANITIZATION & PLACEHOLDER INSERTION
  // --------------------------------------------------------------------------
  describe('1. Automated Credential Sanitization & DAG Scrubbing', () => {
    it('should sanitize hardcoded API keys, tokens, and authorization headers with {{CONFIGURE_API_KEY}}', () => {
      const rawNodes = [
        {
          id: 'n1',
          nodeKey: 'stripe_trigger',
          nodeType: 'TRIGGER',
          label: 'Stripe Webhook',
          config: {
            apiKey: ['sk', 'live', '983749283749827394827349'].join('_'),
            webhookSecret: 'whsec_secret_very_confidential_12345',
            endpoint: 'https://api.stripe.com/v1/charges',
          },
        },
        {
          id: 'n2',
          nodeKey: 'salesforce_action',
          nodeType: 'ACTION',
          label: 'Salesforce Upsert',
          config: {
            headers: {
              Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy.signature',
            },
            clientSecret: 'sf_super_secret_client_key_9999',
            organisationId: 'tenant_org_private_secret',
          },
        },
      ];

      const rawEdges = [
        {
          id: 'e1',
          edgeKey: 'edge_n1_n2',
          sourceNodeKey: 'stripe_trigger',
          targetNodeKey: 'salesforce_action',
        },
      ];

      const result = publishingService.sanitizeWorkflowGraph(rawNodes, rawEdges);

      expect(result.scrubbedSecretsCount).toBeGreaterThanOrEqual(4);
      expect(result.placeholdersInserted).toContain('{{CONFIGURE_API_KEY}}');

      const sanitizedN1 = result.sanitizedGraph.nodes.find((n: any) => n.nodeKey === 'stripe_trigger');
      expect(sanitizedN1.config.apiKey).toBe('{{CONFIGURE_API_KEY}}');
      expect(sanitizedN1.config.webhookSecret).toBe('{{CONFIGURE_API_KEY}}');
      expect(sanitizedN1.config.endpoint).toBe('{{CONFIGURE_ENDPOINT_URL}}');

      const sanitizedN2 = result.sanitizedGraph.nodes.find((n: any) => n.nodeKey === 'salesforce_action');
      expect(sanitizedN2.config.headers.Authorization).toBe('Bearer {{CONFIGURE_API_KEY}}');
      expect(sanitizedN2.config.clientSecret).toBe('{{CONFIGURE_API_KEY}}');
      expect(sanitizedN2.config.organisationId).toBe('{{ORGANISATION_ID}}');
    });

    it('should detect external integrations (Stripe, Salesforce, Slack) from config', () => {
      const rawNodes = [
        {
          nodeKey: 'step_slack',
          nodeType: 'ACTION',
          config: { channel: '#ops-alerts', service: 'slack', token: 'xoxb-1234567890' },
        },
        {
          nodeKey: 'step_mail',
          nodeType: 'ACTION',
          config: { to: 'ops@company.com', smtpHost: 'smtp.sendgrid.net' },
        },
      ];

      const result = publishingService.sanitizeWorkflowGraph(rawNodes, []);
      expect(result.detectedIntegrations).toContain('slack');
      expect(result.detectedIntegrations).toContain('sendgrid');
    });
  });

  // --------------------------------------------------------------------------
  // TEST SUITE 2: TEMPLATE PUBLISHING LIFECYCLE & VERSIONING
  // --------------------------------------------------------------------------
  describe('2. Template Publishing Lifecycle & Version Snapshots', () => {
    it('should publish a workflow into the marketplace under SUBMITTED status pending moderation', async () => {
      // Seed source workflow and nodes
      workflowsStore.set('wf_101', {
        id: 'wf_101',
        organisationId: 'org_alpha',
        name: 'Enterprise Revenue Pipeline',
        description: 'Synchronizes Stripe with NetSuite',
        activeVersion: 1,
      });

      workflowVersionsStore.set('ver_101', {
        id: 'ver_101',
        workflowId: 'wf_101',
        version: 1,
        isPublished: true,
      });

      workflowNodesStore.set('node_1', {
        id: 'node_1',
        versionId: 'ver_101',
        nodeKey: 'trig',
        nodeType: 'TRIGGER',
        label: 'Webhook Trigger',
        config: { apiKey: 'secret_123' },
      });

      const publishDto = {
        sourceWorkflowId: 'wf_101',
        name: 'Enterprise Revenue Pipeline',
        summary: 'Automated deal-closing saga with multi-currency reconciliation',
        description: 'Complete production workflow for enterprise revenue ops.',
        category: 'Finance',
        department: 'finance',
        visibility: MARKETPLACE_VISIBILITY.PUBLIC,
        licenseType: MARKETPLACE_LICENSE.MIT_REUSABLE,
        tags: ['finance', 'stripe', 'saga'],
      };

      const result = await publishingService.publishTemplate(
        'org_alpha',
        'user_1',
        'Alpha Admin',
        'admin@alpha.com',
        publishDto,
      );

      expect(result).toBeDefined();
      expect(result.template.id).toBeDefined();
      expect(result.template.status).toBe(MARKETPLACE_STATUS.SUBMITTED);
      expect(result.version.version).toBe('1.0.0');
      expect(result.sanitization.scrubbedSecretsCount).toBe(1);

      // Verify audit log entry
      expect(auditsStore.some((a) => a.event === 'TEMPLATE_PUBLISHED')).toBe(true);
    });

    it('should reject publishing if the workflow does not belong to caller organization', async () => {
      workflowsStore.set('wf_foreign', {
        id: 'wf_foreign',
        organisationId: 'org_other',
        name: 'Foreign Workflow',
      });

      await expect(
        publishingService.publishTemplate('org_alpha', 'user_1', 'Alpha Admin', 'admin@alpha.com', {
          sourceWorkflowId: 'wf_foreign',
          name: 'Hacked Template',
          summary: 'Stealing template from foreign org',
          description: 'Description of stolen template',
          category: 'Finance',
          department: 'finance',
          visibility: MARKETPLACE_VISIBILITY.PUBLIC,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should publish a new semantic version (e.g., 1.1.0) with changelog', async () => {
      const template = {
        id: 'tmpl_existing',
        organisationId: 'org_alpha',
        sourceWorkflowId: 'wf_101',
        name: 'Existing Template',
        slug: 'existing-template',
        status: MARKETPLACE_STATUS.PUBLISHED,
        currentVersion: '1.0.0',
        activeVersion: '1.0.0',
        versionCode: 1,
      };
      templatesStore.set(template.id, template);

      workflowsStore.set('wf_101', {
        id: 'wf_101',
        organisationId: 'org_alpha',
      });
      workflowVersionsStore.set('ver_v2', {
        id: 'ver_v2',
        workflowId: 'wf_101',
        version: 2,
      });

      const newVersionDto = {
        version: '1.1.0',
        changelog: 'Added compensating rollback step for invoice rejection.',
      };

      const res = await publishingService.publishNewVersion('org_alpha', 'user_1', 'tmpl_existing', newVersionDto);

      expect(res.version).toBe('1.1.0');
      expect(res.changelog).toBe(newVersionDto.changelog);
      expect(templatesStore.get('tmpl_existing').activeVersion).toBe('1.1.0');
    });
  });

  // --------------------------------------------------------------------------
  // TEST SUITE 3: SEARCH & VISIBILITY GOVERNANCE
  // --------------------------------------------------------------------------
  describe('3. Search, Discovery & Multi-Tenant Visibility Governance', () => {
    beforeEach(() => {
      // Seed public published template
      templatesStore.set('tmpl_pub', {
        id: 'tmpl_pub',
        slug: 'public-finops-pipeline',
        name: 'Public FinOps Pipeline',
        headline: 'Automated billing',
        visibility: MARKETPLACE_VISIBILITY.PUBLIC,
        status: MARKETPLACE_STATUS.PUBLISHED,
        department: 'finance',
        organisationId: 'org_alpha',
        ratingAverage: 4.8,
        totalImports: 500,
        createdAt: new Date(),
      });

      // Seed organization-internal template
      templatesStore.set('tmpl_org_alpha', {
        id: 'tmpl_org_alpha',
        slug: 'alpha-internal-payroll',
        name: 'Alpha Internal Payroll',
        headline: 'Payroll batch run',
        visibility: MARKETPLACE_VISIBILITY.ORGANISATION,
        status: MARKETPLACE_STATUS.PUBLISHED,
        department: 'finance',
        organisationId: 'org_alpha',
        ratingAverage: 5.0,
        totalImports: 12,
        createdAt: new Date(),
      });

      // Seed restricted shared template
      templatesStore.set('tmpl_restricted', {
        id: 'tmpl_restricted',
        slug: 'restricted-partner-flow',
        name: 'Restricted Partner Flow',
        headline: 'Partner API sync',
        visibility: MARKETPLACE_VISIBILITY.RESTRICTED,
        status: MARKETPLACE_STATUS.PUBLISHED,
        department: 'it',
        organisationId: 'org_alpha',
        createdAt: new Date(),
      });
    });

    it('should allow public discovery of published public templates by any organization', async () => {
      const res = await discoveryService.getTemplateDetail('org_beta', 'user_beta', 'public-finops-pipeline');
      expect(res).toBeDefined();
      expect(res.id).toBe('tmpl_pub');
    });

    it('should prohibit third-party organization from discovering internal template', async () => {
      await expect(
        discoveryService.getTemplateDetail('org_beta', 'user_beta', 'alpha-internal-payroll'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow owning organization members to view internal templates', async () => {
      const res = await discoveryService.getTemplateDetail('org_alpha', 'user_alpha_2', 'alpha-internal-payroll');
      expect(res).toBeDefined();
      expect(res.name).toBe('Alpha Internal Payroll');
    });
  });

  // --------------------------------------------------------------------------
  // TEST SUITE 4: ISOLATED TEMPLATE IMPORTING (ZERO MUTATION OF SOURCE)
  // --------------------------------------------------------------------------
  describe('4. Isolated Template Importing into Calling Tenant', () => {
    it('should instantiate template into caller tenant with completely new UUIDs in DRAFT status', async () => {
      // Seed template and version snapshot
      const tmpl = {
        id: 'tmpl_source',
        slug: 'secure-source-blueprint',
        name: 'Secure Source Blueprint',
        visibility: MARKETPLACE_VISIBILITY.PUBLIC,
        status: MARKETPLACE_STATUS.PUBLISHED,
        organisationId: 'org_creator',
        totalImports: 10,
        currentVersion: '1.0.0',
        activeVersion: '1.0.0',
        versionCode: 1,
        requiredIntegrations: ['zendesk'],
      };
      templatesStore.set(tmpl.id, tmpl);

      const verSnapshot = {
        id: 'ver_snap_1',
        templateId: tmpl.id,
        version: '1.0.0',
        versionCode: 1,
        definitionSnapshot: {
          name: 'Secure Source Blueprint',
          department: 'customer_success',
          nodes: [
            {
              nodeKey: 'n_trigger',
              label: 'Inbound Ticket Trigger',
              nodeType: 'TRIGGER',
              config: { token: '{{CONFIGURE_API_KEY}}' },
              positionX: 100,
              positionY: 100,
            },
            {
              nodeKey: 'n_action',
              label: 'Dispatch Zendesk Update',
              nodeType: 'ACTION',
              config: { apiKey: '{{CONFIGURE_API_KEY}}' },
              positionX: 300,
              positionY: 100,
            },
          ],
          edges: [
            {
              edgeKey: 'e_1',
              sourceNodeKey: 'n_trigger',
              targetNodeKey: 'n_action',
            },
          ],
        },
      };
      versionsStore.set(verSnapshot.id, verSnapshot);

      const importResult = await importService.importTemplate('org_importer', 'user_imp_1', 'tmpl_source', {
        customName: 'My Custom Ticket Dispatcher',
      });

      expect(importResult).toBeDefined();
      expect(importResult.generatedWorkflowId).toBeDefined();
      expect(importResult.generatedWorkflowId).not.toBe('tmpl_source');
      expect(importResult.templateName).toBe('Secure Source Blueprint');

      // Verify source template was NOT mutated
      expect(tmpl.name).toBe('Secure Source Blueprint');
      expect(templatesStore.get('tmpl_source').totalImports).toBe(11); // Incremented import counter

      // Verify imported workflow belongs to org_importer
      const importedWf = workflowsStore.get(importResult.generatedWorkflowId);
      expect(importedWf).toBeDefined();
      expect(importedWf.organisationId).toBe('org_importer');
      expect(importedWf.name).toBe('My Custom Ticket Dispatcher');

      // Verify import tracking record was saved
      const importRecord = Array.from(importsStore.values()).find(
        (i) => i.templateId === 'tmpl_source' && i.importingOrgId === 'org_importer',
      );
      expect(importRecord).toBeDefined();
    });
  });

  // --------------------------------------------------------------------------
  // TEST SUITE 5: VERSION DIFFING & UPDATE CHECKING
  // --------------------------------------------------------------------------
  describe('5. Version Comparison & Update Checking', () => {
    it('should detect when an imported workflow has a newer marketplace version available', async () => {
      // Seed template currently at v2.0.0
      const tmpl = {
        id: 'tmpl_updatable',
        slug: 'updatable-blueprint',
        name: 'Updatable Blueprint',
        currentVersion: '2.0.0',
        activeVersion: '2.0.0',
        versionCode: 2,
        versions: [
          { version: '1.0.0', versionCode: 1, definitionSnapshot: { nodes: [{ nodeKey: 'a' }] } },
          { version: '2.0.0', versionCode: 2, definitionSnapshot: { nodes: [{ nodeKey: 'a' }, { nodeKey: 'b' }] } },
        ],
      };
      templatesStore.set(tmpl.id, tmpl);

      // Seed import record indicating user previously imported v1.0.0
      importsStore.set('imp_10', {
        id: 'imp_10',
        templateId: tmpl.id,
        importingOrgId: 'org_beta',
        generatedWorkflowId: 'wf_beta_local',
        appliedVersion: '1.0.0',
        template: tmpl,
      });

      const check = await importService.checkUpdates('org_beta', 'wf_beta_local');

      expect(check.hasUpdate).toBe(true);
      expect(check.currentAppliedVersion).toBe('1.0.0');
      expect(check.latestAvailableVersion).toBe('2.0.0');
    });
  });

  // --------------------------------------------------------------------------
  // TEST SUITE 6: GRANULAR SHARING & REVOCATION
  // --------------------------------------------------------------------------
  describe('6. Template Sharing Permissions & Immediate Revocation', () => {
    it('should share a restricted template with a target organization and allow access', async () => {
      const tmpl = {
        id: 'tmpl_partner',
        organisationId: 'org_alpha',
        name: 'Partner API Gateway',
        visibility: MARKETPLACE_VISIBILITY.RESTRICTED,
        status: MARKETPLACE_STATUS.PUBLISHED,
      };
      templatesStore.set(tmpl.id, tmpl);

      const shareResult = await sharingService.shareTemplate('org_alpha', 'user_alpha', 'tmpl_partner', {
        targetOrgId: 'org_partner_corp',
        permissionLevel: MARKETPLACE_PERMISSION.IMPORT,
      });

      expect(shareResult).toBeDefined();
      expect(shareResult.sharedWithOrgId).toBe('org_partner_corp');
      expect(shareResult.permissionLevel).toBe(MARKETPLACE_PERMISSION.IMPORT);
      expect(shareResult.isRevoked).toBe(false);
    });

    it('should immediately revoke access when revoked by template owner', async () => {
      const tmpl = {
        id: 'tmpl_revokable',
        organisationId: 'org_alpha',
        name: 'Revokable Template',
      };
      templatesStore.set(tmpl.id, tmpl);

      const share = {
        id: 'share_999',
        templateId: 'tmpl_revokable',
        sharedByOrgId: 'org_alpha',
        sharedWithOrgId: 'org_partner_corp',
        isRevoked: false,
      };
      sharesStore.set(share.id, share);

      const revoked = await sharingService.revokeShare('org_alpha', 'user_alpha', 'tmpl_revokable', 'share_999');
      expect(revoked.success).toBe(true);
      expect(sharesStore.get('share_999').isRevoked).toBe(true);
    });
  });

  // --------------------------------------------------------------------------
  // TEST SUITE 7: REVIEWS, RATINGS & VERIFIED IMPORT BADGE
  // --------------------------------------------------------------------------
  describe('7. Community Reviews, Ratings Recalculation & Verified Imports', () => {
    it('should submit a review with verified import badge if user organization has imported template', async () => {
      const tmpl = {
        id: 'tmpl_reviewed',
        name: 'Reviewed Template',
        ratingAverage: 0,
        ratingCount: 0,
        reviewCount: 0,
      };
      templatesStore.set(tmpl.id, tmpl);

      // Seed verified import
      importsStore.set('imp_rev_1', {
        templateId: 'tmpl_reviewed',
        importingUserId: 'user_reviewer',
        importingOrgId: 'org_gamma',
      });

      const review = await reviewService.submitReview(
        'org_gamma',
        'user_reviewer',
        'Alex Rivera',
        'tmpl_reviewed',
        {
          rating: 5,
          title: 'Phenomenal workflow architecture',
          comment: 'Flawless execution of our Stripe webhooks with zero leakage.',
        },
      );

      expect(review.rating).toBe(5);
      expect(review.isVerifiedImport).toBe(true);
      expect(review.userName).toBe('Alex Rivera');

      // Verify template rating was updated
      const updatedTmpl = templatesStore.get('tmpl_reviewed');
      expect(updatedTmpl.ratingAverage).toBe(5);
      expect(updatedTmpl.reviewCount).toBe(1);
    });

    it('should reject invalid ratings outside 1-5 range', async () => {
      templatesStore.set('tmpl_reviewed', { id: 'tmpl_reviewed' });

      // Simulate DTO failure check or validation
      await expect(
        reviewService.submitReview('org_gamma', 'user_2', 'Bob', 'tmpl_reviewed', {
          rating: 6,
          title: 'Too high rating',
        }),
      ).rejects.toThrow();
    });

    it('should record helpful votes on reviews without duplicates', async () => {
      const review = {
        id: 'rev_vote_target',
        templateId: 'tmpl_1',
        userId: 'author_user',
        helpfulCount: 3,
      };
      reviewsStore.set(review.id, review);

      const voteResult = await reviewService.voteReviewHelpful('user_voter', 'rev_vote_target', true);
      expect(voteResult.success).toBe(true);

      // Cannot vote on own review
      await expect(
        reviewService.voteReviewHelpful('author_user', 'rev_vote_target', true),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // --------------------------------------------------------------------------
  // TEST SUITE 8: ABUSE REPORTING & MODERATION DECISIONS
  // --------------------------------------------------------------------------
  describe('8. Abuse Reporting & Administrative Moderation Engine', () => {
    it('should submit an abuse report against a suspicious template', async () => {
      templatesStore.set('tmpl_suspicious', { id: 'tmpl_suspicious', name: 'Suspicious Flow' });

      const report = await reviewService.reportTemplate('org_delta', 'user_whistleblower', 'tmpl_suspicious', {
        reason: MARKETPLACE_REPORT_REASON.MALICIOUS_LOGIC,
        details: 'Attempts to exfiltrate private internal IP addresses.',
      });

      expect(report.id).toBeDefined();
      expect(report.reason).toBe(MARKETPLACE_REPORT_REASON.MALICIOUS_LOGIC);
      expect(report.status).toBe('PENDING');
    });

    it('should allow platform administrators to approve, reject, or suspend templates', async () => {
      const tmpl = {
        id: 'tmpl_moderation_queue',
        name: 'Submitted Flow',
        organisationId: 'org_creator',
        status: MARKETPLACE_STATUS.SUBMITTED,
      };
      templatesStore.set(tmpl.id, tmpl);

      // Approve template
      const decision = await moderationService.applyModerationDecision('admin_super', 'tmpl_moderation_queue', {
        action: MARKETPLACE_MODERATION_ACTION.APPROVED,
        comments: 'Passed automated security scan and AST graph validation.',
      });

      expect(decision.moderation.action).toBe(MARKETPLACE_MODERATION_ACTION.APPROVED);
      expect(templatesStore.get('tmpl_moderation_queue').status).toBe(MARKETPLACE_STATUS.PUBLISHED);

      // Suspend template due to subsequent violation
      await moderationService.applyModerationDecision('admin_super', 'tmpl_moderation_queue', {
        action: MARKETPLACE_MODERATION_ACTION.SUSPENDED,
        comments: 'Suspended pending security inquiry.',
      });

      expect(templatesStore.get('tmpl_moderation_queue').status).toBe(MARKETPLACE_STATUS.SUSPENDED);
    });
  });

  // --------------------------------------------------------------------------
  // TEST SUITE 9: CROSS-TENANT ISOLATION & SECURITY BOUNDARIES
  // --------------------------------------------------------------------------
  describe('9. Cross-Tenant Isolation & Zero-Trust Security Boundaries', () => {
    it('should prevent IDOR when non-owner attempts to modify template or publish version', async () => {
      templatesStore.set('tmpl_victim', {
        id: 'tmpl_victim',
        organisationId: 'org_victim',
        name: 'Victim Template',
      });

      await expect(
        publishingService.publishNewVersion('org_attacker', 'user_attacker', 'tmpl_victim', {
          version: '2.0.0',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should prevent non-owner from revoking shares or modifying sharing policies', async () => {
      templatesStore.set('tmpl_protected', {
        id: 'tmpl_protected',
        organisationId: 'org_owner',
      });
      sharesStore.set('share_1', {
        id: 'share_1',
        templateId: 'tmpl_protected',
        sharedByOrgId: 'org_owner',
      });

      await expect(
        sharingService.revokeShare('org_intruder', 'user_intruder', 'tmpl_protected', 'share_1'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
