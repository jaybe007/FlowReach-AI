import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { DEAD_LETTER_STATUS, IDeadLetterRecord } from '@flowreach/shared';
import { ReplayDeadLetterDto, DiscardDeadLetterDto } from '../dto/enterprise-workflow-distributed.dto';
import { EnterpriseWorkflowQueueService } from './enterprise-workflow-queue.service';

@Injectable()
export class EnterpriseWorkflowDeadLetterService {
  private readonly logger = new Logger(EnterpriseWorkflowDeadLetterService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: EnterpriseWorkflowQueueService,
  ) {}

  /**
   * Lists dead-letter queue records for an organisation.
   */
  public async listDeadLetters(
    organisationId: string,
    status?: string,
    queue?: string,
  ): Promise<IDeadLetterRecord[]> {
    const where: any = { organisationId };
    if (status) where.status = status;
    if (queue) where.originalQueue = queue;

    const records = await this.prisma.enterpriseWorkflowDeadLetter.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return records as any[];
  }

  /**
   * Retrieves a single dead-letter record by ID.
   */
  public async getDeadLetterById(
    organisationId: string,
    id: string,
  ): Promise<IDeadLetterRecord> {
    const record = await this.prisma.enterpriseWorkflowDeadLetter.findFirst({
      where: { id, organisationId },
    });

    if (!record) {
      throw new NotFoundException(`Dead-letter record with ID "${id}" not found`);
    }

    return record as any;
  }

  /**
   * Replays a dead-lettered job to the queue, creating an audited replay record.
   */
  public async replayDeadLetter(
    organisationId: string,
    id: string,
    userId: string,
    dto?: ReplayDeadLetterDto,
  ): Promise<{ success: boolean; replayedJobId: string; message: string }> {
    const record = await this.getDeadLetterById(organisationId, id);

    if (record.status === DEAD_LETTER_STATUS.DISCARDED) {
      throw new BadRequestException('Cannot replay a discarded dead-letter record');
    }

    const targetQueue = dto?.targetQueue || record.originalQueue;
    const payload = dto?.overridePayload || record.jobPayload;

    let enqueueResult: { jobId: string; status: string; queue: string };

    if (targetQueue === EnterpriseWorkflowQueueService.EXECUTION_QUEUE) {
      enqueueResult = await this.queueService.enqueueExecution(payload as any, { priority: 9 });
    } else if (targetQueue === EnterpriseWorkflowQueueService.STEP_QUEUE) {
      enqueueResult = await this.queueService.enqueueStep(payload as any, { priority: 9 });
    } else {
      enqueueResult = await this.queueService.enqueueExecution(payload as any, { priority: 9 });
    }

    await this.prisma.enterpriseWorkflowDeadLetter.update({
      where: { id },
      data: {
        status: DEAD_LETTER_STATUS.REPLAYED,
        replayedAt: new Date(),
        replayedByUserId: userId,
        retryCount: { increment: 1 },
      },
    });

    await this.prisma.enterpriseWorkflowAuditLog.create({
      data: {
        organisationId,
        workflowId: null,
        executionId: record.executionId || null,
        actorUserId: userId,
        actorType: 'user',
        action: 'dead_letter.replayed',
        details: {
          deadLetterId: id,
          targetQueue,
          replayedJobId: enqueueResult.jobId,
          reason: dto?.reason || 'Manual operator replay',
        },
      },
    });

    this.logger.log(
      `Dead-letter [${id}] replayed to ${targetQueue} by user ${userId} [New Job: ${enqueueResult.jobId}]`,
    );

    return {
      success: true,
      replayedJobId: enqueueResult.jobId,
      message: `Dead-letter replayed successfully to ${targetQueue}`,
    };
  }

  /**
   * Discards a dead-lettered job permanently, recording the administrative justification.
   */
  public async discardDeadLetter(
    organisationId: string,
    id: string,
    userId: string,
    dto: DiscardDeadLetterDto,
  ): Promise<{ success: boolean; message: string }> {
    const record = await this.getDeadLetterById(organisationId, id);

    await this.prisma.enterpriseWorkflowDeadLetter.update({
      where: { id },
      data: {
        status: DEAD_LETTER_STATUS.DISCARDED,
        discardedAt: new Date(),
        discardedByUserId: userId,
        discardReason: dto.reason,
      },
    });

    await this.prisma.enterpriseWorkflowAuditLog.create({
      data: {
        organisationId,
        workflowId: null,
        executionId: record.executionId || null,
        actorUserId: userId,
        actorType: 'user',
        action: 'dead_letter.discarded',
        details: {
          deadLetterId: id,
          discardReason: dto.reason,
        },
      },
    });

    this.logger.log(`Dead-letter [${id}] discarded by user ${userId} (Reason: ${dto.reason})`);

    return {
      success: true,
      message: 'Dead-letter record discarded',
    };
  }

  /**
   * Aggregates DLQ metrics for monitoring.
   */
  public async getDeadLetterMetrics(organisationId?: string) {
    const where: any = {};
    if (organisationId) where.organisationId = organisationId;

    const [totalDeadLettered, totalReplayed, totalDiscarded] = await Promise.all([
      this.prisma.enterpriseWorkflowDeadLetter.count({
        where: { ...where, status: DEAD_LETTER_STATUS.DEAD_LETTERED },
      }),
      this.prisma.enterpriseWorkflowDeadLetter.count({
        where: { ...where, status: DEAD_LETTER_STATUS.REPLAYED },
      }),
      this.prisma.enterpriseWorkflowDeadLetter.count({
        where: { ...where, status: DEAD_LETTER_STATUS.DISCARDED },
      }),
    ]);

    return {
      activeDeadLetters: totalDeadLettered,
      replayedCount: totalReplayed,
      discardedCount: totalDiscarded,
      totalForensicsCount: totalDeadLettered + totalReplayed + totalDiscarded,
    };
  }
}
