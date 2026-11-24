import { Injectable, Logger, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  AutonomyLevel,
  AiAutonomyPolicyDto,
  CRITICAL_ACTIONS_REQUIRING_HUMAN_APPROVAL,
  SAFE_AUTONOMOUS_ACTIONS,
} from '@flowreach/shared';

@Injectable()
export class AutonomousExecutionService {
  private readonly logger = new Logger(AutonomousExecutionService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get or seed autonomy policy for an agent within an organization
   */
  async getPolicy(organisationId: string, agentCode: string): Promise<AiAutonomyPolicyDto> {
    let policy = await this.prisma.aiAutonomyPolicy.findUnique({
      where: {
        organisationId_agentCode: {
          organisationId,
          agentCode,
        },
      },
    });

    if (!policy) {
      // Seed default policy (Level 2: Approval-Based Execution)
      policy = await this.prisma.aiAutonomyPolicy.create({
        data: {
          organisationId,
          agentCode,
          autonomyLevel: 2,
          allowedAutonomousActions: [...SAFE_AUTONOMOUS_ACTIONS],
          spendingLimitPerDayUsd: 50.0,
          currentDaySpentUsd: 0.0,
          requiresHumanOverrideFor: [...CRITICAL_ACTIONS_REQUIRING_HUMAN_APPROVAL],
          isEnabled: true,
        },
      });
    }

    return {
      id: policy.id,
      organisationId: policy.organisationId,
      agentCode: policy.agentCode,
      autonomyLevel: policy.autonomyLevel as AutonomyLevel,
      allowedAutonomousActions: policy.allowedAutonomousActions as string[],
      spendingLimitPerDayUsd: Number(policy.spendingLimitPerDayUsd),
      currentDaySpentUsd: Number(policy.currentDaySpentUsd),
      requiresHumanOverrideFor: policy.requiresHumanOverrideFor as string[],
      isEnabled: policy.isEnabled,
      updatedAt: policy.updatedAt.toISOString(),
    };
  }

  /**
   * Update autonomy policy (Must be executed by authorized human admin)
   */
  async updatePolicy(
    organisationId: string,
    agentCode: string,
    autonomyLevel: AutonomyLevel,
    allowedActions?: string[],
    spendingLimitUsd?: number,
    adminUserId?: string,
  ): Promise<AiAutonomyPolicyDto> {
    this.logger.log(
      `Updating autonomy policy for agent ${agentCode} in org ${organisationId} to Level ${autonomyLevel} by admin ${adminUserId}`,
    );

    const updated = await this.prisma.aiAutonomyPolicy.upsert({
      where: {
        organisationId_agentCode: {
          organisationId,
          agentCode,
        },
      },
      create: {
        organisationId,
        agentCode,
        autonomyLevel,
        allowedAutonomousActions: allowedActions ?? [...SAFE_AUTONOMOUS_ACTIONS],
        spendingLimitPerDayUsd: spendingLimitUsd ?? 50.0,
        requiresHumanOverrideFor: [...CRITICAL_ACTIONS_REQUIRING_HUMAN_APPROVAL],
        isEnabled: true,
        updatedById: adminUserId,
      },
      update: {
        autonomyLevel,
        allowedAutonomousActions: allowedActions ? allowedActions : undefined,
        spendingLimitPerDayUsd: spendingLimitUsd ? spendingLimitUsd : undefined,
        updatedById: adminUserId,
        updatedAt: new Date(),
      },
    });

    return {
      id: updated.id,
      organisationId: updated.organisationId,
      agentCode: updated.agentCode,
      autonomyLevel: updated.autonomyLevel as AutonomyLevel,
      allowedAutonomousActions: updated.allowedAutonomousActions as string[],
      spendingLimitPerDayUsd: Number(updated.spendingLimitPerDayUsd),
      currentDaySpentUsd: Number(updated.currentDaySpentUsd),
      requiresHumanOverrideFor: updated.requiresHumanOverrideFor as string[],
      isEnabled: updated.isEnabled,
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  /**
   * Evaluate whether an action can execute autonomously or must be held for approval
   */
  async requestActionExecution(params: {
    organisationId: string;
    agentCode: string;
    actionType: string;
    actionPayload: Record<string, any>;
    targetEntityType?: string;
    targetEntityId?: string;
    estimatedCostUsd?: number;
  }) {
    const policy = await this.getPolicy(params.organisationId, params.agentCode);

    if (!policy.isEnabled) {
      throw new ForbiddenException(`Autonomy is disabled for agent ${params.agentCode}`);
    }

    // Rule 1: Level 0 (Observation) can never execute actions
    if (policy.autonomyLevel === 0) {
      return this.recordHeldAction(
        policy.id,
        params,
        'Agent autonomy policy is set to Level 0 (Observation Only).',
      );
    }

    // Rule 2: Level 1 (Recommendation) requires human execution
    if (policy.autonomyLevel === 1) {
      return this.recordHeldAction(
        policy.id,
        params,
        'Agent autonomy policy is set to Level 1 (Recommendation Only). Action requires manual human execution.',
      );
    }

    // Rule 3: Check critical actions that unconditionally require human approval
    const isCritical = (CRITICAL_ACTIONS_REQUIRING_HUMAN_APPROVAL as readonly string[]).includes(
      params.actionType,
    );
    if (isCritical) {
      return this.recordHeldAction(
        policy.id,
        params,
        `Action "${params.actionType}" is classified as critical enterprise risk and requires explicit human authorization.`,
      );
    }

    // Rule 4: Level 2 (Approval-Based Execution) holds all non-read actions for approval
    if (policy.autonomyLevel === 2) {
      return this.recordHeldAction(
        policy.id,
        params,
        'Policy is Level 2 (Approval-Based). Paused until human confirmation.',
      );
    }

    // Rule 5: Daily spending limit enforcement for Levels 3 & 4
    const cost = params.estimatedCostUsd || 0.0;
    if (policy.currentDaySpentUsd + cost > policy.spendingLimitPerDayUsd) {
      return this.recordHeldAction(
        policy.id,
        params,
        `Daily autonomous spending limit ($${policy.spendingLimitPerDayUsd}) exceeded. Current: $${policy.currentDaySpentUsd}.`,
      );
    }

    // Rule 6: Level 3 permits only predefined safe actions
    if (policy.autonomyLevel === 3) {
      const isAllowed = policy.allowedAutonomousActions.includes(params.actionType);
      if (!isAllowed) {
        return this.recordHeldAction(
          policy.id,
          params,
          `Action "${params.actionType}" is not included in Level 3 permitted autonomous actions.`,
        );
      }
    }

    // If passed all gates, execute autonomously!
    const actionRecord = await this.prisma.aiAutonomousAction.create({
      data: {
        policyId: policy.id,
        organisationId: params.organisationId,
        agentCode: params.agentCode,
        actionType: params.actionType,
        targetEntityType: params.targetEntityType,
        targetEntityId: params.targetEntityId,
        autonomyLevelUsed: policy.autonomyLevel,
        actionPayload: params.actionPayload,
        executionStatus: 'executed',
        executedAt: new Date(),
      },
    });

    // Update daily spending
    if (cost > 0) {
      await this.prisma.aiAutonomyPolicy.update({
        where: { id: policy.id },
        data: { currentDaySpentUsd: { increment: cost } },
      });
    }

    return {
      status: 'executed',
      actionId: actionRecord.id,
      message: `Action ${params.actionType} successfully executed under Autonomy Level ${policy.autonomyLevel}.`,
    };
  }

  private async recordHeldAction(
    policyId: string,
    params: any,
    reason: string,
  ) {
    const actionRecord = await this.prisma.aiAutonomousAction.create({
      data: {
        policyId,
        organisationId: params.organisationId,
        agentCode: params.agentCode,
        actionType: params.actionType,
        targetEntityType: params.targetEntityType,
        targetEntityId: params.targetEntityId,
        autonomyLevelUsed: 2,
        actionPayload: params.actionPayload,
        executionStatus: 'held_for_approval',
        heldReason: reason,
      },
    });

    return {
      status: 'held_for_approval',
      actionId: actionRecord.id,
      heldReason: reason,
      message: 'Action paused and queued in Human Approval Center.',
    };
  }

  /**
   * List autonomous action execution ledger
   */
  async listActions(organisationId: string, agentCode?: string) {
    return this.prisma.aiAutonomousAction.findMany({
      where: {
        organisationId,
        agentCode: agentCode ?? undefined,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
