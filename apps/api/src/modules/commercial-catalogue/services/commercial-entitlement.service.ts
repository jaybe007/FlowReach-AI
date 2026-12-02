// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL ENTITLEMENT & FEATURE SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import {
  COMMERCIAL_STATUS,
  CANONICAL_FEATURE_KEYS,
  FEATURE_CATEGORY,
  FEATURE_VALUE_TYPE,
  IPlanFeatureMatrix,
  COMMERCIAL_DOMAIN_EVENTS,
} from '@flowreach/shared';
import { CreateFeatureDto, UpdateFeatureDto } from '../dto/commercial-catalogue.dto';

@Injectable()
export class CommercialEntitlementService implements OnModuleInit {
  private readonly logger = new Logger(CommercialEntitlementService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async onModuleInit() {
    await this.seedCanonicalFeatures();
  }

  /**
   * Seeds canonical FlowReach AI & Phase 21 Enterprise Workflow features into the catalogue.
   */
  async seedCanonicalFeatures(): Promise<void> {
    try {
      this.logger.log('Checking canonical feature catalogue definitions...');

      const seedFeatures: Array<{
        featureKey: string;
        name: string;
        category: string;
        valueType: string;
        description: string;
      }> = [
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER,
          name: 'Visual Workflow Builder',
          category: FEATURE_CATEGORY.WORKFLOW,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Access to the drag-and-drop workflow studio and graph designer.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_EXECUTION,
          name: 'Workflow Execution Engine',
          category: FEATURE_CATEGORY.WORKFLOW,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Automated distributed execution of DAG workflow tasks.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_CONCURRENT_EXECUTIONS,
          name: 'Concurrent Execution Pool',
          category: FEATURE_CATEGORY.WORKFLOW,
          valueType: FEATURE_VALUE_TYPE.NUMERIC_QUOTA,
          description: 'Maximum concurrent parallel execution threads per organisation.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_AI_GENERATION,
          name: 'AI Workflow Synthesis & Natural Language Studio',
          category: FEATURE_CATEGORY.AI,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Prompt-to-workflow synthesis and AI-assisted workflow optimization.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_ADVANCED_CONDITIONS,
          name: 'Advanced Business Rules & BRMS',
          category: FEATURE_CATEGORY.WORKFLOW,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'FEEL expression evaluation, decision tables, and rule chaining.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_FORK_JOIN,
          name: 'Parallel Fork & Join Branches',
          category: FEATURE_CATEGORY.WORKFLOW,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Multi-branch parallel execution paths with synchronization barriers.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_SAGA,
          name: 'Distributed Saga Orchestration & Rollback',
          category: FEATURE_CATEGORY.WORKFLOW,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Automated compensation handlers and two-phase distributed rollback.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_MARKETPLACE,
          name: 'Workflow Template Marketplace',
          category: FEATURE_CATEGORY.WORKFLOW,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Importing and sharing curated community and enterprise workflow templates.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_CUSTOM_CONNECTORS,
          name: 'Custom Integrations & Connectors',
          category: FEATURE_CATEGORY.WORKFLOW,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Authoring custom REST, GraphQL, and OAuth connector adapters.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_API_ACCESS,
          name: 'Programmatic Workflow API',
          category: FEATURE_CATEGORY.SECURITY,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'External API trigger endpoints, execution dispatch, and status polling.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_AUDIT_HISTORY,
          name: 'Immutable Governance Audit Logs',
          category: FEATURE_CATEGORY.SECURITY,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Tamper-evident process ledger for regulatory compliance and audit trails.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.WORKFLOW_ANALYTICS,
          name: 'Workflow Observability & Analytics',
          category: FEATURE_CATEGORY.ANALYTICS,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Execution metrics, step latency, failure rates, and cost attribution.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.BUSINESS_DISCOVERY,
          name: 'Lead Discovery & Business Search',
          category: FEATURE_CATEGORY.CRM,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Multi-criteria business discovery and intelligence lookup.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.LEAD_MANAGEMENT,
          name: 'Lead & Contact Management',
          category: FEATURE_CATEGORY.CRM,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Centralized lead pipeline, account scoring, and qualification.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.CRM_FULL,
          name: 'Enterprise CRM Suite',
          category: FEATURE_CATEGORY.CRM,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Full deal tracking, pipeline kanban, and customer 360 observability.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.TELEGRAM_BOT,
          name: 'Telegram Business Automation',
          category: FEATURE_CATEGORY.COMMUNICATION,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Automated conversational bot engagement on Telegram.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.MULTICHANNEL_EMAIL,
          name: 'Multichannel Email Delivery',
          category: FEATURE_CATEGORY.COMMUNICATION,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Automated email outreach sequences and reply tracking.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.MULTICHANNEL_WHATSAPP,
          name: 'WhatsApp Business API Messaging',
          category: FEATURE_CATEGORY.COMMUNICATION,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Official WhatsApp Business API outbound notifications and chats.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.AUTONOMOUS_AGENTS,
          name: 'Autonomous Sales & Support AI Agents',
          category: FEATURE_CATEGORY.AI,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Goal-directed autonomous agents executing multi-step business tasks.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.EXECUTIVE_BI,
          name: 'Executive Business Intelligence & Forecasting',
          category: FEATURE_CATEGORY.ANALYTICS,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Predictive revenue forecasting and automated executive reports.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.CUSTOM_BRANDING,
          name: 'White-Label & Custom Branding',
          category: FEATURE_CATEGORY.SUPPORT,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Custom domain mapping, branded emails, and themed client portals.',
        },
        {
          featureKey: CANONICAL_FEATURE_KEYS.SSO_SAML,
          name: 'Enterprise SSO & SAML 2.0',
          category: FEATURE_CATEGORY.SECURITY,
          valueType: FEATURE_VALUE_TYPE.BOOLEAN,
          description: 'Identity federation via Okta, Azure AD, Ping, and Google Workspace.',
        },
      ];

      for (const feat of seedFeatures) {
        const existing = await this.prisma.commercialFeature.findUnique({
          where: { featureKey: feat.featureKey },
        });

        if (!existing) {
          await this.prisma.commercialFeature.create({
            data: {
              featureKey: feat.featureKey,
              name: feat.name,
              category: feat.category,
              valueType: feat.valueType,
              description: feat.description,
              isPublic: true,
              status: COMMERCIAL_STATUS.ACTIVE,
            },
          });
        }
      }
      this.logger.log('Canonical features validated.');
    } catch (err: any) {
      this.logger.warn(`Could not seed canonical features: ${err.message}`);
    }
  }

