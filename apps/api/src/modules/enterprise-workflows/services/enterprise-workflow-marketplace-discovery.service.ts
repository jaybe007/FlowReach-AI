// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW MARKETPLACE DISCOVERY SERVICE
// Phase 21, Stage 13: Search, Taxonomy Filters, Visibility Enforcement & Graph Preview
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { SearchMarketplaceDto } from '../dto/enterprise-workflow-marketplace.dto';
import {
  MARKETPLACE_STATUS,
  MARKETPLACE_VISIBILITY,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowMarketplaceDiscoveryService {
  private readonly logger = new Logger(EnterpriseWorkflowMarketplaceDiscoveryService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Builds the visibility permission clause for marketplace querying.
   * Enforces zero-trust isolation so private/restricted templates are never exposed.
   */
  private buildVisibilityWhereClause(callerOrgId: string, callerUserId: string) {
    return {
      OR: [
        // 1. Fully Public & Published
        {
          visibility: MARKETPLACE_VISIBILITY.PUBLIC,
          status: MARKETPLACE_STATUS.PUBLISHED,
        },
        // 2. Organization-Internal
        {
          visibility: MARKETPLACE_VISIBILITY.ORGANISATION,
          organisationId: callerOrgId,
        },
        // 3. Private to current organization
        {
          visibility: MARKETPLACE_VISIBILITY.PRIVATE,
          organisationId: callerOrgId,
        },
        // 4. Restricted but explicitly shared with callerOrg or callerUser
        {
          visibility: MARKETPLACE_VISIBILITY.RESTRICTED,
          shares: {
            some: {
              isRevoked: false,
              OR: [
                { sharedWithOrgId: callerOrgId },
                { sharedWithUserId: callerUserId },
              ],
            },
          },
        },
      ],
    };
  }

  /**
   * Search and filter marketplace templates with multi-tenant access governance.
   */
  async searchTemplates(callerOrgId: string, callerUserId: string, dto: SearchMarketplaceDto) {
    const page = dto.page || 1;
    const limit = dto.limit || 12;
    const skip = (page - 1) * limit;

    const visibilityClause = this.buildVisibilityWhereClause(callerOrgId, callerUserId);

    const where: any = {
      AND: [
        visibilityClause,
        // Text Search
        dto.query
          ? {
              OR: [
                { name: { contains: dto.query, mode: 'insensitive' } },
                { summary: { contains: dto.query, mode: 'insensitive' } },
                { description: { contains: dto.query, mode: 'insensitive' } },
                { authorName: { contains: dto.query, mode: 'insensitive' } },
              ],
            }
          : {},
        // Department Filter
        dto.department && dto.department !== 'ALL'
          ? { department: dto.department.toLowerCase() }
          : {},
        // Category Filter
        dto.category && dto.category !== 'ALL'
          ? { category: dto.category.toLowerCase() }
          : {},
        // Industry Filter
        dto.industry && dto.industry !== 'ALL'
          ? { industry: dto.industry.toLowerCase() }
          : {},
        // Verified Only
        dto.verifiedOnly ? { isVerified: true } : {},
        // Community Only
        dto.communityOnly ? { isCommunity: true } : {},
        // Tag Filter
        dto.tag
          ? {
              templateTags: {
                some: {
                  tag: { slug: dto.tag.toLowerCase() },
                },
              },
            }
          : {},
      ],
    };

    // Determine sorting
    let orderBy: any = { totalImports: 'desc' };
    if (dto.sortBy === 'RATING') {
      orderBy = { ratingAverage: 'desc' };
    } else if (dto.sortBy === 'RECENT') {
      orderBy = { createdAt: 'desc' };
    } else if (dto.sortBy === 'NAME') {
      orderBy = { name: 'asc' };
    } else if (dto.sortBy === 'FEATURED') {
      orderBy = [{ isFeatured: 'desc' }, { ratingAverage: 'desc' }];
    }

    const [items, total] = await Promise.all([
      this.prisma.enterpriseWorkflowMarketplaceTemplate.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          templateTags: {
            include: { tag: true },
          },
        },
      }),
      this.prisma.enterpriseWorkflowMarketplaceTemplate.count({ where }),
    ]);

    const formattedItems = items.map((t) => ({
      id: t.id,
      templateKey: t.templateKey,
      name: t.name,
      slug: t.slug,
      summary: t.summary,
      department: t.department,
      category: t.category,
      industry: t.industry,
      visibility: t.visibility,
      status: t.status,
      licenseType: t.licenseType,
      authorName: t.authorName,
      isVerified: t.isVerified,
      isFeatured: t.isFeatured,
      activeVersion: t.activeVersion,
      totalImports: t.totalImports,
      ratingAverage: t.ratingAverage,
      reviewCount: t.reviewCount,
      estimatedComplexity: t.estimatedComplexity,
      iconUrl: t.iconUrl,
      tags: t.templateTags.map((tt) => tt.tag.name),
      createdAt: t.createdAt.toISOString(),
      publishedAt: t.publishedAt?.toISOString(),
    }));

    return {
      items: formattedItems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Retrieves featured, editor's pick, and top-rated templates for the marketplace landing view.
   */
  async getFeaturedTemplates(callerOrgId: string, callerUserId: string) {
    const visibilityClause = this.buildVisibilityWhereClause(callerOrgId, callerUserId);

    const [featured, trending, highestRated] = await Promise.all([
      // Curated / Featured
      this.prisma.enterpriseWorkflowMarketplaceTemplate.findMany({
        where: {
          AND: [visibilityClause, { isFeatured: true }],
        },
        orderBy: { ratingAverage: 'desc' },
        take: 4,
        include: { templateTags: { include: { tag: true } } },
      }),
      // Trending by Import Volume
      this.prisma.enterpriseWorkflowMarketplaceTemplate.findMany({
        where: visibilityClause,
        orderBy: { totalImports: 'desc' },
        take: 4,
        include: { templateTags: { include: { tag: true } } },
      }),
      // Highest Rated (min 1 review)
      this.prisma.enterpriseWorkflowMarketplaceTemplate.findMany({
        where: {
          AND: [visibilityClause, { reviewCount: { gt: 0 } }],
        },
        orderBy: { ratingAverage: 'desc' },
        take: 4,
        include: { templateTags: { include: { tag: true } } },
      }),
    ]);

    const format = (items: any[]) =>
      items.map((t) => ({
        id: t.id,
        templateKey: t.templateKey,
        name: t.name,
        slug: t.slug,
        summary: t.summary,
        department: t.department,
        category: t.category,
        authorName: t.authorName,
        isVerified: t.isVerified,
        isFeatured: t.isFeatured,
        ratingAverage: t.ratingAverage,
        totalImports: t.totalImports,
        activeVersion: t.activeVersion,
        estimatedComplexity: t.estimatedComplexity,
        tags: t.templateTags.map((tt: any) => tt.tag.name),
      }));

    return {
      featured: format(featured),
      trending: format(trending),
      highestRated: format(highestRated),
    };
  }

  /**
   * Returns template details with sanitized graph snapshot for visual preview.
   * Increments the template's viewCount counter asynchronously.
   */
  async getTemplateDetail(callerOrgId: string, callerUserId: string, templateIdOrSlug: string) {
    const template = await this.prisma.enterpriseWorkflowMarketplaceTemplate.findFirst({
      where: {
        OR: [{ id: templateIdOrSlug }, { slug: templateIdOrSlug }],
      },
      include: {
        templateTags: { include: { tag: true } },
        versions: {
          orderBy: { versionCode: 'desc' },
        },
        shares: {
          where: { isRevoked: false },
        },
      },
    });

    if (!template) {
      throw new NotFoundException(`Marketplace template "${templateIdOrSlug}" not found.`);
    }

    // Verify caller has permission to view this template
    const isPublic = template.visibility === MARKETPLACE_VISIBILITY.PUBLIC;
    const isSameOrg = template.organisationId === callerOrgId;
    const isShared = template.shares.some(
      (s) => s.sharedWithOrgId === callerOrgId || s.sharedWithUserId === callerUserId,
    );

    if (!isPublic && !isSameOrg && !isShared) {
      throw new ForbiddenException('You do not have access to view this restricted marketplace template.');
    }

    // Resolve active version graph snapshot for read-only preview
    const activeVersionObj =
      template.versions.find((v) => v.version === template.activeVersion) ||
      template.versions[0];

    // Asynchronously increment view count
    this.prisma.enterpriseWorkflowMarketplaceTemplate
      .update({
        where: { id: template.id },
        data: { viewCount: { increment: 1 } },
      })
      .catch((err) => this.logger.warn(`Failed to increment viewCount for ${template.id}: ${err.message}`));

    return {
      id: template.id,
      templateKey: template.templateKey,
      name: template.name,
      slug: template.slug,
      summary: template.summary,
      description: template.description,
      department: template.department,
      category: template.category,
      industry: template.industry,
      visibility: template.visibility,
      status: template.status,
      licenseType: template.licenseType,
      authorName: template.authorName,
      authorEmail: template.authorEmail,
      isVerified: template.isVerified,
      isFeatured: template.isFeatured,
      activeVersion: template.activeVersion,
      totalImports: template.totalImports,
      uniqueOrgsImported: template.uniqueOrgsImported,
      viewCount: template.viewCount + 1,
      ratingAverage: template.ratingAverage,
      reviewCount: template.reviewCount,
      estimatedComplexity: template.estimatedComplexity,
      requiredIntegrations: template.requiredIntegrations as string[],
      requiredPermissions: template.requiredPermissions as string[],
      iconUrl: template.iconUrl,
      bannerUrl: template.bannerUrl,
      tags: template.templateTags.map((tt) => tt.tag.name),
      createdAt: template.createdAt.toISOString(),
      publishedAt: template.publishedAt?.toISOString(),
      activeVersionSnapshot: activeVersionObj
        ? {
            version: activeVersionObj.version,
            nodeCount: activeVersionObj.nodeCount,
            triggerType: activeVersionObj.triggerType,
            releaseNotes: activeVersionObj.releaseNotes || undefined,
            graph: activeVersionObj.workflowGraphSnapshot as any,
          }
        : undefined,
      availableVersions: template.versions.map((v) => ({
        version: v.version,
        versionCode: v.versionCode,
        releaseNotes: v.releaseNotes,
        nodeCount: v.nodeCount,
        createdAt: v.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Retrieves all marketplace categories with template counts.
   */
  async getCategories() {
    const categories = await this.prisma.enterpriseWorkflowMarketplaceCategory.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
    });

    if (categories.length === 0) {
      // Seed default baseline categories if empty
      const defaultCategories = [
        { slug: 'sales-crm', name: 'Sales & CRM', description: 'Lead enrichment, VIP routing, and opportunity sync', icon: '🎯' },
        { slug: 'finance-billing', name: 'Finance & Billing', description: 'Invoicing, refund approvals, and Stripe reconciliation', icon: '💳' },
        { slug: 'customer-success', name: 'Customer Success', description: 'Onboarding sequences, health scores, and churn prevention', icon: '🛡️' },
        { slug: 'it-operations', name: 'IT & SecOps', description: 'PagerDuty incident triage, access provisioning, and alerts', icon: '🚨' },
        { slug: 'marketing-automation', name: 'Marketing Automation', description: 'Omnichannel campaigns, content gates, and attribution', icon: '📣' },
        { slug: 'hr-onboarding', name: 'HR & People Ops', description: 'Employee onboarding, contract sign-offs, and payroll gates', icon: '👥' },
      ];

      for (let i = 0; i < defaultCategories.length; i++) {
        await this.prisma.enterpriseWorkflowMarketplaceCategory.upsert({
          where: { slug: defaultCategories[i].slug },
          create: { ...defaultCategories[i], displayOrder: i },
          update: {},
        });
      }

      return defaultCategories.map((c) => ({ ...c, count: 0 }));
    }

    return categories;
  }
}
