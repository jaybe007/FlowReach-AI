import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  WORKFLOW_EXECUTION_STATUS,
  WorkflowExecutionStatus,
} from '@flowreach/shared';

export interface StateTransitionMetadata {
  actorUserId?: string | null;
  actorType?: 'user' | 'system' | 'ai_assistant' | 'worker';
  reason?: string;
  errorMessage?: string | null;
  errorStack?: string | null;
  failedNodeKey?: string | null;
  durationMs?: number;
}

@Injectable()
export class EnterpriseWorkflowStateMachineService {
  private readonly logger = new Logger(EnterpriseWorkflowStateMachineService.name);

  /**
   * Deterministic matrix of permitted state transitions.
   * Terminal states cannot transition except through deliberate re-queueing (retries).
   */
  private readonly VALID_TRANSITIONS: Record<string, string[]> = {
    [WORKFLOW_EXECUTION_STATUS.PENDING]: [
      WORKFLOW_EXECUTION_STATUS.QUEUED,
      WORKFLOW_EXECUTION_STATUS.RUNNING,
      WORKFLOW_EXECUTION_STATUS.CANCELLED,
    ],
    [WORKFLOW_EXECUTION_STATUS.QUEUED]: [
      WORKFLOW_EXECUTION_STATUS.RUNNING,
      WORKFLOW_EXECUTION_STATUS.CANCELLED,
    ],
    [WORKFLOW_EXECUTION_STATUS.RUNNING]: [
      WORKFLOW_EXECUTION_STATUS.QUEUED,
      WORKFLOW_EXECUTION_STATUS.WAITING,
      WORKFLOW_EXECUTION_STATUS.PAUSED,
      WORKFLOW_EXECUTION_STATUS.COMPLETED,
      WORKFLOW_EXECUTION_STATUS.FAILED,
      WORKFLOW_EXECUTION_STATUS.CANCELLED,
      WORKFLOW_EXECUTION_STATUS.TIMED_OUT,
      'compensating',
      'compensated',
    ],
    [WORKFLOW_EXECUTION_STATUS.WAITING]: [
      WORKFLOW_EXECUTION_STATUS.RUNNING,
      WORKFLOW_EXECUTION_STATUS.CANCELLED,
      WORKFLOW_EXECUTION_STATUS.TIMED_OUT,
      WORKFLOW_EXECUTION_STATUS.FAILED,
    ],
    [WORKFLOW_EXECUTION_STATUS.PAUSED]: [
      WORKFLOW_EXECUTION_STATUS.RUNNING,
      WORKFLOW_EXECUTION_STATUS.CANCELLED,
    ],
    [WORKFLOW_EXECUTION_STATUS.FAILED]: [
      WORKFLOW_EXECUTION_STATUS.QUEUED, // Permitted for execution retry
      'compensating',
      'compensated',
      'partially_compensated',
      'requires_intervention',
    ],
    [WORKFLOW_EXECUTION_STATUS.TIMED_OUT]: [
      WORKFLOW_EXECUTION_STATUS.QUEUED, // Permitted for execution retry
    ],
    ['compensating']: [
      'compensated',
      'partially_compensated',
      'requires_intervention',
      WORKFLOW_EXECUTION_STATUS.FAILED,
    ],
    ['requires_intervention']: [
      'compensated',
      WORKFLOW_EXECUTION_STATUS.FAILED,
    ],
    ['partially_compensated']: [
      'compensated',
      WORKFLOW_EXECUTION_STATUS.FAILED,
    ],
    [WORKFLOW_EXECUTION_STATUS.COMPLETED]: [],
    [WORKFLOW_EXECUTION_STATUS.CANCELLED]: [],
    ['compensated']: [],
  };

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Verifies whether a given transition is legal under the formal state machine grammar.
   */
  public canTransition(fromState: string, toState: string): boolean {
    const allowed = this.VALID_TRANSITIONS[fromState];
    return Array.isArray(allowed) && allowed.includes(toState);
  }

  /**
   * Performs an atomic, audited state transition for a workflow execution.
   * Records audit telemetry and updates timestamps.
   */
  public async transition(
    executionId: string,
    toState: string,
    metadata?: StateTransitionMetadata,
  ) {
    const execution = await this.prisma.enterpriseWorkflowExecution.findUnique({
      where: { id: executionId },
    });

    if (!execution) {
      throw new NotFoundException(`Workflow execution "${executionId}" not found`);
    }

    const fromState = execution.status;

    // Idempotent no-op if already in target state
    if (fromState === toState) {
      return execution;
    }

    if (!this.canTransition(fromState, toState)) {
      const msg = `Invalid workflow execution state transition from "${fromState}" to "${toState}" for execution "${executionId}"`;
      this.logger.warn(msg);
      throw new BadRequestException(msg);
    }

    const now = new Date();
    const updateData: Record<string, any> = {
      status: toState,
    };

    // Timestamp handling
    if (toState === WORKFLOW_EXECUTION_STATUS.RUNNING && !execution.startedAt) {
      updateData.startedAt = now;
    }

    const isTerminal = [
      WORKFLOW_EXECUTION_STATUS.COMPLETED,
      WORKFLOW_EXECUTION_STATUS.FAILED,
      WORKFLOW_EXECUTION_STATUS.CANCELLED,
      WORKFLOW_EXECUTION_STATUS.TIMED_OUT,
    ].includes(toState as any);

    if (isTerminal) {
      updateData.completedAt = now;
      const started = execution.startedAt || now;
      updateData.durationMs = Math.max(0, now.getTime() - started.getTime());
    }

    if (metadata?.errorMessage !== undefined) {
      updateData.errorMessage = metadata.errorMessage;
    }
    if (metadata?.errorStack !== undefined) {
      updateData.errorStack = metadata.errorStack;
    }
    if (metadata?.failedNodeKey !== undefined) {
      updateData.failedNodeKey = metadata.failedNodeKey;
    }

    const updated = await this.prisma.enterpriseWorkflowExecution.update({
      where: { id: executionId },
      data: updateData,
    });

    // Write audit record to EnterpriseWorkflowAuditLog (Model 287)
    try {
      await this.prisma.enterpriseWorkflowAuditLog.create({
        data: {
          organisationId: execution.organisationId,
          workflowId: execution.workflowId,
          executionId: execution.id,
          actorUserId: metadata?.actorUserId || null,
          actorType: metadata?.actorType || 'system',
          action: 'workflow.execution.state_transition',
          details: {
            fromState,
            toState,
            reason: metadata?.reason || null,
            durationMs: updateData.durationMs || null,
            errorMessage: metadata?.errorMessage || null,
            failedNodeKey: metadata?.failedNodeKey || null,
          },
          timestamp: now,
        },
      });
    } catch (auditErr: any) {
      this.logger.warn(`Failed to write state transition audit log: ${auditErr.message}`);
    }

    this.logger.log(
      `Execution "${executionId}" transitioned: "${fromState}" -> "${toState}" (Tenant: ${execution.organisationId})`,
    );

    return updated;
  }
}
