import { EnterpriseWorkflowLockManagerService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-lock-manager.service';
import { WORKFLOW_EXECUTION_STATUS } from '@flowreach/shared';

describe('EnterpriseWorkflowLockManagerService (Distributed Leases & Fencing Tokens)', () => {
  let service: EnterpriseWorkflowLockManagerService;

  const leasesStore = new Map<string, any>();
  const executionsStore = new Map<string, any>();
  const quotasStore = new Map<string, any>();

  const mockPrisma: any = {
    enterpriseWorkflowExecutionLease: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        return leasesStore.get(where.lockKey) || null;
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `lease_${Date.now()}`;
        const record = { ...data, id };
        leasesStore.set(data.lockKey, record);
        return record;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = leasesStore.get(where.lockKey);
        if (!existing) throw new Error('Lease not found');
        const fencingToken = data.fencingToken !== undefined
          ? data.fencingToken
          : existing.fencingToken;
        const updated = { ...existing, ...data, fencingToken };
        leasesStore.set(where.lockKey, updated);
        return updated;
      }),
      delete: jest.fn().mockImplementation(({ where }) => {
        const existing = leasesStore.get(where.lockKey);
        leasesStore.delete(where.lockKey);
        return existing;
      }),
    },
    enterpriseWorkflowExecution: {
      count: jest.fn().mockImplementation(({ where }) => {
        return Array.from(executionsStore.values()).filter((e) => {
          if (e.organisationId !== where.organisationId) return false;
          if (where.status && where.status.in && !where.status.in.includes(e.status)) return false;
          return true;
        }).length;
      }),
    },
    enterpriseWorkflowQuota: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        return quotasStore.get(where.organisationId) || null;
      }),
    },
  };

  const mockConfig: any = {
    get: jest.fn().mockReturnValue(null),
  };

  beforeEach(() => {
    leasesStore.clear();
    executionsStore.clear();
    quotasStore.clear();
    service = new EnterpriseWorkflowLockManagerService(mockPrisma, mockConfig);
  });

  describe('Lease Acquisition & Fencing Tokens', () => {
    it('should acquire a distributed lease with initial monotonic fencing token', async () => {
      const lockKey = 'wf:lock:exec_001';
      const result = await service.acquireLease(lockKey, 'worker-a', 30000, 'exec_001');

      expect(result.acquired).toBe(true);
      expect(result.token).toBeDefined();
      expect(Number(result.fencingToken)).toBeGreaterThanOrEqual(1);
      expect(result.expiresAt).toBeDefined();
      expect(leasesStore.get(lockKey).workerId).toBe('worker-a');
    });

    it('should reject acquisition by a second worker when lock is actively held', async () => {
      const lockKey = 'wf:lock:exec_002';
      const worker1Result = await service.acquireLease(lockKey, 'worker-a', 30000);
      expect(worker1Result.acquired).toBe(true);

      // Worker B attempts acquisition while lease is active
      const worker2Result = await service.acquireLease(lockKey, 'worker-b', 30000);
      expect(worker2Result.acquired).toBe(false);
      expect(worker2Result.currentHolderWorkerId).toBe('worker-a');
    });

    it('should allow takeover of an expired lease by a new worker with incremented fencing token', async () => {
      const lockKey = 'wf:lock:exec_003';
      const worker1Result = await service.acquireLease(lockKey, 'worker-a', 30000);
      const initialFencingToken = Number(worker1Result.fencingToken);

      // Force lease expiration
      const lease = leasesStore.get(lockKey);
      lease.expiresAt = new Date(Date.now() - 5000); // 5 seconds expired
      leasesStore.set(lockKey, lease);

      // Worker B takes over the expired lease
      const worker2Result = await service.acquireLease(lockKey, 'worker-b', 30000);
      expect(worker2Result.acquired).toBe(true);
      expect(Number(worker2Result.fencingToken)).toBe(initialFencingToken + 1);
      expect(leasesStore.get(lockKey).workerId).toBe('worker-b');
    });

    it('should validate fencing tokens and reject stale worker mutations', async () => {
      const lockKey = 'wf:lock:exec_004';
      const worker1Result = await service.acquireLease(lockKey, 'worker-a', 30000);
      const worker1FencingToken = worker1Result.fencingToken!;

      // Validate initial token
      const isValidInitial = await service.validateFencingToken(lockKey, worker1FencingToken);
      expect(isValidInitial).toBe(true);

      // Expire and let Worker B take over
      const lease = leasesStore.get(lockKey);
      lease.expiresAt = new Date(Date.now() - 1000);
      leasesStore.set(lockKey, lease);

      await service.acquireLease(lockKey, 'worker-b', 30000);

      // Worker A wakes up and attempts validation with its stale fencing token
      const isValidStale = await service.validateFencingToken(lockKey, worker1FencingToken);
      expect(isValidStale).toBe(false); // Stale worker rejected!
    });
  });

  describe('Lease Heartbeat Renewal & Safe Release', () => {
    it('should renew an active lease when matching token is provided', async () => {
      const lockKey = 'wf:lock:exec_005';
      const acq = await service.acquireLease(lockKey, 'worker-a', 10000);

      const renewed = await service.renewLease(lockKey, acq.token!, 30000);
      expect(renewed).toBe(true);
    });

    it('should reject release when token mismatches', async () => {
      const lockKey = 'wf:lock:exec_006';
      await service.acquireLease(lockKey, 'worker-a', 30000);

      const released = await service.releaseLease(lockKey, 'invalid-token-uuid');
      expect(released).toBe(false);
      expect(leasesStore.has(lockKey)).toBe(true);
    });

    it('should successfully release lease when token matches', async () => {
      const lockKey = 'wf:lock:exec_007';
      const acq = await service.acquireLease(lockKey, 'worker-a', 30000);

      const released = await service.releaseLease(lockKey, acq.token!);
      expect(released).toBe(true);
      expect(leasesStore.has(lockKey)).toBe(false);
    });
  });

  describe('Tenant Concurrency Governance', () => {
    it('should allow execution when under quota limit and deny when limit is reached', async () => {
      const orgId = 'org-tenant-limited';
      quotasStore.set(orgId, { organisationId: orgId, maxConcurrentRuns: 2 });

      // Run 1 active
      executionsStore.set('e1', { organisationId: orgId, status: WORKFLOW_EXECUTION_STATUS.RUNNING });
      const check1 = await service.checkTenantConcurrency(orgId);
      expect(check1.allowed).toBe(true);
      expect(check1.activeRuns).toBe(1);

      // Run 2 active
      executionsStore.set('e2', { organisationId: orgId, status: WORKFLOW_EXECUTION_STATUS.QUEUED });
      const check2 = await service.checkTenantConcurrency(orgId);
      expect(check2.allowed).toBe(false); // At limit (2/2)
      expect(check2.activeRuns).toBe(2);
      expect(check2.limit).toBe(2);
    });
  });
});
