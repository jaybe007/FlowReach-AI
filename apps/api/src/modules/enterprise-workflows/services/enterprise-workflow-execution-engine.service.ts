import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  WORKFLOW_EXECUTION_STATUS,
  WORKFLOW_STEP_STATUS,
} from '@flowreach/shared';
import { EnterpriseWorkflowStateMachineService } from './enterprise-workflow-state-machine.service';
import { EnterpriseWorkflowLockManagerService } from './enterprise-workflow-lock-manager.service';
import { EnterpriseWorkflowQueueService } from './enterprise-workflow-queue.service';
import { EnterpriseWorkflowStepRuntimeService } from './enterprise-workflow-step-runtime.service';

@Injectable()
export class EnterpriseWorkflowExecutionEngineService {
  private readonly logger = new Logger(EnterpriseWorkflowExecutionEngineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stateMachine: EnterpriseWorkflowStateMachineService,
    private readonly lockManager: EnterpriseWorkflowLockManagerService,
    private readonly queueService: EnterpriseWorkflowQueueService,
    private readonly stepRuntime: EnterpriseWorkflowStepRuntimeService,
  ) {}

  /**
   * Consumes a staged pending execution, claims an exclusive distributed lock,
   * transitions it to queued/running, and drives DAG step traversal through to completion.
   */
  public async processExecution(executionId: string): Promise<{ executionId: string; status: string }> {
    const lockToken = await this.lockManager.acquireLock(executionId, 60);
    if (!lockToken) {
      this.logger.warn(`Execution "${executionId}" is locked by another worker. Skipping.`);
      return { executionId, status: 'locked' };
    }

    try {
      const execution = await this.prisma.enterpriseWorkflowExecution.findUnique({
        where: { id: executionId },
      });

      if (!execution) {
        throw new NotFoundException(`Execution "${executionId}" not found`);
      }

      // Check tenant concurrency
      const concurrency = await this.lockManager.checkTenantConcurrency(execution.organisationId);
      if (!concurrency.allowed) {
        this.logger.warn(
          `Tenant concurrency limit reached for ${execution.organisationId}. Leaving ${executionId} queued.`,
        );
        if (execution.status === WORKFLOW_EXECUTION_STATUS.PENDING) {
          await this.stateMachine.transition(executionId, WORKFLOW_EXECUTION_STATUS.QUEUED, {
            actorType: 'system',
            reason: 'Tenant concurrency quota full; execution queued',
          });
        }
        return { executionId, status: WORKFLOW_EXECUTION_STATUS.QUEUED };
      }

      // 1. Start execution flow
      const { initialNodeKeys } = await this.stepRuntime.startExecutionFlow(executionId);

      // 2. Process ready nodes (DAG breadth-first progression)
      let activeNodeKeys = [...initialNodeKeys];

      while (activeNodeKeys.length > 0) {
        // Check if execution was cancelled or paused mid-run
        const currentExec = await this.prisma.enterpriseWorkflowExecution.findUnique({
          where: { id: executionId },
          select: { status: true },
        });

        if (
          currentExec?.status === WORKFLOW_EXECUTION_STATUS.CANCELLED ||
          currentExec?.status === WORKFLOW_EXECUTION_STATUS.PAUSED
        ) {
          this.logger.log(`Execution "${executionId}" halted due to state: ${currentExec.status}`);
          break;
        }

        const nextBatch: string[] = [];

        // Execute batch of ready nodes in parallel
        const stepResults = await Promise.all(
          activeNodeKeys.map((nodeKey) => this.stepRuntime.executeStep(executionId, nodeKey)),
        );

        // Check for any step failures
        const failedStep = stepResults.find((r) => r.status === WORKFLOW_STEP_STATUS.FAILED);
        if (failedStep) {
          this.logger.warn(`Execution "${executionId}" terminated due to failure in node "${failedStep.nodeKey}"`);
          break;
        }

        // Collect newly ready downstream nodes
        for (const res of stepResults) {
          if (res.nextReadyNodeKeys) {
            nextBatch.push(...res.nextReadyNodeKeys);
          }
        }

        // Deduplicate and advance to next layer of ready nodes
        activeNodeKeys = Array.from(new Set(nextBatch));
      }

      const finalState = await this.prisma.enterpriseWorkflowExecution.findUnique({
        where: { id: executionId },
        select: { status: true },
      });

      return { executionId, status: finalState?.status || WORKFLOW_EXECUTION_STATUS.RUNNING };
    } finally {
      await this.lockManager.releaseLock(executionId, lockToken);
    }
  }

