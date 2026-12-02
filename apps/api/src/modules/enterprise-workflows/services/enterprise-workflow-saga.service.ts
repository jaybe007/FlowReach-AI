import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  SAGA_STATUS,
  SAGA_COMPENSATION_STRATEGY,
  WORKFLOW_COMPENSATION_STATUS,
  ISagaInstance,
  ISagaCompensationResult,
} from '@flowreach/shared';
import { EnterpriseWorkflowAdapterRegistryService } from './enterprise-workflow-adapter-registry.service';
import { EnterpriseWorkflowStateMachineService } from './enterprise-workflow-state-machine.service';
import { TriggerSagaRollbackDto } from '../dto/enterprise-workflow-distributed.dto';

@Injectable()
export class EnterpriseWorkflowSagaService {
  private readonly logger = new Logger(EnterpriseWorkflowSagaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly adapterRegistry: EnterpriseWorkflowAdapterRegistryService,
    private readonly stateMachine: EnterpriseWorkflowStateMachineService,
  ) {}

  /**
   * Initializes a formal Saga transaction instance for an execution.
   */
  public async createSaga(
    executionId: string,
    organisationId: string,
    strategy: string = SAGA_COMPENSATION_STRATEGY.BACKWARD_SEQUENTIAL,
    totalSteps = 0,
  ): Promise<ISagaInstance> {
    const sagaId = `saga_${executionId}_${Date.now()}`;

    const saga = await this.prisma.enterpriseWorkflowSagaInstance.create({
      data: {
        sagaId,
        executionId,
        organisationId,
        status: SAGA_STATUS.PENDING,
        compensationStrategy: strategy,
        totalSteps,
        startedAt: new Date(),
      },
    });

    this.logger.log(`Created Saga instance "${saga.sagaId}" for execution "${executionId}"`);
    return saga as any;
  }

  /**
   * Retrieves a Saga instance by executionId or sagaId, strictly tenant-isolated.
   */
  public async getSaga(
    sagaIdOrExecutionId: string,
    organisationId: string,
  ): Promise<ISagaInstance> {
    const saga = await this.prisma.enterpriseWorkflowSagaInstance.findFirst({
      where: {
        organisationId,
        OR: [{ sagaId: sagaIdOrExecutionId }, { executionId: sagaIdOrExecutionId }],
      },
    });

    if (!saga) {
      throw new NotFoundException(
        `Saga instance "${sagaIdOrExecutionId}" not found for organisation "${organisationId}"`,
      );
    }

    return saga as any;
  }

