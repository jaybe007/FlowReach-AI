import { NotFoundException } from '@nestjs/common';
import { EnterpriseWorkflowWorkerService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-worker.service';
import { WORKER_STATUS, WORKER_ROLE } from '@flowreach/shared';

describe('EnterpriseWorkflowWorkerService (Distributed Multi-Worker Orchestration)', () => {
  let service: EnterpriseWorkflowWorkerService;

  const workersStore = new Map<string, any>();
  const leasesStore = new Map<string, any>();

  const mockPrisma: any = {
    enterpriseWorkflowWorker: {
      upsert: jest.fn().mockImplementation(({ where, create, update }) => {
        const existing = workersStore.get(where.workerId);
        if (existing) {
          const updated = { ...existing, ...update, updatedAt: new Date() };
          workersStore.set(where.workerId, updated);
          return updated;
        }
        const id = `worker_pk_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...create, id, createdAt: new Date() };
        workersStore.set(where.workerId, record);
        return record;
      }),
      findUnique: jest.fn().mockImplementation(({ where }) => {
        return workersStore.get(where.workerId) || null;
      }),
      findMany: jest.fn().mockImplementation(({ where } = {}) => {
        return Array.from(workersStore.values()).filter((w) => {
          if (!where) return true;
          if (where.status && where.status.in && !where.status.in.includes(w.status)) return false;
          if (where.lastHeartbeatAt && where.lastHeartbeatAt.lt) {
            if (new Date(w.lastHeartbeatAt) >= new Date(where.lastHeartbeatAt.lt)) return false;
          }
          if (where.organisationId && w.organisationId !== where.organisationId && w.organisationId !== null) {
            return false;
          }
          return true;
        });
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        let existing: any = null;
        if (where.workerId) existing = workersStore.get(where.workerId);
        if (where.id) {
          existing = Array.from(workersStore.values()).find((w) => w.id === where.id);
        }
        if (!existing) throw new NotFoundException('Worker not found');
        const updated = { ...existing, ...data };
        workersStore.set(existing.workerId, updated);
        return updated;
      }),
    },
    enterpriseWorkflowExecutionLease: {
      deleteMany: jest.fn().mockImplementation(({ where }) => {
        let count = 0;
        for (const [key, lease] of leasesStore.entries()) {
          if (lease.workerId === where.workerId) {
            leasesStore.delete(key);
            count++;
          }
        }
        return { count };
      }),
    },
  };

  beforeEach(() => {
    workersStore.clear();
    leasesStore.clear();
    service = new EnterpriseWorkflowWorkerService(mockPrisma);
  });

  describe('Worker Registration & Clustering', () => {
    it('should register a new distributed worker process with roles and capacity', async () => {
      const worker = await service.registerWorker({
        workerId: 'worker-orch-01',
        hostname: 'node-compute-01.infra',
        pid: 14200,
        roles: [WORKER_ROLE.ORCHESTRATOR, WORKER_ROLE.EXECUTOR],
        maxConcurrency: 15,
        pollIntervalMs: 500,
      });

      expect(worker.workerId).toBe('worker-orch-01');
      expect(worker.hostname).toBe('node-compute-01.infra');
      expect(worker.status).toBe(WORKER_STATUS.ACTIVE);
      expect(worker.maxConcurrency).toBe(15);
      expect(worker.roles).toContain(WORKER_ROLE.ORCHESTRATOR);
    });

    it('should update registration and heartbeat on worker restart', async () => {
      await service.registerWorker({
        workerId: 'worker-exec-02',
        hostname: 'node-compute-02',
        pid: 101,
        maxConcurrency: 5,
      });

      // Restart with new PID and concurrency
      const restarted = await service.registerWorker({
        workerId: 'worker-exec-02',
        hostname: 'node-compute-02',
        pid: 202,
        maxConcurrency: 20,
      });

      expect(restarted.pid).toBe(202);
      expect(restarted.maxConcurrency).toBe(20);
      expect(restarted.status).toBe(WORKER_STATUS.ACTIVE);
    });
  });

  describe('Worker Heartbeat & Load Telemetry', () => {
    it('should update heartbeat timestamp, active jobs and telemetry', async () => {
      await service.registerWorker({
        workerId: 'worker-mon-01',
        hostname: 'node-03',
        pid: 303,
      });

      const updated = await service.heartbeat('worker-mon-01', {
        activeJobsCount: 4,
        cpuUsagePct: 22.5,
        memoryUsageMb: 512,
      });

      expect(updated.activeJobsCount).toBe(4);
      expect((updated.metadata as any)?.cpuUsagePct).toBe(22.5);
      expect((updated.metadata as any)?.memoryUsageMb).toBe(512);
    });

    it('should throw NotFoundException for unknown worker heartbeat', async () => {
      await expect(
        service.heartbeat('unknown-worker', { activeJobsCount: 0 }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('Graceful Draining & Deregistration', () => {
    it('should transition worker to DRAINING and then auto-stop when active jobs drop to zero', async () => {
      await service.registerWorker({
        workerId: 'worker-drain-01',
        hostname: 'node-drain',
        pid: 404,
      });

      // Set to DRAINING
      const draining = await service.updateWorkerStatus('worker-drain-01', {
        status: WORKER_STATUS.DRAINING,
        reason: 'Host maintenance reboot scheduled',
      });
      expect(draining.status).toBe(WORKER_STATUS.DRAINING);

      // Heartbeat with 2 jobs remaining
      const midDrain = await service.heartbeat('worker-drain-01', { activeJobsCount: 2 });
      expect(midDrain.status).toBe(WORKER_STATUS.DRAINING);

      // Heartbeat with 0 jobs remaining -> auto-stop
      const stopped = await service.heartbeat('worker-drain-01', { activeJobsCount: 0 });
      expect(stopped.status).toBe(WORKER_STATUS.STOPPED);
    });

    it('should release held execution leases on worker stop', async () => {
      await service.registerWorker({
        workerId: 'worker-lease-holder',
        hostname: 'node-05',
        pid: 505,
      });

      // Register two leases
      leasesStore.set('wf:lock:exec_1', { workerId: 'worker-lease-holder' });
      leasesStore.set('wf:lock:exec_2', { workerId: 'worker-lease-holder' });
      expect(leasesStore.size).toBe(2);

      await service.deregisterWorker('worker-lease-holder');

      expect(leasesStore.size).toBe(0); // all leases released
    });
  });

  describe('Dead Worker Reaping & Cluster Metrics', () => {
    it('should identify dead workers with expired heartbeats and release their leases', async () => {
      // 1. Alive worker
      await service.registerWorker({
        workerId: 'alive-worker',
        hostname: 'node-alive',
        pid: 601,
      });

      // 2. Dead worker (heartbeat 2 hours ago)
      const deadWorkerRecord = await service.registerWorker({
        workerId: 'dead-worker',
        hostname: 'node-dead',
        pid: 602,
      });
      deadWorkerRecord.lastHeartbeatAt = new Date(Date.now() - 7200 * 1000);
      workersStore.set('dead-worker', deadWorkerRecord);

      leasesStore.set('wf:lock:abandoned_run', { workerId: 'dead-worker' });

      // Run reaper with 60-second threshold
      const reapResult = await service.reapDeadWorkers(60000);

      expect(reapResult.reapedWorkers).toContain('dead-worker');
      expect(reapResult.reapedWorkers).not.toContain('alive-worker');
      expect(workersStore.get('dead-worker').status).toBe(WORKER_STATUS.DEAD);
      expect(leasesStore.has('wf:lock:abandoned_run')).toBe(false);
    });

    it('should compute cluster total capacity and job utilization metrics', async () => {
      await service.registerWorker({
        workerId: 'worker-stat-1',
        hostname: 'host1',
        pid: 1,
        maxConcurrency: 10,
      });
      await service.heartbeat('worker-stat-1', { activeJobsCount: 6 });

      await service.registerWorker({
        workerId: 'worker-stat-2',
        hostname: 'host2',
        pid: 2,
        maxConcurrency: 10,
      });
      await service.heartbeat('worker-stat-2', { activeJobsCount: 4 });

      const stats = await service.getWorkerClusterStats();
      expect(stats.activeCount).toBe(2);
      expect(stats.totalCapacity).toBe(20);
      expect(stats.activeJobs).toBe(10);
      expect(stats.utilizationPct).toBe(50); // 10 / 20 = 50%
    });
  });
});
