import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { TelegramNotificationService } from '../../telegram/services/telegram-notification.service';
import { CreateApprovalDto, ReviewApprovalDto } from '../dto/approval.dto';

@Injectable()
export class ApprovalService {
  private readonly logger = new Logger(ApprovalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly telegramNotificationService: TelegramNotificationService,
  ) {}

  async createApproval(orgId: string, requestedById: string | null, dto: CreateApprovalDto) {
    const approval = await this.prisma.automationApproval.create({
      data: {
        organisationId: orgId,
        requestedById,
        actionType: dto.actionType,
        riskCategory: dto.riskCategory || 'category_c_high_impact',
        targetEntity: dto.targetEntity,
        targetEntityId: dto.targetEntityId,
        proposedPayload: dto.proposedPayload,
        agentExecutionId: dto.agentExecutionId,
        workflowExecutionId: dto.workflowExecutionId,
        stepKey: dto.stepKey,
        status: 'pending',
        expiresAt: new Date(Date.now() + 48 * 3600 * 1000), // 48h TTL
      },
    });

    this.logger.log(`Created approval request ${approval.id} for action ${dto.actionType} in org ${orgId}`);

    // Proactively notify organization admins via Telegram if linked
    try {
      const adminUsers = await this.prisma.organisationMember.findMany({
        where: { organisationId: orgId },
        select: { userId: true },
      });

      for (const admin of adminUsers) {
        await this.telegramNotificationService.dispatchNotification({
          userId: admin.userId,
          organisationId: orgId,
          title: 'Pending Approval Required',
          message: `${dto.actionType.toUpperCase()} on ${dto.targetEntity}. Review in Approval Inbox.`,
          category: 'task_reminder',
        });
      }
    } catch (err: any) {
      this.logger.warn(`Could not dispatch Telegram approval notification: ${err.message}`);
    }

    return approval;
  }

  async getPendingApprovals(orgId: string) {
    return this.prisma.automationApproval.findMany({
      where: {
        organisationId: orgId,
        status: 'pending',
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getApprovalById(orgId: string, approvalId: string) {
    const approval = await this.prisma.automationApproval.findFirst({
      where: { id: approvalId, organisationId: orgId },
      include: {
        agentExecution: true,
        workflowExecution: true,
      },
    });

    if (!approval) {
      throw new NotFoundException(`Approval with ID '${approvalId}' not found.`);
    }

    return approval;
  }

  async approve(orgId: string, userId: string, approvalId: string, dto?: ReviewApprovalDto) {
    // Atomic concurrency lock: update only if still pending
    const updateResult = await this.prisma.automationApproval.updateMany({
      where: {
        id: approvalId,
        organisationId: orgId,
        status: 'pending',
      },
      data: {
        status: 'approved',
        reviewedById: userId,
        reviewNotes: dto?.notes || 'Approved by user.',
        reviewedAt: new Date(),
        ...(dto?.editedPayload ? { proposedPayload: dto.editedPayload } : {}),
      },
    });

    if (updateResult.count === 0) {
      throw new BadRequestException('Approval has already been resolved or expired.');
    }

    const approval = await this.getApprovalById(orgId, approvalId);
    this.logger.log(`Approval ${approvalId} successfully APPROVED by user ${userId}.`);

    return approval;
  }

  async reject(orgId: string, userId: string, approvalId: string, notes?: string) {
    const updateResult = await this.prisma.automationApproval.updateMany({
      where: {
        id: approvalId,
        organisationId: orgId,
        status: 'pending',
      },
      data: {
        status: 'rejected',
        reviewedById: userId,
        reviewNotes: notes || 'Rejected by user.',
        reviewedAt: new Date(),
      },
    });

    if (updateResult.count === 0) {
      throw new BadRequestException('Approval has already been resolved or expired.');
    }

    this.logger.log(`Approval ${approvalId} REJECTED by user ${userId}.`);
    return this.getApprovalById(orgId, approvalId);
  }

  async getApprovalHistory(orgId: string) {
    return this.prisma.automationApproval.findMany({
      where: { organisationId: orgId },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });
  }
}
