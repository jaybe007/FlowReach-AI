// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW MARKETPLACE MODERATION SERVICE
// Phase 21, Stage 13: Administrative Governance, Submission Queues & Platform Analytics
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ModerationDecisionDto } from '../dto/enterprise-workflow-marketplace.dto';
import {
  MARKETPLACE_STATUS,
  MARKETPLACE_MODERATION_ACTION,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowMarketplaceModerationService {
  private readonly logger = new Logger(EnterpriseWorkflowMarketplaceModerationService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieves pending submissions awaiting administrative moderation.
   */
  async getModerationQueue(statusFilter?: string) {
    const status = statusFilter || MARKETPLACE_STATUS.SUBMITTED;

    return this.prisma.enterpriseWorkflowMarketplaceTemplate.findMany({
      where: {
        status: status === 'ALL' ? undefined : status,
      },
      orderBy: { createdAt: 'asc' },
      include: {
        templateTags: { include: { tag: true } },
        versions: {
          orderBy: { versionCode: 'desc' },
          take: 1,
        },
      },
    });
  }

  /**
   * Applies an administrative moderation decision on a marketplace template.
   */
  async applyModerationDecision(
    moderatorUserId: string,
    templateId: string,
    dto: ModerationDecisionDto,
  ) {
    const template = await this.prisma.enterpriseWorkflowMarketplaceTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      throw new NotFoundException(`Template ${templateId} not found.`);
    }

    const previousStatus = template.status;
    let newStatus = previousStatus;

    switch (dto.action) {
      case MARKETPLACE_MODERATION_ACTION.APPROVED:
        newStatus = MARKETPLACE_STATUS.PUBLISHED;
        break;
      case MARKETPLACE_MODERATION_ACTION.REJECTED:
        newStatus = MARKETPLACE_STATUS.REJECTED;
        break;
      case MARKETPLACE_MODERATION_ACTION.CHANGES_REQUESTED:
        newStatus = 'CHANGES_REQUESTED';
        break;
      case MARKETPLACE_MODERATION_ACTION.SUSPENDED:
        newStatus = MARKETPLACE_STATUS.SUSPENDED;
        break;
      case MARKETPLACE_MODERATION_ACTION.RESTORED:
        newStatus = MARKETPLACE_STATUS.PUBLISHED;
        break;
      default:
        throw new BadRequestException(`Invalid moderation action: ${dto.action}`);
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // Update template status
      const updatedTemplate = await tx.enterpriseWorkflowMarketplaceTemplate.update({
        where: { id: templateId },
        data: {
          status: newStatus,
          publishedAt: newStatus === MARKETPLACE_STATUS.PUBLISHED ? new Date() : template.publishedAt,
          updatedAt: new Date(),
        },
      });

      // Record moderation ledger in Model 334
      const moderation = await tx.enterpriseWorkflowMarketplaceModeration.create({
        data: {
          templateId,
          moderatorUserId,
          action: dto.action,
          previousStatus,
          newStatus,
          comments: dto.comments || null,
          validationScore: 100,
          securityCheckPassed: true,
        },
      });

      // Audit log
      await tx.enterpriseWorkflowMarketplaceAudit.create({
        data: {
          organisationId: template.organisationId,
          userId: moderatorUserId,
          templateId,
          event: `MODERATION_${dto.action}`,
          details: {
            previousStatus,
            newStatus,
            comments: dto.comments,
          },
        },
      });

      return { template: updatedTemplate, moderation };
    });

    this.logger.log(
      `Moderation action ${dto.action} applied to template ${templateId} by moderator ${moderatorUserId}`,
    );

    return result;
  }

  /**
   * Retrieves pending content and abuse reports for administrative review.
   */
  async listReports(status: string = 'PENDING') {
    return this.prisma.enterpriseWorkflowMarketplaceReport.findMany({
      where: {
        status: status === 'ALL' ? undefined : status,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        template: {
          select: {
            name: true,
            slug: true,
            department: true,
            authorName: true,
          },
        },
      },
    });
  }

  /**
   * Resolves a reported template concern.
   */
  async resolveReport(
    moderatorUserId: string,
    reportId: string,
    action: 'DISMISS' | 'SUSPEND_TEMPLATE',
    resolutionNotes: string,
  ) {
    const report = await this.prisma.enterpriseWorkflowMarketplaceReport.findUnique({
      where: { id: reportId },
    });

    if (!report) {
      throw new NotFoundException(`Report ${reportId} not found.`);
    }

    return this.prisma.$transaction(async (tx) => {
      const newStatus = action === 'DISMISS' ? 'RESOLVED_DISMISSED' : 'RESOLVED_REMOVED';

      const updatedReport = await tx.enterpriseWorkflowMarketplaceReport.update({
        where: { id: reportId },
        data: {
          status: newStatus,
          resolvedAt: new Date(),
          resolvedById: moderatorUserId,
          resolutionNotes,
        },
      });

      if (action === 'SUSPEND_TEMPLATE') {
        await tx.enterpriseWorkflowMarketplaceTemplate.update({
          where: { id: report.templateId },
          data: { status: MARKETPLACE_STATUS.SUSPENDED },
        });

        await tx.enterpriseWorkflowMarketplaceModeration.create({
          data: {
            templateId: report.templateId,
            moderatorUserId,
            action: MARKETPLACE_MODERATION_ACTION.SUSPENDED,
            previousStatus: 'PUBLISHED',
            newStatus: MARKETPLACE_STATUS.SUSPENDED,
            comments: `Suspended due to report resolution: ${resolutionNotes}`,
          },
        });
      }

      return updatedReport;
    });
  }

  /**
   * Computes platform-wide marketplace telemetry and analytics.
   */
  async getMarketplaceAnalytics() {
    const [
      totalTemplates,
      publishedTemplates,
      totalImports,
      uniqueImportOrgs,
      totalReviews,
      avgRating,
      departmentBreakdown,
    ] = await Promise.all([
      this.prisma.enterpriseWorkflowMarketplaceTemplate.count(),
      this.prisma.enterpriseWorkflowMarketplaceTemplate.count({
        where: { status: MARKETPLACE_STATUS.PUBLISHED },
      }),
      this.prisma.enterpriseWorkflowMarketplaceImport.count(),
      this.prisma.enterpriseWorkflowMarketplaceImport.groupBy({
        by: ['importingOrgId'],
      }),
      this.prisma.enterpriseWorkflowMarketplaceReview.count(),
      this.prisma.enterpriseWorkflowMarketplaceTemplate.aggregate({
        where: { status: MARKETPLACE_STATUS.PUBLISHED },
        _avg: { ratingAverage: true },
      }),
      this.prisma.enterpriseWorkflowMarketplaceTemplate.groupBy({
        by: ['department'],
        _count: { id: true },
      }),
    ]);

    return {
      totalTemplates,
      publishedTemplates,
      totalImports,
      uniqueImportingOrgsCount: uniqueImportOrgs.length,
      totalReviews,
      averageRating: Math.round((avgRating._avg.ratingAverage || 0) * 10) / 10,
      departments: departmentBreakdown.map((d) => ({
        department: d.department,
        count: d._count.id,
      })),
    };
  }
}