  /**
   * Orchestrates a Saga rollback, executing compensating transactions in reverse order or parallel.
   */
  public async executeSagaRollback(
    sagaIdOrExecutionId: string,
    organisationId: string,
    dto?: TriggerSagaRollbackDto,
  ): Promise<ISagaCompensationResult> {
    // 1. Locate or lazily create Saga instance
    let sagaRecord = await this.prisma.enterpriseWorkflowSagaInstance.findFirst({
      where: {
        organisationId,
        OR: [{ sagaId: sagaIdOrExecutionId }, { executionId: sagaIdOrExecutionId }],
      },
    });

    const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
      where: {
        organisationId,
        OR: [{ id: sagaIdOrExecutionId }, { id: sagaRecord?.executionId }],
      },
    });

    if (!execution) {
      throw new NotFoundException(`Workflow execution not found for organisation "${organisationId}"`);
    }

    if (!sagaRecord) {
      sagaRecord = (await this.createSaga(
        execution.id,
        organisationId,
        dto?.strategy || SAGA_COMPENSATION_STRATEGY.BACKWARD_SEQUENTIAL,
      )) as any;
    }

    const saga = sagaRecord!;

    // 2. Transition Saga to COMPENSATING
    await this.prisma.enterpriseWorkflowSagaInstance.update({
      where: { id: saga.id },
      data: {
        status: SAGA_STATUS.COMPENSATING,
        compensationStartedAt: new Date(),
        failureReason: dto?.reason || 'Workflow execution error triggered Saga rollback',
      },
    });

    // Attempt transition on execution state machine if legal
    if (this.stateMachine.canTransition(execution.status, 'compensating')) {
      await this.stateMachine.transition(execution.id, 'compensating', {
        actorType: 'system',
        reason: dto?.reason || 'Saga rollback initiated',
      });
    }

    // 3. Fetch registered compensation actions (Model 293)
    const compensations = await this.prisma.enterpriseWorkflowCompensationAction.findMany({
      where: {
        executionId: execution.id,
        status: {
          in: [
            WORKFLOW_COMPENSATION_STATUS.REGISTERED,
            WORKFLOW_COMPENSATION_STATUS.FAILED,
          ],
        },
      },
      orderBy: { id: 'desc' }, // LIFO order by default
    });

    this.logger.log(
      `Saga [${saga.sagaId}] executing rollback for execution ${execution.id} (${compensations.length} compensations registered, strategy: ${dto?.strategy || saga.compensationStrategy})`,
    );

    let executedCount = 0;
    let failedCount = 0;
    let requiresIntervention = false;
    const details: ISagaCompensationResult['details'] = [];

    const strategy = dto?.strategy || saga.compensationStrategy;

    // Helper to run individual compensation handler
    const runSingleCompensation = async (comp: any) => {
      // Check if action is marked irreversible
      if (!comp.isCompensatable) {
        const msg = `Action "${comp.nodeKey}" (${comp.compensationHandler}) is irreversible and requires manual intervention.`;
        await this.prisma.enterpriseWorkflowCompensationAction.update({
          where: { id: comp.id },
          data: {
            status: 'manual_intervention_required',
            failureReason: msg,
          },
        });
        failedCount++;
        requiresIntervention = true;
        details.push({ nodeKey: comp.nodeKey, handler: comp.compensationHandler, status: 'manual_intervention_required', error: msg });
        return;
      }

      let matchedAdapter: any = null;
      for (const adapter of this.adapterRegistry.getAllAdapters()) {
        const metadata = adapter.getMetadata();
        if (metadata.actions.some((a) => a.compensationHandler === comp.compensationHandler)) {
          matchedAdapter = adapter;
          break;
        }
      }

      if (!matchedAdapter || typeof matchedAdapter.compensateAction !== 'function') {
        const errMessage = `No adapter found for compensation handler "${comp.compensationHandler}"`;
        await this.prisma.enterpriseWorkflowCompensationAction.update({
          where: { id: comp.id },
          data: {
            status: WORKFLOW_COMPENSATION_STATUS.FAILED,
            failureReason: errMessage,
          },
        });
        failedCount++;
        details.push({ nodeKey: comp.nodeKey, handler: comp.compensationHandler, status: 'failed', error: errMessage });
        return;
      }

      try {
        const compContext = {
          organisationId,
          executionId: execution.id,
          nodeKey: comp.nodeKey,
          contextData: (execution.contextData as Record<string, any>) || {},
        };

        const result = await matchedAdapter.compensateAction(
          comp.compensationHandler,
          comp.payload as Record<string, any>,
          compContext,
        );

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
          details.push({ nodeKey: comp.nodeKey, handler: comp.compensationHandler, status: 'executed' });
        } else {
          await this.prisma.enterpriseWorkflowCompensationAction.update({
            where: { id: comp.id },
            data: {
              status: WORKFLOW_COMPENSATION_STATUS.FAILED,
              failureReason: result.error || 'Compensation failed',
            },
          });
          failedCount++;
          details.push({ nodeKey: comp.nodeKey, handler: comp.compensationHandler, status: 'failed', error: result.error });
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
        details.push({ nodeKey: comp.nodeKey, handler: comp.compensationHandler, status: 'failed', error: err.message });
      }
    };

    // 4. Execution of compensations by strategy
    if (strategy === SAGA_COMPENSATION_STRATEGY.PARALLEL) {
      await Promise.all(compensations.map((c) => runSingleCompensation(c)));
    } else {
      // BACKWARD_SEQUENTIAL
      for (const comp of compensations) {
        await runSingleCompensation(comp);
      }
    }

    // 5. Determine final Saga status
    let finalSagaStatus: string = SAGA_STATUS.COMPENSATED;
    if (requiresIntervention) {
      finalSagaStatus = SAGA_STATUS.REQUIRES_INTERVENTION;
    } else if (failedCount > 0 && executedCount > 0) {
      finalSagaStatus = SAGA_STATUS.PARTIALLY_COMPENSATED;
    } else if (failedCount > 0 && executedCount === 0) {
      finalSagaStatus = SAGA_STATUS.FAILED;
    }

    await this.prisma.enterpriseWorkflowSagaInstance.update({
      where: { id: saga.id },
      data: {
        status: finalSagaStatus,
        completedStepsCount: executedCount,
        compensatedStepsCount: executedCount,
        failedStepsCount: failedCount,
        compensationCompletedAt: new Date(),
        completedAt: new Date(),
        details: { details, strategy },
      },
    });

    // Update workflow execution
    const executionStatus =
      finalSagaStatus === SAGA_STATUS.COMPENSATED
        ? 'compensated'
        : finalSagaStatus === SAGA_STATUS.REQUIRES_INTERVENTION
        ? 'requires_intervention'
        : finalSagaStatus === SAGA_STATUS.PARTIALLY_COMPENSATED
        ? 'partially_compensated'
        : 'failed';

    if (this.stateMachine.canTransition(execution.status, executionStatus)) {
      await this.stateMachine.transition(execution.id, executionStatus, {
        actorType: 'system',
        reason: `Saga rollback finished with status: ${finalSagaStatus}`,
      });
    } else {
      await this.prisma.enterpriseWorkflowExecution.update({
        where: { id: execution.id },
        data: {
          status: executionStatus,
          isCompensated: finalSagaStatus === SAGA_STATUS.COMPENSATED,
          completedAt: new Date(),
        },
      });
    }

    return {
      sagaId: saga.sagaId,
      executionId: execution.id,
      status: finalSagaStatus,
      totalCompensations: compensations.length,
      executedCount,
      failedCount,
      requiresIntervention,
      details,
    };
  }

  /**
   * Resolves a Saga that was flagged as REQUIRES_INTERVENTION.
   */
  public async resolveManualIntervention(
    sagaId: string,
    organisationId: string,
    userId: string,
    resolutionNote: string,
    finalStatus: string = SAGA_STATUS.COMPENSATED,
  ): Promise<ISagaInstance> {
    const saga = await this.prisma.enterpriseWorkflowSagaInstance.findFirst({
      where: { sagaId, organisationId },
    });

    if (!saga) {
      throw new NotFoundException(`Saga "${sagaId}" not found for organisation "${organisationId}"`);
    }

    const updated = await this.prisma.enterpriseWorkflowSagaInstance.update({
      where: { id: saga.id },
      data: {
        status: finalStatus,
        manualInterventionNote: `Resolved by ${userId}: ${resolutionNote}`,
        completedAt: new Date(),
      },
    });

    await this.prisma.enterpriseWorkflowAuditLog.create({
      data: {
        organisationId,
        workflowId: null,
        executionId: saga.executionId,
        actorUserId: userId,
        actorType: 'user',
        action: 'saga.intervention_resolved',
        details: {
          sagaId,
          previousStatus: saga.status,
          finalStatus,
          resolutionNote,
        },
      },
    });

    return updated as any;
  }

  /**
   * Lists Sagas with tenant isolation.
   */
  public async listSagas(organisationId: string, status?: string): Promise<ISagaInstance[]> {
    const where: any = { organisationId };
    if (status) where.status = status;

    return (await this.prisma.enterpriseWorkflowSagaInstance.findMany({
      where,
      orderBy: { startedAt: 'desc' },
      take: 50,
    })) as any[];
  }
}
