import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  ESCALATION_ACTION,
  APPROVAL_STATUS,
  APPROVAL_AUDIT_ACTION,
  EscalationAction,
} from '@flowreach/shared';
import { TriggerEscalationDto } from '../dto/enterprise-workflow-approval.dto';
import { EnterpriseWorkflowOutboxService } from './enterprise-workflow-outbox.service';

@Injectable()
export class EnterpriseWorkflowEscalationService {
  private readonly logger = new Logger(EnterpriseWorkflowEscalationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly outboxService: EnterpriseWorkflowOutboxService,
  ) {}

  /**
   * Trigger an escalation step for an approval request with strict idempotency
   */
  async triggerEscalation(orgId: string, requestId: string, dto: TriggerEscalationDto) {
    this.logger.log(
      `Triggering escalation level ${dto.escalationLevel} (${dto.escalationAction}) for request "${requestId}" in org "${orgId}"`,
    );

    const request = await this.prisma.enterpriseWorkflowApprovalRequest.findFirst({
      where: { id: requestId, organisationId: orgId },
      include: { assignments: true },
    });
    if (!request) {
      throw new NotFoundException(`Approval request "${requestId}" not found`);
    }

    if (request.status !== APPROVAL_STATUS.PENDING && request.status !== APPROVAL_STATUS.IN_REVIEW) {
      this.logger.warn(
        `Skipping escalation: request "${requestId}" is already in resolved status "${request.status}"`,
      );
      return { skipped: true, reason: `Request in status ${request.status}` };
    }

    // 1. Idempotency Check: Prevent duplicate escalation for same level
    const existingEscalation = await this.prisma.enterpriseWorkflowEscalation.findFirst({
      where: {
        requestId,
        escalationLevel: dto.escalationLevel,
        status: 'TRIGGERED',
      },
    });

    if (existingEscalation) {
      this.logger.warn(
        `Escalation level ${dto.escalationLevel} has already been triggered for request "${requestId}". Suppressing duplicate.`,
      );
      return { skipped: true, existing: existingEscalation };
    }

    // 2. Persist Escalation Record
    const escalation = await this.prisma.enterpriseWorkflowEscalation.create({
      data: {
        organisationId: orgId,
        requestId,
        escalationLevel: dto.escalationLevel,
        escalationAction: dto.escalationAction,
        targetUserId: dto.targetUserId || null,
        targetRole: dto.targetRole || null,
        status: 'TRIGGERED',
        notes: dto.notes || null,
      },
    });

    // 3. Execute Escalation Action
    switch (dto.escalationAction) {
      case ESCALATION_ACTION.REMINDER:
        // Emit notification outbox event for reminder
        await this.outboxService.createEvent(orgId, {
          topic: 'workflow.approval.reminder',
          aggregateType: 'approval_request',
          aggregateId: requestId,
          payload: {
            requestId,
            title: request.approvalTitle,
            escalationLevel: dto.escalationLevel,
            assignments: request.assignments,
          },
        });
        break;

      case ESCALATION_ACTION.REASSIGN_MANAGER:
      case ESCALATION_ACTION.REASSIGN_ROLE:
        // Add new escalated assignment
        if (dto.targetUserId || dto.targetRole) {
          await this.prisma.enterpriseWorkflowApprovalAssignment.create({
            data: {
              requestId,
              organisationId: orgId,
              assignedType: dto.targetUserId ? 'user' : 'role',
              assignedToId: (dto.targetUserId || dto.targetRole)!,
              assignedUserId: dto.targetUserId || null,
              status: 'pending',
              isMandatory: true,
              orderIndex: (request.assignments?.length || 0) + 1,
            },
          });
          // Update request status to ESCALATED
          await this.prisma.enterpriseWorkflowApprovalRequest.update({
            where: { id: requestId },
            data: { status: APPROVAL_STATUS.ESCALATED },
          });
        }
        await this.outboxService.createEvent(orgId, {
          topic: 'workflow.approval.escalated',
          aggregateType: 'approval_request',
          aggregateId: requestId,
          payload: {
            requestId,
            action: dto.escalationAction,
            targetUserId: dto.targetUserId,
            targetRole: dto.targetRole,
          },
        });
        break;

      case ESCALATION_ACTION.AUTO_CANCEL:
        await this.prisma.enterpriseWorkflowApprovalRequest.update({
          where: { id: requestId },
          data: {
            status: APPROVAL_STATUS.CANCELLED,
            resolvedAt: new Date(),
            resolutionDetails: { cancelledBy: 'SLA_ESCALATION_WATCHDOG', reason: 'Auto-cancelled due to SLA escalation policy' },
          },
        });
        break;
    }

    // 4. Record Immutable Audit
    await this.prisma.enterpriseWorkflowApprovalAudit.create({
      data: {
        organisationId: orgId,
        requestId,
        executionId: request.executionId,
        actorType: 'SLA_WATCHDOG',
        action: APPROVAL_AUDIT_ACTION.ESCALATED,
        details: {
          level: dto.escalationLevel,
          action: dto.escalationAction,
          targetUserId: dto.targetUserId,
          targetRole: dto.targetRole,
          notes: dto.notes,
        },
      },
    });

    return { skipped: false, escalation };
  }

  /**
   * List escalations for a request
   */
  async listEscalations(orgId: string, requestId: string) {
    return this.prisma.enterpriseWorkflowEscalation.findMany({
      where: { organisationId: orgId, requestId },
      orderBy: { escalationLevel: 'asc' },
    });
  }
}
