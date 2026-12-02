import { Injectable, Logger, Optional } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { WORKFLOW_EXECUTION_STATUS } from '@flowreach/shared';
import { EnterpriseWorkflowStateMachineService } from './enterprise-workflow-state-machine.service';
import { EnterpriseWorkflowLockManagerService } from './enterprise-workflow-lock-manager.service';
import { EnterpriseWorkflowQueueService } from './enterprise-workflow-queue.service';
import { EnterpriseWorkflowWorkerService } from './enterprise-workflow-worker.service';
import { EnterpriseWorkflowOutboxService } from './enterprise-workflow-outbox.service';

export interface RecoveryScanResult {
  abandonedRunsDetected: number;
  recoveredCount: number;
  timedOutCount: number;
  details: Array<{
    executionId: string;
    previousStatus: string;
    actionTaken: 're_queued' | 'timed_out';
  }>;
}

export interface FullReconciliationReport {
  executionRecovery: RecoveryScanResult;
  reapedWorkers: string[];
  outboxPublished: number;
  outboxFailed: number;
  reconciledAt: string;
}

@Injectable()
export class EnterpriseWorkflowRecoveryService {
  private readonly logger = new Logger(EnterpriseWorkflowRecoveryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stateMachine: EnterpriseWorkflowStateMachineService,
    private readonly lockManager: EnterpriseWorkflowLockManagerService,
    private readonly queueService: EnterpriseWorkflowQueueService,
    private readonly workerService?: EnterpriseWorkflowWorkerService,
    private readonly outboxService?: EnterpriseWorkflowOutboxService,
  ) {}

  /**
   * Scans for executions abandoned mid-flight due to worker crashes or network interruptions.
   * Runs as a scheduled watchdog or on-demand health check.
   *
   * @param maxStaleSeconds Threshold in seconds before a running execution without a lock is considered dead (default: 300s)
   */
  public async scanAndRecoverAbandonedExecutions(maxStaleSeconds = 300): Promise<RecoveryScanResult> {
    const staleThreshold = new Date(Date.now() - maxStaleSeconds * 1000);

    // Find executions in running or queued state started before the stale threshold
    const candidates = await this.prisma.enterpriseWorkflowExecution.findMany({
      where: {
        status: {
          in: [WORKFLOW_EXECUTION_STATUS.RUNNING, WORKFLOW_EXECUTION_STATUS.QUEUED],
        },
        startedAt: {
          lte: staleThreshold,
        },
      },
      include: {
        workflow: true,
      },
    });

    this.logger.log(`Recovery scan found ${candidates.length} candidate executions for abandonment check`);

    let recoveredCount = 0;
    let timedOutCount = 0;
    const details: RecoveryScanResult['details'] = [];

    for (const exec of candidates) {
      // Check if an active lock is held by a live worker
      const isCurrentlyLocked = await this.lockManager.isLocked(exec.id);
      if (isCurrentlyLocked) {
        continue; // Active worker is processing this execution; do not interrupt
      }

      this.logger.warn(`Detected abandoned execution "${exec.id}" (Tenant: ${exec.organisationId}, Status: ${exec.status})`);

      // If execution has already exceeded max duration or retries, mark timed_out
      const elapsedMs = Date.now() - (exec.startedAt?.getTime() || 0);
      if (elapsedMs > 3600 * 1000) {
        // Exceeded 1 hour ceiling: mark timed_out
        await this.stateMachine.transition(exec.id, WORKFLOW_EXECUTION_STATUS.TIMED_OUT, {
          actorType: 'system',
          reason: `Execution abandoned and exceeded 1-hour threshold (${Math.round(elapsedMs / 1000)}s elapsed)`,
        });

        // Route to DLQ
        await this.queueService.enqueueDeadLetter(
          EnterpriseWorkflowQueueService.EXECUTION_QUEUE,
          { executionId: exec.id, organisationId: exec.organisationId },
          'Execution abandoned and timed out past maximum threshold',
        );

        timedOutCount++;
        details.push({ executionId: exec.id, previousStatus: exec.status, actionTaken: 'timed_out' });
      } else {
        // Re-queue execution for fresh worker pickup
        await this.stateMachine.transition(exec.id, WORKFLOW_EXECUTION_STATUS.QUEUED, {
          actorType: 'system',
          reason: 'Worker crashed or abandoned; re-queued by recovery watchdog',
        });

        await this.queueService.enqueueExecution({
          executionId: exec.id,
          workflowId: exec.workflowId,
          versionId: exec.versionId,
          organisationId: exec.organisationId,
          priority: 5,
        });

        recoveredCount++;
        details.push({ executionId: exec.id, previousStatus: exec.status, actionTaken: 're_queued' });
      }
    }

    return {
      abandonedRunsDetected: candidates.length,
      recoveredCount,
      timedOutCount,
      details,
    };
  }

  /**
   * Executes a comprehensive multi-layered cluster recovery cycle:
   * 1. Reaps dead workers.
   * 2. Recovers abandoned executions and routes to DLQ if unrecoverable.
   * 3. Flushes and reconciles pending transactional outbox events.
   */
  public async runFullReconciliation(maxStaleSeconds = 300): Promise<FullReconciliationReport> {
    this.logger.log('Starting full cluster recovery and reconciliation scan...');

    let reapedWorkers: string[] = [];
    if (this.workerService) {
      try {
        const reapResult = await this.workerService.reapDeadWorkers(maxStaleSeconds * 1000);
        reapedWorkers = reapResult.reapedWorkers;
      } catch (err: any) {
        this.logger.warn(`Failed dead worker reaping during reconciliation: ${err.message}`);
      }
    }

    const executionRecovery = await this.scanAndRecoverAbandonedExecutions(maxStaleSeconds);

    let outboxPublished = 0;
    let outboxFailed = 0;
    if (this.outboxService) {
      try {
        const outboxResult = await this.outboxService.publishPendingEvents(100);
        outboxPublished = outboxResult.publishedCount;
        outboxFailed = outboxResult.failedCount;
      } catch (err: any) {
        this.logger.warn(`Failed outbox reconciliation: ${err.message}`);
      }
    }

    return {
      executionRecovery,
      reapedWorkers,
      outboxPublished,
      outboxFailed,
      reconciledAt: new Date().toISOString(),
    };
  }
}
