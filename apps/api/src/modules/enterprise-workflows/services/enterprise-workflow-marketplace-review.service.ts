// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW MARKETPLACE REVIEW & REPUTATION SERVICE
// Phase 21, Stage 13: Community Ratings, Verified Import Badges & Abuse Reports
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  SubmitMarketplaceReviewDto,
  ReportMarketplaceTemplateDto,
} from '../dto/enterprise-workflow-marketplace.dto';

@Injectable()
export class EnterpriseWorkflowMarketplaceReviewService {
  private readonly logger = new Logger(EnterpriseWorkflowMarketplaceReviewService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Submits or updates a rating and review for a template.
   * Enforces 1 review per user and verifies import status.
   */
  async submitReview(
    callerOrgId: string,
    callerUserId: string,
    callerUserName: string,
    templateId: string,
    dto: SubmitMarketplaceReviewDto,
  ) {
    if (!dto.rating || dto.rating < 1 || dto.rating > 5) {
      throw new BadRequestException('Rating must be an integer between 1 and 5.');
    }

    const template = await this.prisma.enterpriseWorkflowMarketplaceTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      throw new NotFoundException(`Template ${templateId} not found.`);
    }

    // Verify whether this organization has imported the template
    const importRecord = await this.prisma.enterpriseWorkflowMarketplaceImport.findFirst({
      where: {
        templateId,
        importingOrgId: callerOrgId,
      },
    });

    const isVerifiedImport = !!importRecord;

    const review = await this.prisma.$transaction(async (tx) => {
      // Upsert user review (1 review per user per template)
      const rev = await tx.enterpriseWorkflowMarketplaceReview.upsert({
        where: {
          templateId_userId: {
            templateId,
            userId: callerUserId,
          },
        },
        create: {
          templateId,
          organisationId: callerOrgId,
          userId: callerUserId,
          userName: callerUserName || 'Enterprise User',
          rating: dto.rating,
          title: dto.title,
          comment: dto.comment,
          isVerifiedImport,
          moderationStatus: 'APPROVED',
        },
        update: {
          rating: dto.rating,
          title: dto.title,
          comment: dto.comment,
          isVerifiedImport,
          updatedAt: new Date(),
        },
      });

      // Recalculate average rating and review count
      const aggregates = await tx.enterpriseWorkflowMarketplaceReview.aggregate({
        where: {
          templateId,
          moderationStatus: 'APPROVED',
        },
        _avg: { rating: true },
        _count: { rating: true },
      });

      const avg = aggregates._avg.rating || 0;
      const count = aggregates._count.rating || 0;

      await tx.enterpriseWorkflowMarketplaceTemplate.update({
        where: { id: templateId },
        data: {
          ratingAverage: Math.round(avg * 10) / 10,
          reviewCount: count,
        },
      });

      // Audit log
      await tx.enterpriseWorkflowMarketplaceAudit.create({
        data: {
          organisationId: callerOrgId,
          userId: callerUserId,
          templateId,
          event: 'REVIEW_SUBMITTED',
          details: {
            rating: dto.rating,
            isVerifiedImport,
          },
        },
      });

      return rev;
    });

    this.logger.log(`User ${callerUserId} reviewed template ${templateId} with ${dto.rating} stars`);
    return review;
  }

  /**
   * Retrieves all approved reviews for a marketplace template.
   */
  async listReviews(templateId: string) {
    return this.prisma.enterpriseWorkflowMarketplaceReview.findMany({
      where: {
        templateId,
        moderationStatus: 'APPROVED',
      },
      orderBy: [{ helpfulCount: 'desc' }, { createdAt: 'desc' }],
      take: 50,
    });
  }

  /**
   * Marks a review as helpful or unhelpful, preventing duplicate voting.
   */
  async voteReviewHelpful(callerUserId: string, reviewId: string, isHelpful: boolean) {
    const review = await this.prisma.enterpriseWorkflowMarketplaceReview.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundException(`Review ${reviewId} not found.`);
    }

    if (review.userId === callerUserId) {
      throw new BadRequestException('Cannot vote on your own review.');
    }

    await this.prisma.$transaction(async (tx) => {
      // Upsert vote
      await tx.enterpriseWorkflowMarketplaceReviewVote.upsert({
        where: {
          reviewId_userId: {
            reviewId,
            userId: callerUserId,
          },
        },
        create: {
          reviewId,
          userId: callerUserId,
          isHelpful,
        },
        update: {
          isHelpful,
        },
      });

      // Count positive helpful votes
      const helpfulCount = await tx.enterpriseWorkflowMarketplaceReviewVote.count({
        where: { reviewId, isHelpful: true },
      });

      await tx.enterpriseWorkflowMarketplaceReview.update({
        where: { id: reviewId },
        data: { helpfulCount },
      });
    });

    return { success: true, reviewId };
  }

  /**
   * Submits a report flagging a template for security, spam, or copyright concerns.
   */
  async reportTemplate(
    callerOrgId: string,
    callerUserId: string,
    templateId: string,
    dto: ReportMarketplaceTemplateDto,
  ) {
    const template = await this.prisma.enterpriseWorkflowMarketplaceTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      throw new NotFoundException(`Template ${templateId} not found.`);
    }

    const report = await this.prisma.enterpriseWorkflowMarketplaceReport.create({
      data: {
        templateId,
        reportingOrgId: callerOrgId,
        reportingUserId: callerUserId,
        reason: dto.reason,
        details: dto.details,
        status: 'PENDING',
      },
    });

    this.logger.warn(
      `Template ${templateId} reported by user ${callerUserId} for ${dto.reason}`,
    );

    return report;
  }
}
