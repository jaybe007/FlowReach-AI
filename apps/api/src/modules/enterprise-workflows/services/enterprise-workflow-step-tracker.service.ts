import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class EnterpriseWorkflowStepTrackerService {
  private readonly logger = new Logger(EnterpriseWorkflowStepTrackerService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Records the commencement of a workflow step execution.
   */
  public async startStep(
    executionId: string,
    nodeKey: string,
    nodeType: string,
    inputData: Record<string, any>,
    attemptNumber = 1,
  ) {
    return this.prisma.enterpriseWorkflowStepExecution.create({
      data: {
        executionId,
        nodeKey,
        nodeType,
        status: 'running',
        attemptNumber,
        inputData: inputData ?? {},
        startedAt: new Date(),
      },
    });
  }

  /**
   * Finalizes a step execution with success status, output payload, duration, and telemetry logs.
   */
  public async completeStep(
    stepExecutionId: string,
    outputData: Record<string, any>,
    durationMs: number,
    logs?: Array<{ level: 'debug' | 'info' | 'warn' | 'error'; message: string; details?: any }>,
  ) {
    const step = await this.prisma.enterpriseWorkflowStepExecution.update({
      where: { id: stepExecutionId },
      data: {
        status: 'completed',
        outputData: outputData ?? {},
        completedAt: new Date(),
        durationMs,
      },
    });

    if (logs && logs.length > 0) {
      await this.prisma.enterpriseWorkflowExecutionLog.createMany({
        data: logs.map((l) => ({
          stepExecutionId,
          logLevel: l.level || 'info',
          message: l.message,
          details: l.details ?? {},
        })),
      });
    }

    return step;
  }

  /**
   * Records step failure with error message, duration, and error logs.
   */
  public async failStep(
    stepExecutionId: string,
    errorMessage: string,
    durationMs: number,
    logs?: Array<{ level: 'debug' | 'info' | 'warn' | 'error'; message: string; details?: any }>,
  ) {
    const step = await this.prisma.enterpriseWorkflowStepExecution.update({
      where: { id: stepExecutionId },
      data: {
        status: 'failed',
        errorMessage,
        completedAt: new Date(),
        durationMs,
      },
    });

    const failureLogs = logs ? [...logs] : [];
    failureLogs.push({
      level: 'error',
      message: errorMessage,
      details: { stepExecutionId, durationMs },
    });

    await this.prisma.enterpriseWorkflowExecutionLog.createMany({
      data: failureLogs.map((l) => ({
        stepExecutionId,
        logLevel: l.level || 'error',
        message: l.message,
        details: l.details ?? {},
      })),
    });

    return step;
  }

  /**
   * Appends a log entry to a step execution.
   */
  public async logStep(
    stepExecutionId: string,
    logLevel: 'debug' | 'info' | 'warn' | 'error',
    message: string,
    details?: Record<string, any>,
  ) {
    return this.prisma.enterpriseWorkflowExecutionLog.create({
      data: {
        stepExecutionId,
        logLevel,
        message,
        details: details ?? {},
      },
    });
  }

  /**
   * Retrieves all logs for a step execution.
   */
  public async getStepLogs(stepExecutionId: string) {
    return this.prisma.enterpriseWorkflowExecutionLog.findMany({
      where: { stepExecutionId },
      orderBy: { timestamp: 'asc' },
    });
  }
}
