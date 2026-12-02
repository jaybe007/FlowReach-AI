import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { OUTBOX_STATUS, IOutboxEvent } from '@flowreach/shared';
import { CreateOutboxEventDto } from '../dto/enterprise-workflow-distributed.dto';
import { EnterpriseWorkflowQueueService } from './enterprise-workflow-queue.service';

@Injectable()
export class EnterpriseWorkflowOutboxService {
  private readonly logger = new Logger(EnterpriseWorkflowOutboxService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: EnterpriseWorkflowQueueService,
  ) {}

  /**
   * Persists an outbox event atomically within a database transaction or standalone.
   */
  public async createEvent(
    organisationId: string,
    dto: CreateOutboxEventDto,
    tx?: any,
  ): Promise<IOutboxEvent> {
    const client = tx || this.prisma;

    const event = await client.enterpriseWorkflowOutboxEvent.create({
      data: {
        organisationId,
        topic: dto.topic,
        aggregateType: dto.aggregateType,
        aggregateId: dto.aggregateId,
        payload: dto.payload || {},
        status: OUTBOX_STATUS.PENDING,
        scheduledFor: dto.scheduledFor || new Date(),
      },
    });

    this.logger.debug(
      `Outbox event created: [${event.id}] ${event.topic} for aggregate ${event.aggregateType}:${event.aggregateId}`,
    );

    return event as any;
  }

  /**
   * Polls and publishes pending or retrying outbox events to the queue subsystem.
   */
  public async publishPendingEvents(batchSize = 50): Promise<{
    publishedCount: number;
    failedCount: number;
  }> {
    const now = new Date();

    const pendingEvents = await this.prisma.enterpriseWorkflowOutboxEvent.findMany({
      where: {
        status: { in: [OUTBOX_STATUS.PENDING, OUTBOX_STATUS.RETRYING] },
        scheduledFor: { lte: now },
      },
      take: batchSize,
      orderBy: { createdAt: 'asc' },
    });

    let publishedCount = 0;
    let failedCount = 0;

    for (const event of pendingEvents) {
      try {
        await this.dispatchOutboxEvent(event);

        await this.prisma.enterpriseWorkflowOutboxEvent.update({
          where: { id: event.id },
          data: {
            status: OUTBOX_STATUS.PUBLISHED,
            publishedAt: new Date(),
            errorMessage: null,
          },
        });

        publishedCount++;
      } catch (err: any) {
        const nextRetry = event.retryCount + 1;
        const isExhausted = nextRetry >= event.maxRetries;
        const backoffMs = Math.pow(2, nextRetry) * 1000; // Exponential backoff

        await this.prisma.enterpriseWorkflowOutboxEvent.update({
          where: { id: event.id },
          data: {
            retryCount: nextRetry,
            status: isExhausted ? OUTBOX_STATUS.FAILED : OUTBOX_STATUS.RETRYING,
            scheduledFor: new Date(Date.now() + backoffMs),
            errorMessage: err.message,
          },
        });

        this.logger.error(
          `Failed to publish outbox event ${event.id} (Attempt ${nextRetry}/${event.maxRetries}): ${err.message}`,
        );

        failedCount++;
      }
    }

    if (publishedCount > 0 || failedCount > 0) {
      this.logger.log(`Outbox cycle: ${publishedCount} published, ${failedCount} failed`);
    }

    return { publishedCount, failedCount };
  }

  /**
   * Dispatches an outbox event to the appropriate queue depending on topic.
   */
  private async dispatchOutboxEvent(event: any): Promise<void> {
    const payload = event.payload || {};

    switch (event.topic) {
      case 'workflow.execution.dispatch':
        await this.queueService.enqueueExecution({
          executionId: payload.executionId || event.aggregateId,
          workflowId: payload.workflowId,
          versionId: payload.versionId,
          organisationId: event.organisationId,
          priority: payload.priority || 5,
          correlationId: payload.correlationId,
        });
        break;

      case 'workflow.step.dispatch':
        await this.queueService.enqueueStep({
          executionId: payload.executionId || event.aggregateId,
          stepExecutionId: payload.stepExecutionId,
          nodeKey: payload.nodeKey,
          attemptNumber: payload.attemptNumber || 1,
          organisationId: event.organisationId,
          priority: payload.priority || 5,
        });
        break;

      case 'workflow.saga.compensate':
        await this.queueService.enqueueSaga({
          sagaId: payload.sagaId || event.aggregateId,
          executionId: payload.executionId,
          organisationId: event.organisationId,
          action: 'compensate',
          stepNodeKey: payload.nodeKey,
          priority: 8,
        });
        break;

      default:
        this.logger.log(`Outbox event dispatched for generic topic "${event.topic}"`);
        break;
    }
  }

  /**
   * Resets a failed outbox event for immediate retry.
   */
  public async retryFailedEvent(eventId: string): Promise<IOutboxEvent> {
    const event = await this.prisma.enterpriseWorkflowOutboxEvent.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Outbox event with ID "${eventId}" not found`);
    }

    const updated = await this.prisma.enterpriseWorkflowOutboxEvent.update({
      where: { id: eventId },
      data: {
        status: OUTBOX_STATUS.PENDING,
        retryCount: 0,
        scheduledFor: new Date(),
        errorMessage: null,
      },
    });

    return updated as any;
  }

  /**
   * Retrieves aggregated outbox event metrics.
   */
  public async getOutboxMetrics(organisationId?: string) {
    const where: any = {};
    if (organisationId) where.organisationId = organisationId;

    const [pending, retrying, published, failed] = await Promise.all([
      this.prisma.enterpriseWorkflowOutboxEvent.count({
        where: { ...where, status: OUTBOX_STATUS.PENDING },
      }),
      this.prisma.enterpriseWorkflowOutboxEvent.count({
        where: { ...where, status: OUTBOX_STATUS.RETRYING },
      }),
      this.prisma.enterpriseWorkflowOutboxEvent.count({
        where: { ...where, status: OUTBOX_STATUS.PUBLISHED },
      }),
      this.prisma.enterpriseWorkflowOutboxEvent.count({
        where: { ...where, status: OUTBOX_STATUS.FAILED },
      }),
    ]);

    return {
      pending,
      retrying,
      published,
      failed,
      totalUnprocessed: pending + retrying,
    };
  }
}
