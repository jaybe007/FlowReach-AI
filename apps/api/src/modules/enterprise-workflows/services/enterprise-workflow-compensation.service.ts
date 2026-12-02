import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { WORKFLOW_COMPENSATION_STATUS } from '@flowreach/shared';
import { EnterpriseWorkflowAdapterRegistryService } from './enterprise-workflow-adapter-registry.service';

export interface RollbackResult {
  executionId: string;
  totalCompensations: number;
  executedCount: number;
  failedCount: number;
  status: string;
  details: Array<{
    nodeKey: string;
    handler: string;
    status: string;
    error?: string;
  }>;
}

@Injectable()
export class EnterpriseWorkflowCompensationService {
  private readonly logger = new Logger(EnterpriseWorkflowCompensationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly adapterRegistry: EnterpriseWorkflowAdapterRegistryService,
  ) {}

  /**
   * Registers a forward action's reversal handler into Model 293 for Saga rollback support.
   */
  public async registerCompensation(
    executionId: string,
    nodeKey: string,
    compensationHandler: string,
    payload: Record<string, any>,
    isCompensatable = true,
  ) {
    return this.prisma.enterpriseWorkflowCompensationAction.create({
      data: {
        executionId,
        nodeKey,
        compensationHandler,
        payload: payload ?? {},
        status: WORKFLOW_COMPENSATION_STATUS.REGISTERED,
        isCompensatable,
        attemptCount: 0,
      },
    });
  }

  /**
   * Fetches all registered compensation actions for an execution, strictly tenant-isolated.
   */
  public async getCompensations(executionId: string, organisationId: string) {
    const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
      where: { id: executionId, organisationId },
    });

    if (!execution) {
      throw new NotFoundException(`Workflow execution ${executionId} not found for this organisation`);
    }

    return this.prisma.enterpriseWorkflowCompensationAction.findMany({
      where: { executionId },
      orderBy: { id: 'desc' }, // LIFO order
    });
  }

  /**
   * Triggers a Saga rollback for an execution by executing registered compensation handlers in LIFO order.
   */
  public async rollbackExecution(
    executionId: string,
    organisationId: string,
    reason?: string,
  ): Promise<RollbackResult> {
    const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
      where: { id: executionId, organisationId },
    });

    if (!execution) {
      throw new NotFoundException(`Workflow execution ${executionId} not found for this organisation`);
    }

    // Retrieve registered compensation actions in reverse (LIFO) order
    const compensations = await this.prisma.enterpriseWorkflowCompensationAction.findMany({
      where: {
        executionId,
        isCompensatable: true,
        status: { in: [WORKFLOW_COMPENSATION_STATUS.REGISTERED, WORKFLOW_COMPENSATION_STATUS.FAILED] },
      },
      orderBy: { id: 'desc' },
    });

    this.logger.log(
      `Starting Saga rollback for execution ${executionId} (${compensations.length} compensation actions registered)`,
    );

    let executedCount = 0;
    let failedCount = 0;
    const details: RollbackResult['details'] = [];

    for (const comp of compensations) {
      const handlerName = comp.compensationHandler;
      let matchedAdapter: any = null;

      // Find which adapter handles this compensation
      for (const adapter of this.adapterRegistry.getAllAdapters()) {
        const metadata = adapter.getMetadata();
        const found = metadata.actions.some((a) => a.compensationHandler === handlerName);
        if (found) {
          matchedAdapter = adapter;
          break;
        }
      }

      await this.prisma.enterpriseWorkflowCompensationAction.update({
        where: { id: comp.id },
        data: {
          status: WORKFLOW_COMPENSATION_STATUS.PENDING,
          attemptCount: { increment: 1 },
        },
      });

      if (!matchedAdapter || typeof matchedAdapter.compensateAction !== 'function') {
        const errMessage = `No adapter found for compensation handler '${handlerName}'`;
        await this.prisma.enterpriseWorkflowCompensationAction.update({
          where: { id: comp.id },
          data: {
            status: WORKFLOW_COMPENSATION_STATUS.FAILED,
            failureReason: errMessage,
          },
        });
        failedCount++;
        details.push({ nodeKey: comp.nodeKey, handler: handlerName, status: 'failed', error: errMessage });
        continue;
      }

      try {
        const compContext = {
          organisationId,
          executionId,
          nodeKey: comp.nodeKey,
          contextData: (execution.contextData as Record<string, any>) || {},
        };

        const result = await matchedAdapter.compensateAction(handlerName, comp.payload as Record<string, any>, compContext);
        if (result.success) {
          await this.prisma.enterpriseWorkflowCompensationAction.update({
            where: { id: comp.id },
            data: {
              status: WORKFLOW_COMPENSATION_STATUS.EXECUTED,
              executedAt: new Date(),
              failureReason: null,
            },
          });
          executedCount++;
          details.push({ nodeKey: comp.nodeKey, handler: handlerName, status: 'executed' });
        } else {
          await this.prisma.enterpriseWorkflowCompensationAction.update({
            where: { id: comp.id },
            data: {
              status: WORKFLOW_COMPENSATION_STATUS.FAILED,
              failureReason: result.error || 'Compensation execution failed',
            },
          });
          failedCount++;
          details.push({ nodeKey: comp.nodeKey, handler: handlerName, status: 'failed', error: result.error });
        }
      } catch (err: any) {
        await this.prisma.enterpriseWorkflowCompensationAction.update({
          where: { id: comp.id },
          data: {
            status: WORKFLOW_COMPENSATION_STATUS.FAILED,
            failureReason: err.message,
          },
        });
        failedCount++;
        details.push({ nodeKey: comp.nodeKey, handler: handlerName, status: 'failed', error: err.message });
      }
    }

    const finalStatus = failedCount === 0 ? 'compensated' : 'failed';

    await this.prisma.enterpriseWorkflowExecution.update({
      where: { id: executionId },
      data: {
        status: finalStatus,
        isCompensated: failedCount === 0 && compensations.length > 0,
        errorMessage: reason ? `Rollback triggered: ${reason}` : execution.errorMessage,
        completedAt: new Date(),
      },
    });

    return {
      executionId,
      totalCompensations: compensations.length,
      executedCount,
      failedCount,
      status: finalStatus,
      details,
    };
  }
}