  /**
   * Registers a new feature in the commercial feature catalogue.
   */
  async createFeature(dto: CreateFeatureDto, userId?: string) {
    const key = dto.featureKey.trim().toLowerCase();
    const existing = await this.prisma.commercialFeature.findUnique({
      where: { featureKey: key },
    });

    if (existing) {
      throw new ConflictException(`Feature with key "${key}" already exists.`);
    }

    const feature = await this.prisma.commercialFeature.create({
      data: {
        featureKey: key,
        name: dto.name.trim(),
        description: dto.description?.trim(),
        category: dto.category || FEATURE_CATEGORY.WORKFLOW,
        valueType: dto.valueType || FEATURE_VALUE_TYPE.BOOLEAN,
        defaultValue: dto.defaultValue !== undefined ? dto.defaultValue : false,
        isPublic: dto.isPublic !== undefined ? dto.isPublic : true,
        status: dto.status || COMMERCIAL_STATUS.ACTIVE,
        dependencies: dto.dependencies || [],
        metadata: dto.metadata || {},
      },
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialFeature',
      resourceId: feature.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_FEATURE_CREATED,
        featureKey: feature.featureKey,
        name: feature.name,
      },
    });

    return feature;
  }

  /**
   * Updates an existing feature definition.
   */
  async updateFeature(id: string, dto: UpdateFeatureDto, userId?: string) {
    const feature = await this.prisma.commercialFeature.findUnique({ where: { id } });
    if (!feature) throw new NotFoundException(`Feature "${id}" not found.`);

    const updated = await this.prisma.commercialFeature.update({
      where: { id },
      data: {
        name: dto.name !== undefined ? dto.name.trim() : feature.name,
        description: dto.description !== undefined ? dto.description?.trim() : feature.description,
        category: dto.category !== undefined ? dto.category : feature.category,
        valueType: dto.valueType !== undefined ? dto.valueType : feature.valueType,
        defaultValue: dto.defaultValue !== undefined ? dto.defaultValue : feature.defaultValue,
        isPublic: dto.isPublic !== undefined ? dto.isPublic : feature.isPublic,
        status: dto.status !== undefined ? dto.status : feature.status,
        dependencies: dto.dependencies !== undefined ? dto.dependencies : (feature.dependencies as any),
        metadata: dto.metadata !== undefined ? dto.metadata : (feature.metadata as any),
        updatedAt: new Date(),
      },
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialFeature',
      resourceId: updated.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_FEATURE_UPDATED,
        featureKey: updated.featureKey,
        changes: dto,
      },
    });

    return updated;
  }

  /**
   * Lists all features from the catalogue.
   */
  async listFeatures(filters?: { category?: string; status?: string; isPublicOnly?: boolean }) {
    const where: any = {};
    if (filters?.category) where.category = filters.category;
    if (filters?.status) where.status = filters.status;
    if (filters?.isPublicOnly) {
      where.isPublic = true;
      where.status = COMMERCIAL_STATUS.ACTIVE;
    }

    return this.prisma.commercialFeature.findMany({
      where,
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  /**
   * Generates the comprehensive Plan-Feature Matrix comparing features and quotas across active plans.
   */
  async getPlanFeatureMatrix(): Promise<IPlanFeatureMatrix> {
    const [plans, features] = await Promise.all([
      this.prisma.saasPlan.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          code: true,
          name: true,
          category: true,
          sortOrder: true,
          features: true,
          limits: true,
        },
      }),
      this.prisma.commercialFeature.findMany({
        where: { status: COMMERCIAL_STATUS.ACTIVE },
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
      }),
    ]);

    const featureMatrix = features.map((feat) => {
      const planValues: Record<string, boolean | number | string> = {};

      for (const plan of plans) {
        const planFeatures = (plan.features as string[]) || [];
        const isGranted = planFeatures.includes(feat.featureKey);
        planValues[plan.code] = isGranted;
      }

      return {
        featureKey: feat.featureKey,
        name: feat.name,
        category: feat.category,
        valueType: feat.valueType,
        planValues,
      };
    });

    // Quotas and limits comparison
    const quotaKeys = [
      { key: 'monthlyExecutionLimit', label: 'Monthly Workflow Executions', unit: 'executions' },
      { key: 'maxConcurrentRuns', label: 'Max Concurrent Executions', unit: 'threads' },
      { key: 'aiTokensBudgetMonthly', label: 'Monthly AI Tokens Allowance', unit: 'tokens' },
      { key: 'maxWorkflows', label: 'Active Workflows Limit', unit: 'workflows' },
      { key: 'maxUsers', label: 'Team Seats', unit: 'users' },
      { key: 'retentionDays', label: 'Execution History Retention', unit: 'days' },
    ];

    const quotaMatrix = quotaKeys.map((q) => {
      const planValues: Record<string, number | string> = {};

      for (const plan of plans) {
        const limits = (plan.limits as Record<string, any>) || {};
        const val = limits[q.key];
        planValues[plan.code] = val !== undefined ? val : 'Not included';
      }

      return {
        quotaKey: q.key,
        label: q.label,
        unit: q.unit,
        planValues,
      };
    });

    return {
      plans: plans.map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        category: p.category,
        sortOrder: p.sortOrder,
      })),
      features: featureMatrix,
      quotas: quotaMatrix,
    };
  }

  /**
   * Resolves complete entitlement set for an organisation:
   * 1. Evaluates active subscription plan features and limits.
   * 2. Evaluates admin overrides in SaasEntitlement (Model 114).
   * 3. Safe fallback: missing entitlement defaults to false / 0.
   */
  async resolveOrganisationEntitlements(organisationId: string) {
    // 1. Fetch active subscription
    const subscription = await this.prisma.saasSubscription.findFirst({
      where: {
        organisationId,
        status: { in: ['active', 'trial', 'grace_period'] },
      },
      include: {
        plan: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    let planFeatures: string[] = [];
    let planLimits: Record<string, any> = {};

    if (subscription?.plan) {
      planFeatures = (subscription.plan.features as string[]) || [];
      planLimits = (subscription.plan.limits as Record<string, any>) || {};
    } else {
      // Free default plan fallback
      const freePlan = await this.prisma.saasPlan.findFirst({
        where: { code: 'starter', isActive: true },
      });
      if (freePlan) {
        planFeatures = (freePlan.features as string[]) || [];
        planLimits = (freePlan.limits as Record<string, any>) || {};
      }
    }

    // 2. Fetch non-expired admin overrides
    const overrides = await this.prisma.saasEntitlement.findMany({
      where: {
        organisationId,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    });

    const effectiveFeatures = new Set<string>(planFeatures);
    for (const ov of overrides) {
      if (ov.isEnabled) {
        effectiveFeatures.add(ov.featureKey);
      } else {
        effectiveFeatures.delete(ov.featureKey);
      }
    }

    return {
      organisationId,
      activePlanCode: subscription?.plan?.code || 'starter',
      planLimits,
      grantedFeatures: Array.from(effectiveFeatures),
      customOverrides: overrides,
    };
  }

  /**
   * Phase 21 Integration: Verifies if a tenant has access to a specific workflow feature.
   * Returns false safely if missing or expired.
   */
  async checkWorkflowFeature(organisationId: string, featureKey: string): Promise<boolean> {
    const entitlements = await this.resolveOrganisationEntitlements(organisationId);
    return entitlements.grantedFeatures.includes(featureKey);
  }

  /**
   * Phase 21 Integration: Resolves execution quota for a tenant.
   * Returns configured numeric limit or safe default ceiling (25 concurrency, 10,000 monthly).
   */
  async checkWorkflowQuota(organisationId: string, metric: string): Promise<number> {
    const entitlements = await this.resolveOrganisationEntitlements(organisationId);
    const limit = entitlements.planLimits[metric];

    if (typeof limit === 'number') {
      return limit;
    }

    // Fallback defaults per Phase 21 specification
    const defaultFallbacks: Record<string, number> = {
      maxConcurrentRuns: 25,
      monthlyExecutionLimit: 10000,
      aiTokensBudgetMonthly: 1000000,
      retentionDays: 14,
      maxWorkflows: 10,
    };

    return defaultFallbacks[metric] || 0;
  }
}