  /**
   * Cancels a pending, queued, or running workflow execution.
   */
  public async cancelExecution(
    executionId: string,
    organisationId: string,
    reason?: string,
    actorUserId?: string,
  ) {
    const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
      where: { id: executionId, organisationId },
    });

    if (!execution) {
      throw new NotFoundException(`Execution "${executionId}" not found for this organisation`);
    }

    return this.stateMachine.transition(executionId, WORKFLOW_EXECUTION_STATUS.CANCELLED, {
      actorType: actorUserId ? 'user' : 'system',
      actorUserId,
      reason: reason || 'Execution cancelled by user request',
    });
  }

  /**
   * Pauses an actively running workflow execution.
   */
  public async pauseExecution(
    executionId: string,
    organisationId: string,
    reason?: string,
    actorUserId?: string,
  ) {
    const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
      where: { id: executionId, organisationId },
    });

    if (!execution) {
      throw new NotFoundException(`Execution "${executionId}" not found for this organisation`);
    }

    return this.stateMachine.transition(executionId, WORKFLOW_EXECUTION_STATUS.PAUSED, {
      actorType: actorUserId ? 'user' : 'system',
      actorUserId,
      reason: reason || 'Execution paused by user request',
    });
  }

  /**
   * Resumes a paused execution and processes remaining DAG nodes.
   */
  public async resumeExecution(
    executionId: string,
    organisationId: string,
    actorUserId?: string,
  ) {
    const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
      where: { id: executionId, organisationId },
    });

    if (!execution) {
      throw new NotFoundException(`Execution "${executionId}" not found for this organisation`);
    }

    if (execution.status !== WORKFLOW_EXECUTION_STATUS.PAUSED) {
      throw new BadRequestException(`Cannot resume execution in state "${execution.status}". Must be "paused".`);
    }

    await this.stateMachine.transition(executionId, WORKFLOW_EXECUTION_STATUS.RUNNING, {
      actorType: actorUserId ? 'user' : 'system',
      actorUserId,
      reason: 'Execution resumed by user request',
    });

    // Continue background processing
    return this.processExecution(executionId);
  }

  /**
   * Retries an eligible failed or timed-out workflow execution.
   */
  public async retryFailedExecution(
    executionId: string,
    organisationId: string,
    actorUserId?: string,
  ) {
    const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
      where: { id: executionId, organisationId },
    });

    if (!execution) {
      throw new NotFoundException(`Execution "${executionId}" not found for this organisation`);
    }

    if (
      execution.status !== WORKFLOW_EXECUTION_STATUS.FAILED &&
      execution.status !== WORKFLOW_EXECUTION_STATUS.TIMED_OUT
    ) {
      throw new BadRequestException(
        `Cannot retry execution in state "${execution.status}". Must be "failed" or "timed_out".`,
      );
    }

    // Reset failed step runs to allow fresh attempt
    await this.prisma.enterpriseWorkflowStepExecution.updateMany({
      where: {
        executionId,
        status: WORKFLOW_STEP_STATUS.FAILED,
      },
      data: {
        status: WORKFLOW_STEP_STATUS.PENDING,
        errorMessage: null,
      },
    });

    await this.stateMachine.transition(executionId, WORKFLOW_EXECUTION_STATUS.QUEUED, {
      actorType: actorUserId ? 'user' : 'system',
      actorUserId,
      reason: 'Execution retry requested',
    });

    return this.processExecution(executionId);
  }
}
