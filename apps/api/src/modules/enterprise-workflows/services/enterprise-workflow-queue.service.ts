import { Injectable, Logger, OnApplicationShutdown, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { DEAD_LETTER_STATUS, DEAD_LETTER_CLASSIFICATION } from '@flowreach/shared';

export interface WorkflowExecutionJobData {
  executionId: string;
  workflowId: string;
  versionId: string;
  organisationId: string;
  priority?: number;
  correlationId?: string;
  deduplicationKey?: string;
}

export interface WorkflowStepJobData {
  executionId: string;
  stepExecutionId?: string;
  nodeKey: string;
  attemptNumber?: number;
  organisationId: string;
  priority?: number;
  deduplicationKey?: string;
}

export interface WorkflowSagaJobData {
  sagaId: string;
  executionId: string;
  organisationId: string;
  action: 'compensate' | 'execute' | 'step';
  stepNodeKey?: string;
  priority?: number;
}

export interface WorkflowRecoveryJobData {
  executionId: string;
  organisationId: string;
  reason: string;
  priority?: number;
}

export interface DeadLetterJobData {
  originalQueue: string;
  jobData: any;
  error: string;
  failedAt: string;
  errorStack?: string;
  errorClassification?: string;
}

export interface QueueMetrics {
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
}

interface QueuedItem<T> {
  id: string;
  data: T;
  priority: number;
  scheduledAt: number;
  enqueuedAt: number;
  deduplicationKey?: string;
}

@Injectable()
export class EnterpriseWorkflowQueueService implements OnApplicationShutdown {
  private readonly logger = new Logger(EnterpriseWorkflowQueueService.name);

  // Queue names
  public static readonly EXECUTION_QUEUE = 'workflow.execution.queue';
  public static readonly STEP_QUEUE = 'workflow.step.queue';
  public static readonly SAGA_QUEUE = 'workflow.saga.queue';
  public static readonly RECOVERY_QUEUE = 'workflow.recovery.queue';
  public static readonly DLQ_QUEUE = 'workflow.dlq.queue';

  // In-memory queues used when Redis is unavailable or in testing
  private readonly memoryExecutionQueue: Array<QueuedItem<WorkflowExecutionJobData>> = [];
  private readonly memoryStepQueue: Array<QueuedItem<WorkflowStepJobData>> = [];
  private readonly memorySagaQueue: Array<QueuedItem<WorkflowSagaJobData>> = [];
  private readonly memoryRecoveryQueue: Array<QueuedItem<WorkflowRecoveryJobData>> = [];
  private readonly memoryDlq: Array<{ id: string; data: DeadLetterJobData }> = [];

  private isShuttingDown = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma?: PrismaService,
  ) {}

  /**
   * Enqueues a workflow execution job for asynchronous background processing with priority & delay support.
   */
  public async enqueueExecution(
    data: WorkflowExecutionJobData,
    options?: { priority?: number; delay?: number; deduplicationKey?: string },
  ): Promise<{ jobId: string; status: string; queue: string }> {
    if (this.isShuttingDown) {
      throw new Error('Cannot enqueue execution: Queue subsystem is shutting down');
    }

    const dedupKey = options?.deduplicationKey || data.deduplicationKey;
    if (dedupKey) {
      const existing = this.memoryExecutionQueue.find((item) => item.deduplicationKey === dedupKey);
      if (existing) {
        this.logger.debug(`Execution deduplication hit for key "${dedupKey}". Returning existing job ${existing.id}`);
        return {
          jobId: existing.id,
          status: 'deduplicated',
          queue: EnterpriseWorkflowQueueService.EXECUTION_QUEUE,
        };
      }
    }

    const priority = options?.priority ?? data.priority ?? 5;
    const scheduledAt = Date.now() + (options?.delay ?? 0);
    const jobId = `job_exec_${data.executionId}_${Date.now()}`;

    this.memoryExecutionQueue.push({
      id: jobId,
      data,
      priority,
      scheduledAt,
      enqueuedAt: Date.now(),
      deduplicationKey: dedupKey,
    });

    this.logger.log(
      `[${EnterpriseWorkflowQueueService.EXECUTION_QUEUE}] Enqueued execution "${data.executionId}" [Job: ${jobId}, Org: ${data.organisationId}, Priority: ${priority}]`,
    );

    return {
      jobId,
      status: 'queued',
      queue: EnterpriseWorkflowQueueService.EXECUTION_QUEUE,
    };
  }

  /**
   * Enqueues an individual step execution job with priority & delay support.
   */
  public async enqueueStep(
    data: WorkflowStepJobData,
    options?: { priority?: number; delay?: number; deduplicationKey?: string },
  ): Promise<{ jobId: string; status: string; queue: string }> {
    if (this.isShuttingDown) {
      throw new Error('Cannot enqueue step: Queue subsystem is shutting down');
    }

    const dedupKey = options?.deduplicationKey || data.deduplicationKey;
    if (dedupKey) {
      const existing = this.memoryStepQueue.find((item) => item.deduplicationKey === dedupKey);
      if (existing) {
        return {
          jobId: existing.id,
          status: 'deduplicated',
          queue: EnterpriseWorkflowQueueService.STEP_QUEUE,
        };
      }
    }

    const priority = options?.priority ?? data.priority ?? 5;
    const scheduledAt = Date.now() + (options?.delay ?? 0);
    const jobId = `job_step_${data.executionId}_${data.nodeKey}_${Date.now()}`;

    this.memoryStepQueue.push({
      id: jobId,
      data,
      priority,
      scheduledAt,
      enqueuedAt: Date.now(),
      deduplicationKey: dedupKey,
    });

    this.logger.log(
      `[${EnterpriseWorkflowQueueService.STEP_QUEUE}] Enqueued step "${data.nodeKey}" for execution "${data.executionId}" [Job: ${jobId}, Priority: ${priority}]`,
    );

    return {
      jobId,
      status: 'queued',
      queue: EnterpriseWorkflowQueueService.STEP_QUEUE,
    };
  }

  /**
   * Enqueues a Saga orchestration or compensation job.
   */
  public async enqueueSaga(
    data: WorkflowSagaJobData,
    options?: { priority?: number; delay?: number },
  ): Promise<{ jobId: string; status: string; queue: string }> {
    if (this.isShuttingDown) {
      throw new Error('Cannot enqueue saga: Queue subsystem is shutting down');
    }

    const priority = options?.priority ?? data.priority ?? 8; // Sagas default to high priority
    const scheduledAt = Date.now() + (options?.delay ?? 0);
    const jobId = `job_saga_${data.sagaId}_${data.action}_${Date.now()}`;

    this.memorySagaQueue.push({
      id: jobId,
      data,
      priority,
      scheduledAt,
      enqueuedAt: Date.now(),
    });

    this.logger.log(
      `[${EnterpriseWorkflowQueueService.SAGA_QUEUE}] Enqueued saga job for "${data.sagaId}" [Action: ${data.action}, Job: ${jobId}, Priority: ${priority}]`,
    );

    return {
      jobId,
      status: 'queued',
      queue: EnterpriseWorkflowQueueService.SAGA_QUEUE,
    };
  }

  /**
   * Enqueues an execution recovery job.
   */
  public async enqueueRecovery(
    data: WorkflowRecoveryJobData,
    options?: { priority?: number; delay?: number },
  ): Promise<{ jobId: string; status: string; queue: string }> {
    if (this.isShuttingDown) {
      throw new Error('Cannot enqueue recovery: Queue subsystem is shutting down');
    }

    const priority = options?.priority ?? data.priority ?? 7;
    const scheduledAt = Date.now() + (options?.delay ?? 0);
    const jobId = `job_rec_${data.executionId}_${Date.now()}`;

    this.memoryRecoveryQueue.push({
      id: jobId,
      data,
      priority,
      scheduledAt,
      enqueuedAt: Date.now(),
    });

    return {
      jobId,
      status: 'queued',
      queue: EnterpriseWorkflowQueueService.RECOVERY_QUEUE,
    };
  }

  /**
   * Routes an unrecoverable failed job to the Dead-Letter Queue (DLQ) with DB persistence when available.
   */
  public async enqueueDeadLetter(
    originalQueue: string,
    jobData: any,
    error: string,
    errorStack?: string,
    classification?: string,
  ): Promise<{ dlqJobId: string; status: string }> {
    const dlqJobId = `dlq_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const failedAt = new Date().toISOString();

    this.memoryDlq.push({
      id: dlqJobId,
      data: {
        originalQueue,
        jobData,
        error,
        failedAt,
        errorStack,
        errorClassification: classification || DEAD_LETTER_CLASSIFICATION.UNHANDLED_EXCEPTION,
      },
    });

    this.logger.error(
      `[${EnterpriseWorkflowQueueService.DLQ_QUEUE}] Job routed to DLQ [${dlqJobId}] from ${originalQueue}: ${error}`,
    );

    // Persist to Model 305 EnterpriseWorkflowDeadLetter if Prisma is available
    if (this.prisma && this.prisma.enterpriseWorkflowDeadLetter) {
      try {
        await this.prisma.enterpriseWorkflowDeadLetter.create({
          data: {
            organisationId: jobData?.organisationId || 'system',
            executionId: jobData?.executionId || null,
            originalQueue,
            jobId: dlqJobId,
            jobPayload: jobData || {},
            errorClassification: classification || DEAD_LETTER_CLASSIFICATION.UNHANDLED_EXCEPTION,
            errorMessage: error,
            errorStack: errorStack || null,
            status: DEAD_LETTER_STATUS.DEAD_LETTERED,
          },
        });
      } catch (dbErr: any) {
        this.logger.warn(`Failed to persist dead-letter to database: ${dbErr.message}`);
      }
    }

    return {
      dlqJobId,
      status: 'dead_lettered',
    };
  }

  /**
   * Inspects queue metrics for monitoring, dashboards, and health probes.
   */
  public async getQueueMetrics(): Promise<Record<string, QueueMetrics>> {
    const now = Date.now();

    const countQueue = (queue: Array<QueuedItem<any>>) => {
      const delayed = queue.filter((item) => item.scheduledAt > now).length;
      const waiting = queue.filter((item) => item.scheduledAt <= now).length;
      return { waiting, active: 0, completed: 0, failed: 0, delayed };
    };

    return {
      [EnterpriseWorkflowQueueService.EXECUTION_QUEUE]: countQueue(this.memoryExecutionQueue),
      [EnterpriseWorkflowQueueService.STEP_QUEUE]: countQueue(this.memoryStepQueue),
      [EnterpriseWorkflowQueueService.SAGA_QUEUE]: countQueue(this.memorySagaQueue),
      [EnterpriseWorkflowQueueService.RECOVERY_QUEUE]: countQueue(this.memoryRecoveryQueue),
      [EnterpriseWorkflowQueueService.DLQ_QUEUE]: {
        waiting: this.memoryDlq.length,
        active: 0,
        completed: 0,
        failed: this.memoryDlq.length,
        delayed: 0,
      },
    };
  }

  /**
   * Retrieves pending execution jobs based on priority and readiness.
   */
  public dequeueExecution(): { id: string; data: WorkflowExecutionJobData } | undefined {
    return this.dequeueFrom(this.memoryExecutionQueue);
  }

  /**
   * Retrieves pending step jobs based on priority and readiness.
   */
  public dequeueStep(): { id: string; data: WorkflowStepJobData } | undefined {
    return this.dequeueFrom(this.memoryStepQueue);
  }

  /**
   * Retrieves pending saga jobs based on priority and readiness.
   */
  public dequeueSaga(): { id: string; data: WorkflowSagaJobData } | undefined {
    return this.dequeueFrom(this.memorySagaQueue);
  }

  /**
   * Retrieves pending recovery jobs based on priority and readiness.
   */
  public dequeueRecovery(): { id: string; data: WorkflowRecoveryJobData } | undefined {
    return this.dequeueFrom(this.memoryRecoveryQueue);
  }

  /**
   * Dequeues the highest priority ready item from an array queue.
   */
  private dequeueFrom<T>(queue: Array<QueuedItem<T>>): { id: string; data: T } | undefined {
    const now = Date.now();
    let bestIndex = -1;
    let highestPriority = -Infinity;

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (item.scheduledAt <= now && item.priority > highestPriority) {
        highestPriority = item.priority;
        bestIndex = i;
      }
    }

    if (bestIndex >= 0) {
      const [item] = queue.splice(bestIndex, 1);
      return { id: item.id, data: item.data };
    }

    return undefined;
  }

  /**
   * Drains the queue and rejects any further submissions.
   */
  public drain() {
    this.logger.log('Draining queue subsystem...');
    this.isShuttingDown = true;
  }

  /**
   * Graceful worker and queue shutdown handler.
   */
  public onApplicationShutdown(signal?: string) {
    this.logger.log(`Queue subsystem initiating graceful shutdown (Signal: ${signal || 'SIGTERM'})...`);
    this.drain();
  }
}
