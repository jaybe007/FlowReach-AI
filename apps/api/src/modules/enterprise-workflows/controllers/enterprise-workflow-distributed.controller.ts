import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { EnterpriseWorkflowWorkerService } from '../services/enterprise-workflow-worker.service';
import { EnterpriseWorkflowLockManagerService } from '../services/enterprise-workflow-lock-manager.service';
import { EnterpriseWorkflowSagaService } from '../services/enterprise-workflow-saga.service';
import { EnterpriseWorkflowDeadLetterService } from '../services/enterprise-workflow-dead-letter.service';
import { EnterpriseWorkflowRecoveryService } from '../services/enterprise-workflow-recovery.service';
import { EnterpriseWorkflowQueueService } from '../services/enterprise-workflow-queue.service';
import { EnterpriseWorkflowOutboxService } from '../services/enterprise-workflow-outbox.service';
import {
  RegisterWorkerDto,
  WorkerHeartbeatDto,
  UpdateWorkerStatusDto,
  AcquireLeaseDto,
  RenewLeaseDto,
  ReleaseLeaseDto,
  TriggerSagaRollbackDto,
  ReplayDeadLetterDto,
  DiscardDeadLetterDto,
} from '../dto/enterprise-workflow-distributed.dto';

@Controller('enterprise-workflows/distributed')
@UseGuards(JwtAuthGuard, TenantGuard)
export class EnterpriseWorkflowDistributedController {
  constructor(
    private readonly workerService: EnterpriseWorkflowWorkerService,
    private readonly lockManager: EnterpriseWorkflowLockManagerService,
    private readonly sagaService: EnterpriseWorkflowSagaService,
    private readonly deadLetterService: EnterpriseWorkflowDeadLetterService,
    private readonly recoveryService: EnterpriseWorkflowRecoveryService,
    private readonly queueService: EnterpriseWorkflowQueueService,
    private readonly outboxService: EnterpriseWorkflowOutboxService,
  ) {}

  // ---------------------------------------------------------------------------
  // 1. Worker Orchestration Endpoints
  // ---------------------------------------------------------------------------

  @Post('workers/register')
  @HttpCode(HttpStatus.OK)
  public async registerWorker(
    @CurrentTenant() organisationId: string,
    @Body() dto: RegisterWorkerDto,
  ) {
    dto.organisationId = organisationId;
    return this.workerService.registerWorker(dto);
  }

  @Post('workers/:workerId/heartbeat')
  @HttpCode(HttpStatus.OK)
  public async heartbeat(
    @Param('workerId') workerId: string,
    @Body() dto: WorkerHeartbeatDto,
  ) {
    return this.workerService.heartbeat(workerId, dto);
  }

  @Patch('workers/:workerId/status')
  public async updateWorkerStatus(
    @Param('workerId') workerId: string,
    @Body() dto: UpdateWorkerStatusDto,
  ) {
    return this.workerService.updateWorkerStatus(workerId, dto);
  }

  @Get('workers')
  public async listWorkers(@CurrentTenant() organisationId: string) {
    return this.workerService.listWorkers(organisationId);
  }

  @Get('workers/stats')
  public async getWorkerClusterStats() {
    return this.workerService.getWorkerClusterStats();
  }

  // ---------------------------------------------------------------------------
  // 2. Distributed Locking & Leases
  // ---------------------------------------------------------------------------

  @Post('leases/acquire')
  @HttpCode(HttpStatus.OK)
  public async acquireLease(@Body() dto: AcquireLeaseDto) {
    return this.lockManager.acquireLease(
      dto.lockKey,
      dto.workerId,
      dto.leaseDurationMs,
      dto.executionId,
    );
  }

  @Post('leases/renew')
  @HttpCode(HttpStatus.OK)
  public async renewLease(@Body() dto: RenewLeaseDto) {
    const renewed = await this.lockManager.renewLease(
      dto.lockKey,
      dto.token,
      dto.leaseDurationMs,
    );
    return { renewed };
  }

