import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  APPROVAL_STATUS,
  APPROVAL_DECISION,
  APPROVAL_POLICY_OUTCOME,
  APPROVAL_AUDIT_ACTION,
  EnterpriseApprovalStatus,
  ApprovalDecision,
  ApprovalPolicyOutcome,
} from '@flowreach/shared';
import {
  CreateApprovalRequestDto,
  SubmitApprovalDecisionDto,
  CreateApprovalPolicyDto,
  CreateApprovalDelegationDto,
} from '../dto/enterprise-workflow-approval.dto';
import * as crypto from 'crypto';

@Injectable()
export class EnterpriseWorkflowApprovalService {
  private readonly logger = new Logger(EnterpriseWorkflowApprovalService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create an enterprise approval request with assigned participants
   */
  async createApprovalRequest(orgId: string, dto: CreateApprovalRequestDto) {
    this.logger.log(
      `Creating approval request "${dto.approvalTitle}" for execution "${dto.executionId}" in org "${orgId}"`,
    );

    // Verify execution exists and belongs to org
    const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
      where: { id: dto.executionId, organisationId: orgId },
    });
    if (!execution) {
      throw new NotFoundException(`Workflow execution "${dto.executionId}" not found`);
    }

    const expiresAt = dto.expiresInMinutes
      ? new Date(Date.now() + dto.expiresInMinutes * 60 * 1000)
      : null;

    const request = await this.prisma.enterpriseWorkflowApprovalRequest.create({
      data: {
        executionId: dto.executionId,
        organisationId: orgId,
        nodeKey: dto.nodeKey,
        approvalTitle: dto.approvalTitle,
        approvalDescription: dto.approvalDescription || null,
        requiredRole: dto.requiredRole || 'manager',
        approvalType: dto.approvalType || 'single',
        priority: dto.priority || 'normal',
        requestingUserId: dto.requestingUserId || null,
        policyId: dto.policyId || null,
        formId: dto.formId || null,
        chainLevel: dto.chainLevel || 1,
        maxChainLevels: dto.maxChainLevels || 1,
        minimumApprovals: dto.minimumApprovals || 1,
        status: APPROVAL_STATUS.PENDING,
        proposedChanges: dto.proposedChanges || {},
        contextSnapshot: dto.contextSnapshot || {},
        expiresAt,
      },
    });

    // Create assignments if provided
    if (dto.assignments && dto.assignments.length > 0) {
      await Promise.all(
        dto.assignments.map((assignment, index) =>
          this.prisma.enterpriseWorkflowApprovalAssignment.create({
            data: {
              requestId: request.id,
              organisationId: orgId,
              assignedType: assignment.assignedType,
              assignedToId: assignment.assignedToId,
              assignedUserId: assignment.assignedUserId || (assignment.assignedType === 'user' ? assignment.assignedToId : null),
              isMandatory: assignment.isMandatory !== undefined ? assignment.isMandatory : true,
              orderIndex: assignment.orderIndex !== undefined ? assignment.orderIndex : index,
              status: 'pending',
            },
          }),
        ),
      );
    }

    // Record immutable audit entry
    await this.recordAudit({
      organisationId: orgId,
      requestId: request.id,
      executionId: dto.executionId,
      actorUserId: dto.requestingUserId || null,
      actorType: dto.requestingUserId ? 'USER' : 'SYSTEM',
      action: APPROVAL_AUDIT_ACTION.CREATED,
      details: {
        title: dto.approvalTitle,
        nodeKey: dto.nodeKey,
        priority: dto.priority || 'normal',
        expiresAt,
        assignmentCount: dto.assignments?.length || 0,
      },
    });

