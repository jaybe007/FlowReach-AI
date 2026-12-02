import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  WORKER_STATUS,
  WORKER_ROLE,
  IWorkflowWorker,
} from '@flowreach/shared';
import {
  RegisterWorkerDto,
  WorkerHeartbeatDto,
  UpdateWorkerStatusDto,
} from '../dto/enterprise-workflow-distributed.dto';

@Injectable()
export class EnterpriseWorkflowWorkerService {
  private readonly logger = new Logger(EnterpriseWorkflowWorkerService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Registers a worker process in the cluster.
   * If the worker was previously registered, updates its heartbeat and status to ACTIVE.
   */
  public async registerWorker(dto: RegisterWorkerDto): Promise<IWorkflowWorker> {
    const roles = dto.roles && dto.roles.length > 0
      ? dto.roles
      : [WORKER_ROLE.ORCHESTRATOR, WORKER_ROLE.EXECUTOR];

    const worker = await this.prisma.enterpriseWorkflowWorker.upsert({
      where: { workerId: dto.workerId },
      create: {
        workerId: dto.workerId,
        hostname: dto.hostname,
        pid: dto.pid,
        roles: roles as any,
        status: WORKER_STATUS.ACTIVE,
        maxConcurrency: dto.maxConcurrency || 10,
        activeJobsCount: 0,
        pollIntervalMs: dto.pollIntervalMs || 1000,
        startedAt: new Date(),
        lastHeartbeatAt: new Date(),
        metadata: dto.metadata || {},
        organisationId: dto.organisationId || null,
      },
      update: {
        hostname: dto.hostname,
        pid: dto.pid,
        roles: roles as any,
        status: WORKER_STATUS.ACTIVE,
        maxConcurrency: dto.maxConcurrency || 10,
        pollIntervalMs: dto.pollIntervalMs || 1000,
        lastHeartbeatAt: new Date(),
        metadata: dto.metadata || {},
      },
    });

    this.logger.log(
      `Worker registered: "${worker.workerId}" on ${worker.hostname} (PID: ${worker.pid}, Roles: ${JSON.stringify(roles)})`,
    );

    return worker as any;
  }

  /**
   * Records a worker heartbeat, updating active jobs and telemetry.
   */
  public async heartbeat(
    workerId: string,
    dto: WorkerHeartbeatDto,
  ): Promise<IWorkflowWorker> {
    const worker = await this.prisma.enterpriseWorkflowWorker.findUnique({
      where: { workerId },
    });

    if (!worker) {
      throw new NotFoundException(`Worker with ID "${workerId}" not found`);
    }

    let newStatus = worker.status;
    // Auto-stop drained worker if active jobs reach zero
    if (worker.status === WORKER_STATUS.DRAINING && dto.activeJobsCount === 0) {
      newStatus = WORKER_STATUS.STOPPED;
      this.logger.log(`Worker "${workerId}" has finished draining all jobs and is now STOPPED.`);
    }

    const updated = await this.prisma.enterpriseWorkflowWorker.update({
      where: { workerId },
      data: {
        lastHeartbeatAt: new Date(),
        activeJobsCount: dto.activeJobsCount,
        status: newStatus,
        metadata: {
          ...((worker.metadata as Record<string, any>) || {}),
          cpuUsagePct: dto.cpuUsagePct,
          memoryUsageMb: dto.memoryUsageMb,
          ...(dto.metadata || {}),
        },
      },
    });

    return updated as any;
  }

  /**
   * Updates worker status (ACTIVE, DRAINING, STOPPED, DEAD).
   */
  public async updateWorkerStatus(
    workerId: string,
    dto: UpdateWorkerStatusDto,
  ): Promise<IWorkflowWorker> {
    const worker = await this.prisma.enterpriseWorkflowWorker.findUnique({
      where: { workerId },
    });

    if (!worker) {
      throw new NotFoundException(`Worker with ID "${workerId}" not found`);
    }

    const updated = await this.prisma.enterpriseWorkflowWorker.update({
      where: { workerId },
      data: {
        status: dto.status,
      },
    });

    this.logger.log(
      `Worker "${workerId}" status transitioned from "${worker.status}" to "${dto.status}" (Reason: ${dto.reason || 'N/A'})`,
    );

    // If stopping or dead, release any held execution leases
    if (dto.status === WORKER_STATUS.STOPPED || dto.status === WORKER_STATUS.DEAD) {
      await this.releaseWorkerLeases(workerId);
    }

    return updated as any;
  }

  /**
   * Gracefully deregisters / shuts down a worker.
   */
  public async deregisterWorker(workerId: string): Promise<void> {
    await this.updateWorkerStatus(workerId, {
      status: WORKER_STATUS.STOPPED,
      reason: 'Graceful shutdown deregistration',
    });
  }

  /**
   * Scans for dead workers that haven't sent a heartbeat within threshold.
   * Marks them DEAD and releases any orphaned leases so other workers can recover executions.
   */
  public async reapDeadWorkers(heartbeatTimeoutMs = 60000): Promise<{ reapedWorkers: string[] }> {
    const cutoff = new Date(Date.now() - heartbeatTimeoutMs);

    const deadCandidates = await this.prisma.enterpriseWorkflowWorker.findMany({
      where: {
        status: { in: [WORKER_STATUS.ACTIVE, WORKER_STATUS.DRAINING] },
        lastHeartbeatAt: { lt: cutoff },
      },
    });

    const reapedWorkers: string[] = [];

    for (const worker of deadCandidates) {
      this.logger.warn(
        `Reaping dead worker "${worker.workerId}" (Last heartbeat: ${worker.lastHeartbeatAt.toISOString()})`,
      );

      await this.prisma.enterpriseWorkflowWorker.update({
        where: { id: worker.id },
        data: { status: WORKER_STATUS.DEAD },
      });

      await this.releaseWorkerLeases(worker.workerId);
      reapedWorkers.push(worker.workerId);
    }

    return { reapedWorkers };
  }

  /**
   * Releases all execution leases held by a given worker.
   */
  public async releaseWorkerLeases(workerId: string): Promise<number> {
    const deleted = await this.prisma.enterpriseWorkflowExecutionLease.deleteMany({
      where: { workerId },
    });

    if (deleted.count > 0) {
      this.logger.log(`Released ${deleted.count} execution leases held by worker "${workerId}"`);
    }

    return deleted.count;
  }

  /**
   * Lists all registered workers, optionally scoped by organization.
   */
  public async listWorkers(organisationId?: string): Promise<IWorkflowWorker[]> {
    const where: any = {};
    if (organisationId) {
      where.OR = [{ organisationId }, { organisationId: null }];
    }

    const workers = await this.prisma.enterpriseWorkflowWorker.findMany({
      where,
      orderBy: { lastHeartbeatAt: 'desc' },
    });

    return workers as any[];
  }

  /**
   * Retrieves aggregated worker cluster capacity metrics.
   */
  public async getWorkerClusterStats() {
    const workers = await this.prisma.enterpriseWorkflowWorker.findMany();

    const activeWorkers = workers.filter((w) => w.status === WORKER_STATUS.ACTIVE);
    const drainingWorkers = workers.filter((w) => w.status === WORKER_STATUS.DRAINING);
    const deadWorkers = workers.filter((w) => w.status === WORKER_STATUS.DEAD);

    const totalCapacity = activeWorkers.reduce((acc, w) => acc + w.maxConcurrency, 0);
    const activeJobs = activeWorkers.reduce((acc, w) => acc + w.activeJobsCount, 0);

    return {
      totalRegistered: workers.length,
      activeCount: activeWorkers.length,
      drainingCount: drainingWorkers.length,
      deadCount: deadWorkers.length,
      totalCapacity,
      activeJobs,
      utilizationPct: totalCapacity > 0 ? Math.round((activeJobs / totalCapacity) * 100) : 0,
    };
  }
}