  @Post('leases/release')
  @HttpCode(HttpStatus.OK)
  public async releaseLease(@Body() dto: ReleaseLeaseDto) {
    const released = await this.lockManager.releaseLease(dto.lockKey, dto.token);
    return { released };
  }

  // ---------------------------------------------------------------------------
  // 3. Saga Orchestration Endpoints
  // ---------------------------------------------------------------------------

  @Get('sagas')
  public async listSagas(
    @CurrentTenant() organisationId: string,
    @Query('status') status?: string,
  ) {
    return this.sagaService.listSagas(organisationId, status);
  }

  @Get('sagas/:sagaId')
  public async getSaga(
    @CurrentTenant() organisationId: string,
    @Param('sagaId') sagaId: string,
  ) {
    return this.sagaService.getSaga(sagaId, organisationId);
  }

  @Post('sagas/:sagaId/rollback')
  @HttpCode(HttpStatus.OK)
  public async rollbackSaga(
    @CurrentTenant() organisationId: string,
    @Param('sagaId') sagaId: string,
    @Body() dto: TriggerSagaRollbackDto,
  ) {
    return this.sagaService.executeSagaRollback(sagaId, organisationId, dto);
  }

  @Post('sagas/:sagaId/resolve-intervention')
  @HttpCode(HttpStatus.OK)
  public async resolveIntervention(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('sagaId') sagaId: string,
    @Body('resolutionNote') resolutionNote: string,
    @Body('finalStatus') finalStatus?: string,
  ) {
    return this.sagaService.resolveManualIntervention(
      sagaId,
      organisationId,
      userId,
      resolutionNote,
      finalStatus ? finalStatus : undefined,
    );
  }

  // ---------------------------------------------------------------------------
  // 4. Dead-Letter Queue (DLQ) Forensics & Replay
  // ---------------------------------------------------------------------------

  @Get('dead-letters')
  public async listDeadLetters(
    @CurrentTenant() organisationId: string,
    @Query('status') status?: string,
    @Query('queue') queue?: string,
  ) {
    return this.deadLetterService.listDeadLetters(organisationId, status, queue);
  }

  @Get('dead-letters/metrics')
  public async getDeadLetterMetrics(@CurrentTenant() organisationId: string) {
    return this.deadLetterService.getDeadLetterMetrics(organisationId);
  }

  @Get('dead-letters/:id')
  public async getDeadLetterById(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
  ) {
    return this.deadLetterService.getDeadLetterById(organisationId, id);
  }

  @Post('dead-letters/:id/replay')
  @HttpCode(HttpStatus.OK)
  public async replayDeadLetter(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: ReplayDeadLetterDto,
  ) {
    return this.deadLetterService.replayDeadLetter(organisationId, id, userId, dto);
  }

  @Post('dead-letters/:id/discard')
  @HttpCode(HttpStatus.OK)
  public async discardDeadLetter(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: DiscardDeadLetterDto,
  ) {
    return this.deadLetterService.discardDeadLetter(organisationId, id, userId, dto);
  }

  // ---------------------------------------------------------------------------
  // 5. Cluster Reconciliation, Queues & Outbox
  // ---------------------------------------------------------------------------

  @Post('recovery/reconcile')
  @HttpCode(HttpStatus.OK)
  public async triggerReconciliation(@Query('maxStaleSeconds') maxStaleSeconds?: number) {
    return this.recoveryService.runFullReconciliation(
      maxStaleSeconds ? Number(maxStaleSeconds) : 300,
    );
  }

  @Get('queues/metrics')
  public async getQueueMetrics() {
    return this.queueService.getQueueMetrics();
  }

  @Get('outbox/metrics')
  public async getOutboxMetrics(@CurrentTenant() organisationId: string) {
    return this.outboxService.getOutboxMetrics(organisationId);
  }

  @Post('outbox/publish')
  @HttpCode(HttpStatus.OK)
  public async flushOutbox(@Query('batchSize') batchSize?: number) {
    return this.outboxService.publishPendingEvents(batchSize ? Number(batchSize) : 50);
  }
}
