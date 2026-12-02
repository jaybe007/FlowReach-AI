import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  SubmitCampaignApprovalDto,
  ReviewCampaignApprovalDto,
} from '../dto/marketing.dto';
import {
  MARKETING_APPROVAL_STATUS,
  MARKETING_CAMPAIGN_STATUS,
} from '@flowreach/shared';

@Injectable()
export class MarketingApprovalService {
  private readonly logger = new Logger(MarketingApprovalService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Submit campaign for enterprise review & approval
   */
  async submitForApproval(
    organisationId: string,
    campaignId: string,
    submittedByUserId: string,
    dto: SubmitCampaignApprovalDto,
  ) {
    const campaign = await this.prisma.marketingCampaign.findFirst({
      where: { id: campaignId, organisationId },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found in this organisation`);
    }

    if (
      campaign.status !== MARKETING_CAMPAIGN_STATUS.DRAFT &&
      campaign.status !== MARKETING_CAMPAIGN_STATUS.AWAITING_APPROVAL
    ) {
      throw new BadRequestException(
        `Only campaigns in "draft" or "awaiting_approval" can be submitted for review`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const approval = await tx.marketingCampaignApproval.create({
        data: {
          campaignId,
          requestedByUserId: submittedByUserId,
          reviewedByUserId: dto.assignedToUserId || null,
          status: 'pending',
          reviewerComments: dto.submissionNotes || 'Submitted for enterprise marketing approval',
        },
      });

      await tx.marketingCampaign.update({
        where: { id: campaignId },
        data: {
          status: MARKETING_CAMPAIGN_STATUS.AWAITING_APPROVAL,
          approvalStatus: MARKETING_APPROVAL_STATUS.PENDING,
          requiresApproval: true,
        },
      });

      await tx.marketingCampaignEvent.create({
        data: {
          campaignId,
          actorUserId: submittedByUserId,
          actorType: 'user',
          eventType: 'SUBMITTED_APPROVAL',
          eventDetails: { assignedToUserId: dto.assignedToUserId },
        },
      });

      this.logger.log(`Campaign ${campaignId} submitted for approval by ${submittedByUserId}`);
      return approval;
    });
  }

  /**
   * Review and decide on campaign approval (Approve / Reject / Changes Requested)
   */
  async reviewApproval(
    organisationId: string,
    campaignId: string,
    reviewerUserId: string,
    dto: ReviewCampaignApprovalDto,
  ) {
    const campaign = await this.prisma.marketingCampaign.findFirst({
      where: { id: campaignId, organisationId },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    if (campaign.ownerUserId === reviewerUserId && dto.decision === 'approve') {
      throw new ForbiddenException(
        'Enterprise Governance Policy: Campaign owners cannot approve their own campaigns',
      );
    }

    if (
      (dto.decision === 'reject' || dto.decision === 'request_changes') &&
      (!dto.reviewComments || dto.reviewComments.trim().length === 0)
    ) {
      throw new BadRequestException('A review comment/reason is mandatory when rejecting or requesting changes');
    }

    return this.prisma.$transaction(async (tx) => {
      let approval = await tx.marketingCampaignApproval.findFirst({
        where: { campaignId, status: 'pending' },
        orderBy: { requestedAt: 'desc' },
      });

      const approvalDecision = dto.decision === 'request_changes' ? 'changes_requested' : dto.decision;

      if (approval) {
        approval = await tx.marketingCampaignApproval.update({
          where: { id: approval.id },
          data: {
            reviewedByUserId: reviewerUserId,
            status: approvalDecision,
            reviewerComments: dto.reviewComments || null,
            reviewedAt: new Date(),
          },
        });
      } else {
        approval = await tx.marketingCampaignApproval.create({
          data: {
            campaignId,
            requestedByUserId: campaign.ownerUserId,
            reviewedByUserId: reviewerUserId,
            status: approvalDecision,
            reviewerComments: dto.reviewComments || null,
            reviewedAt: new Date(),
          },
        });
      }

      let newStatus: string = campaign.status;
      let newApprovalStatus: string = MARKETING_APPROVAL_STATUS.PENDING;

      if (dto.decision === 'approve') {
        newStatus = MARKETING_CAMPAIGN_STATUS.APPROVED;
        newApprovalStatus = MARKETING_APPROVAL_STATUS.APPROVED;
      } else if (dto.decision === 'reject') {
        newStatus = MARKETING_CAMPAIGN_STATUS.DRAFT;
        newApprovalStatus = MARKETING_APPROVAL_STATUS.REJECTED;
      } else if (dto.decision === 'request_changes') {
        newStatus = MARKETING_CAMPAIGN_STATUS.DRAFT;
        newApprovalStatus = MARKETING_APPROVAL_STATUS.CHANGES_REQUESTED;
      }

      await tx.marketingCampaign.update({
        where: { id: campaignId },
        data: {
          status: newStatus,
          approvalStatus: newApprovalStatus,
        },
      });

      await tx.marketingCampaignEvent.create({
        data: {
          campaignId,
          actorUserId: reviewerUserId,
          actorType: 'user',
          eventType: dto.decision === 'approve' ? 'APPROVED' : 'REJECTED',
          eventDetails: { decision: dto.decision, comments: dto.reviewComments },
        },
      });

      this.logger.log(`Campaign ${campaignId} approval decision: ${dto.decision} by ${reviewerUserId}`);
      return approval;
    });
  }

  /**
   * Retrieve approval history for a campaign
   */
  async getApprovalHistory(organisationId: string, campaignId: string) {
    const campaign = await this.prisma.marketingCampaign.findFirst({
      where: { id: campaignId, organisationId },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    return this.prisma.marketingCampaignApproval.findMany({
      where: { campaignId },
      orderBy: { requestedAt: 'desc' },
    });
  }
}