    return this.getApprovalById(orgId, request.id);
  }

  /**
   * Retrieve approval request by ID with tenant isolation
   */
  async getApprovalById(orgId: string, requestId: string) {
    const request = await this.prisma.enterpriseWorkflowApprovalRequest.findFirst({
      where: { id: requestId, organisationId: orgId },
      include: {
        assignments: { orderBy: { orderIndex: 'asc' } },
        decisions: { orderBy: { decidedAt: 'desc' } },
        policy: true,
        form: true,
        slaInstances: true,
        escalations: true,
      },
    });

    if (!request) {
      throw new NotFoundException(`Approval request "${requestId}" not found`);
    }

    return request;
  }

  /**
   * List approvals with filtering
   */
  async listApprovals(
    orgId: string,
    filters: {
      status?: string;
      assignedUserId?: string;
      executionId?: string;
      priority?: string;
    } = {},
  ) {
    const where: any = { organisationId: orgId };
    if (filters.status) where.status = filters.status;
    if (filters.executionId) where.executionId = filters.executionId;
    if (filters.priority) where.priority = filters.priority;

    if (filters.assignedUserId) {
      where.assignments = {
        some: {
          OR: [
            { assignedUserId: filters.assignedUserId },
            { assignedToId: filters.assignedUserId },
          ],
        },
      };
    }

    return this.prisma.enterpriseWorkflowApprovalRequest.findMany({
      where,
      include: {
        assignments: true,
        decisions: true,
        policy: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * List pending approvals inbox for a specific user and their roles
   */
  async listPendingInbox(orgId: string, userId: string, roles: string[] = []) {
    // Check if user has active delegations assigned to them
    const now = new Date();
    const activeDelegations = await this.prisma.enterpriseWorkflowApprovalDelegation.findMany({
      where: {
        organisationId: orgId,
        delegateeUserId: userId,
        isActive: true,
        startDate: { lte: now },
        endDate: { gte: now },
      },
    });
    const delegatedFromUserIds = activeDelegations.map((d) => d.delegatorUserId);

    return this.prisma.enterpriseWorkflowApprovalRequest.findMany({
      where: {
        organisationId: orgId,
        status: { in: [APPROVAL_STATUS.PENDING, APPROVAL_STATUS.IN_REVIEW] },
        assignments: {
          some: {
            status: 'pending',
            OR: [
              { assignedUserId: userId },
              { assignedToId: userId },
              { assignedToId: { in: roles }, assignedType: 'role' },
              { assignedUserId: { in: delegatedFromUserIds } },
              { assignedToId: { in: delegatedFromUserIds } },
            ],
          },
        },
      },
      include: {
        assignments: true,
        decisions: true,
        policy: true,
        form: true,
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
    });
  }

  /**
   * Submit an approval decision with security guards, anti-cheat & consensus evaluation
   */
  async submitDecision(
    orgId: string,
    requestId: string,
    approverUserId: string,
    dto: SubmitApprovalDecisionDto,
  ) {
    const request = await this.getApprovalById(orgId, requestId);

    // 1. Status Guard: Must be pending or in_review
    if (request.status !== APPROVAL_STATUS.PENDING && request.status !== APPROVAL_STATUS.IN_REVIEW) {
      throw new BadRequestException(
        `Cannot submit decision for approval request in status "${request.status}"`,
      );
    }

    // 2. Expiry Guard
    if (request.expiresAt && request.expiresAt < new Date()) {
      await this.expireApprovalRequest(orgId, requestId);
      throw new BadRequestException(`Approval request "${requestId}" has expired`);
    }

    // 3. Self-Approval Guard
    if (
      request.requestingUserId &&
      request.requestingUserId === approverUserId &&
      request.policy &&
      !request.policy.allowSelfApproval
    ) {
      throw new ForbiddenException(
        'Self-approval is strictly prohibited by policy for this request',
      );
    }

    // 4. Duplicate Decision Guard
    const existingDecision = request.decisions.find(
      (d) => d.approverUserId === approverUserId,
    );
    if (existingDecision) {
      throw new BadRequestException(
        `User "${approverUserId}" has already submitted a decision for request "${requestId}"`,
      );
    }

    // 5. Generate Cryptographic Signature Proof
    const signatureHash =
      dto.signatureHash ||
      crypto
        .createHash('sha256')
        .update(
          `${orgId}:${requestId}:${approverUserId}:${dto.decision}:${Date.now()}:${crypto.randomBytes(8).toString('hex')}`,
        )
        .digest('hex');

    // 6. Persist Decision
    const decisionRecord = await this.prisma.enterpriseWorkflowApprovalDecision.create({
      data: {
        requestId,
        approverUserId,
        decision: dto.decision,
        comments: dto.comments || null,
        signatureHash,
        delegatedToUserId: dto.delegatedToUserId || null,
        metadata: dto.metadata || {},
      },
    });

    // 7. Update matching assignment to completed
    await this.prisma.enterpriseWorkflowApprovalAssignment.updateMany({
      where: {
        requestId,
        OR: [
          { assignedUserId: approverUserId },
          { assignedToId: approverUserId },
        ],
        status: 'pending',
      },
      data: {
        status: dto.decision === 'delegated' ? 'delegated' : dto.decision,
        completedAt: new Date(),
      },
    });

    // 8. Record Immutable Audit
    await this.recordAudit({
      organisationId: orgId,
      requestId,
      executionId: request.executionId,
      actorUserId: approverUserId,
      actorType: 'USER',
      action: dto.decision.toUpperCase(),
      details: {
        decision: dto.decision,
        comments: dto.comments,
        signatureHash,
        delegatedToUserId: dto.delegatedToUserId,
      },
    });

    // 9. If delegated, create new assignment for delegatee
    if (dto.decision === 'delegated' && dto.delegatedToUserId) {
      await this.prisma.enterpriseWorkflowApprovalAssignment.create({
        data: {
          requestId,
          organisationId: orgId,
          assignedType: 'user',
          assignedToId: dto.delegatedToUserId,
          assignedUserId: dto.delegatedToUserId,
          status: 'pending',
          isMandatory: true,
          orderIndex: (request.assignments?.length || 0) + 1,
        },
      });
      await this.recordAudit({
        organisationId: orgId,
        requestId,
        executionId: request.executionId,
        actorUserId: approverUserId,
        actorType: 'USER',
        action: APPROVAL_AUDIT_ACTION.DELEGATED,
        details: { delegateeUserId: dto.delegatedToUserId },
      });
    }

    // 10. Re-fetch all decisions to evaluate Consensus Policy
    const allDecisions = await this.prisma.enterpriseWorkflowApprovalDecision.findMany({
      where: { requestId },
    });

    const consensus = this.evaluateConsensusPolicy(
      request.policy,
      request.minimumApprovals,
      request.assignments.length,
      allDecisions,
    );

    this.logger.log(
      `Consensus evaluation for approval request "${requestId}": isResolved=${consensus.isResolved}, outcome=${consensus.outcome}`,
    );

    let updatedRequest = request;

    if (consensus.isResolved) {
      if (consensus.outcome === APPROVAL_STATUS.APPROVED) {
        // Multi-level chain check: if current level < maxLevels, advance to next level!
        if (request.chainLevel < request.maxChainLevels) {
          const nextLevel = request.chainLevel + 1;
          this.logger.log(
            `Approval request "${requestId}" advancing from chain level ${request.chainLevel} to ${nextLevel}`,
          );
          updatedRequest = await this.prisma.enterpriseWorkflowApprovalRequest.update({
            where: { id: requestId },
            data: {
              chainLevel: nextLevel,
              status: APPROVAL_STATUS.PENDING,
            },
            include: {
              assignments: true,
              decisions: true,
              policy: true,
              form: true,
              slaInstances: true,
              escalations: true,
            },
          });
          await this.recordAudit({
            organisationId: orgId,
            requestId,
            executionId: request.executionId,
            actorUserId: approverUserId,
            actorType: 'SYSTEM',
            action: 'CHAIN_LEVEL_ADVANCED',
            details: { newLevel: nextLevel, maxLevels: request.maxChainLevels },
          });
        } else {
          // Final approval
          updatedRequest = await this.prisma.enterpriseWorkflowApprovalRequest.update({
            where: { id: requestId },
            data: {
              status: APPROVAL_STATUS.APPROVED,
              resolvedAt: new Date(),
              resolutionDetails: {
                resolvedBy: approverUserId,
                consensusOutcome: consensus.outcome,
                totalApprovals: consensus.approvalCount,
              },
            },
            include: {
              assignments: true,
              decisions: true,
              policy: true,
              form: true,
              slaInstances: true,
              escalations: true,
            },
          });
        }
      } else if (consensus.outcome === APPROVAL_STATUS.REJECTED) {
        // Rejected
        updatedRequest = await this.prisma.enterpriseWorkflowApprovalRequest.update({
          where: { id: requestId },
          data: {
            status: APPROVAL_STATUS.REJECTED,
            resolvedAt: new Date(),
            resolutionDetails: {
              rejectedBy: approverUserId,
              reason: dto.comments || 'Rejected by approver',
            },
          },
          include: {
            assignments: true,
            decisions: true,
            policy: true,
            form: true,
            slaInstances: true,
            escalations: true,
          },
        });
      }
    }

    return {
      request: updatedRequest,
      decision: decisionRecord,
      consensus,
    };
  }

  /**
   * Evaluate consensus policy outcome based on registered decisions
   */
  evaluateConsensusPolicy(
    policy: any,
    minimumApprovals: number,
    totalAssignments: number,
    decisions: any[],
  ): { isResolved: boolean; outcome: string; approvalCount: number; rejectionCount: number } {
    const outcomeRule = policy?.outcomeRule || APPROVAL_POLICY_OUTCOME.ALL_APPROVE;
    const requiredMin = policy?.minimumApprovalCount || minimumApprovals || 1;
    const majorityPct = policy?.majorityThresholdPct || 50;

    const approvals = decisions.filter((d) => d.decision === 'approved');
    const rejections = decisions.filter((d) => d.decision === 'rejected');

    const approvalCount = approvals.length;
    const rejectionCount = rejections.length;

    // Rule: FIRST_RESPONSE
    if (outcomeRule === APPROVAL_POLICY_OUTCOME.FIRST_RESPONSE) {
      if (rejectionCount > 0) return { isResolved: true, outcome: APPROVAL_STATUS.REJECTED, approvalCount, rejectionCount };
      if (approvalCount > 0) return { isResolved: true, outcome: APPROVAL_STATUS.APPROVED, approvalCount, rejectionCount };
      return { isResolved: false, outcome: APPROVAL_STATUS.PENDING, approvalCount, rejectionCount };
    }

    // Rule: ANY_APPROVE
    if (outcomeRule === APPROVAL_POLICY_OUTCOME.ANY_APPROVE) {
      if (approvalCount > 0) return { isResolved: true, outcome: APPROVAL_STATUS.APPROVED, approvalCount, rejectionCount };
      if (totalAssignments > 0 && rejectionCount >= totalAssignments) {
        return { isResolved: true, outcome: APPROVAL_STATUS.REJECTED, approvalCount, rejectionCount };
      }
      return { isResolved: false, outcome: APPROVAL_STATUS.PENDING, approvalCount, rejectionCount };
    }

    // Rule: MINIMUM_APPROVAL_COUNT
    if (outcomeRule === APPROVAL_POLICY_OUTCOME.MINIMUM_APPROVAL_COUNT) {
      if (approvalCount >= requiredMin) return { isResolved: true, outcome: APPROVAL_STATUS.APPROVED, approvalCount, rejectionCount };
      if (totalAssignments > 0 && totalAssignments - rejectionCount < requiredMin) {
        return { isResolved: true, outcome: APPROVAL_STATUS.REJECTED, approvalCount, rejectionCount };
      }
      return { isResolved: false, outcome: APPROVAL_STATUS.PENDING, approvalCount, rejectionCount };
    }

    // Rule: MAJORITY_APPROVE
    if (outcomeRule === APPROVAL_POLICY_OUTCOME.MAJORITY_APPROVE) {
      const denominator = totalAssignments > 0 ? totalAssignments : decisions.length;
      const approvalPct = denominator > 0 ? (approvalCount / denominator) * 100 : 0;
      const rejectionPct = denominator > 0 ? (rejectionCount / denominator) * 100 : 0;

      if (approvalPct >= majorityPct) return { isResolved: true, outcome: APPROVAL_STATUS.APPROVED, approvalCount, rejectionCount };
      if (rejectionPct > 100 - majorityPct) return { isResolved: true, outcome: APPROVAL_STATUS.REJECTED, approvalCount, rejectionCount };
      return { isResolved: false, outcome: APPROVAL_STATUS.PENDING, approvalCount, rejectionCount };
    }

    // Default Rule: ALL_APPROVE
    if (rejectionCount > 0) {
      return { isResolved: true, outcome: APPROVAL_STATUS.REJECTED, approvalCount, rejectionCount };
    }
    const targetCount = totalAssignments > 0 ? totalAssignments : requiredMin;
    if (approvalCount >= targetCount) {
      return { isResolved: true, outcome: APPROVAL_STATUS.APPROVED, approvalCount, rejectionCount };
    }

    return { isResolved: false, outcome: APPROVAL_STATUS.PENDING, approvalCount, rejectionCount };
  }

  /**
   * Cancel an approval request
   */
  async cancelApprovalRequest(orgId: string, requestId: string, actorUserId: string, reason?: string) {
    const request = await this.getApprovalById(orgId, requestId);
    if (request.status === APPROVAL_STATUS.APPROVED || request.status === APPROVAL_STATUS.REJECTED) {
      throw new BadRequestException(`Cannot cancel already resolved request "${requestId}"`);
    }

    const updated = await this.prisma.enterpriseWorkflowApprovalRequest.update({
      where: { id: requestId },
      data: {
        status: APPROVAL_STATUS.CANCELLED,
        resolvedAt: new Date(),
        resolutionDetails: { cancelledBy: actorUserId, reason: reason || 'Cancelled by administrator' },
      },
    });

    await this.recordAudit({
      organisationId: orgId,
      requestId,
      executionId: request.executionId,
      actorUserId,
      actorType: 'USER',
      action: APPROVAL_AUDIT_ACTION.CANCELLED,
      details: { reason },
    });

    return updated;
  }

  /**
   * Withdraw an approval request by requesting user
   */
  async withdrawApprovalRequest(orgId: string, requestId: string, requestingUserId: string, reason?: string) {
    const request = await this.getApprovalById(orgId, requestId);
    if (request.requestingUserId && request.requestingUserId !== requestingUserId) {
      throw new ForbiddenException('Only the original requester may withdraw this request');
    }

    const updated = await this.prisma.enterpriseWorkflowApprovalRequest.update({
      where: { id: requestId },
      data: {
        status: APPROVAL_STATUS.WITHDRAWN,
        resolvedAt: new Date(),
        resolutionDetails: { withdrawnBy: requestingUserId, reason: reason || 'Withdrawn by requester' },
      },
    });

    await this.recordAudit({
      organisationId: orgId,
      requestId,
      executionId: request.executionId,
      actorUserId: requestingUserId,
      actorType: 'USER',
      action: APPROVAL_AUDIT_ACTION.WITHDRAWN,
      details: { reason },
    });

    return updated;
  }

  /**
   * Expire an approval request
   */
  async expireApprovalRequest(orgId: string, requestId: string) {
    const request = await this.getApprovalById(orgId, requestId);
    const updated = await this.prisma.enterpriseWorkflowApprovalRequest.update({
      where: { id: requestId },
      data: {
        status: APPROVAL_STATUS.EXPIRED,
        resolvedAt: new Date(),
        resolutionDetails: { expiredAt: new Date(), reason: 'SLA / Expiry deadline reached' },
      },
    });

    await this.recordAudit({
      organisationId: orgId,
      requestId,
      executionId: request.executionId,
      actorType: 'SYSTEM',
      action: APPROVAL_AUDIT_ACTION.EXPIRED,
      details: { expiredAt: new Date() },
    });

    return updated;
  }

  /**
   * Create an approval delegation with circular delegation prevention
   */
  async createDelegation(orgId: string, delegatorUserId: string, dto: CreateApprovalDelegationDto) {
    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);
    if (end <= start) {
      throw new BadRequestException('Delegation end date must be after start date');
    }

    // Circular Delegation Prevention Guard
    if (dto.delegateeUserId) {
      if (dto.delegateeUserId === delegatorUserId) {
        throw new BadRequestException('Cannot delegate approvals to yourself');
      }

      const reverseDelegation = await this.prisma.enterpriseWorkflowApprovalDelegation.findFirst({
        where: {
          organisationId: orgId,
          delegatorUserId: dto.delegateeUserId,
          delegateeUserId: delegatorUserId,
          isActive: true,
          endDate: { gte: new Date() },
        },
      });

      if (reverseDelegation) {
        throw new BadRequestException(
          `Circular delegation detected: User "${dto.delegateeUserId}" already has an active delegation to "${delegatorUserId}"`,
        );
      }
    }

    return this.prisma.enterpriseWorkflowApprovalDelegation.create({
      data: {
        organisationId: orgId,
        delegatorUserId,
        delegateeUserId: dto.delegateeUserId || null,
        delegateeRole: dto.delegateeRole || null,
        scope: dto.scope || 'ALL',
        workflowId: dto.workflowId || null,
        maxAmount: dto.maxAmount !== undefined ? dto.maxAmount : null,
        startDate: start,
        endDate: end,
        reason: dto.reason || null,
        isActive: true,
      },
    });
  }

  /**
   * List active delegations for an organisation
   */
  async listDelegations(orgId: string, userId?: string) {
    const where: any = { organisationId: orgId, isActive: true };
    if (userId) {
      where.OR = [{ delegatorUserId: userId }, { delegateeUserId: userId }];
    }
    return this.prisma.enterpriseWorkflowApprovalDelegation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Create or update approval policy
   */
  async createPolicy(orgId: string, dto: CreateApprovalPolicyDto) {
    return this.prisma.enterpriseWorkflowApprovalPolicy.create({
      data: {
        organisationId: orgId,
        name: dto.name,
        description: dto.description || null,
        outcomeRule: dto.outcomeRule || 'ALL_APPROVE',
        minimumApprovalCount: dto.minimumApprovalCount || 1,
        majorityThresholdPct: dto.majorityThresholdPct || 50,
        allowSelfApproval: dto.allowSelfApproval !== undefined ? dto.allowSelfApproval : false,
        allowDelegation: dto.allowDelegation !== undefined ? dto.allowDelegation : true,
        fallbackApproverRole: dto.fallbackApproverRole || null,
        fallbackApproverUserId: dto.fallbackApproverUserId || null,
        config: dto.config || {},
        isActive: true,
      },
    });
  }

  /**
   * Record immutable audit entry
   */
  private async recordAudit(data: {
    organisationId: string;
    requestId: string;
    executionId?: string | null;
    actorUserId?: string | null;
    actorType?: string;
    action: string;
    details?: Record<string, any>;
    ipAddress?: string | null;
    userAgent?: string | null;
  }) {
    try {
      await this.prisma.enterpriseWorkflowApprovalAudit.create({
        data: {
          organisationId: data.organisationId,
          requestId: data.requestId,
          executionId: data.executionId || null,
          actorUserId: data.actorUserId || null,
          actorType: data.actorType || 'USER',
          action: data.action,
          details: data.details || {},
          ipAddress: data.ipAddress || null,
          userAgent: data.userAgent || null,
        },
      });
    } catch (err: any) {
      this.logger.error(`Failed to record approval audit: ${err.message}`);
    }
  }
}
