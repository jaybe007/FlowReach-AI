import { NotFoundException, BadRequestException } from '@nestjs/common';
import { EnterpriseWorkflowOutboxService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-outbox.service';
import { EnterpriseWorkflowDeadLetterService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-dead-letter.service';
import { EnterpriseWorkflowRecoveryService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-recovery.service';
import { EnterpriseWorkflowQueueService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-queue.service';
import { OUTBOX_STATUS, DEAD_LETTER_STATUS } from '@flowreach/shared';

describe('EnterpriseWorkflowOutbox & DeadLetter Services (Reliability & Forensics)', () => {
  let outboxService: EnterpriseWorkflowOutboxService;
  let deadLetterService: EnterpriseWorkflowDeadLetterService;
  let recoveryService: EnterpriseWorkflowRecoveryService;
  let queueService: EnterpriseWorkflowQueueService;

  const outboxStore = new Map<string, any>();
  const deadLettersStore = new Map<string, any>();
  const executionsStore = new Map<string, any>();
  const auditLogs: any[] = [];

  const mockPrisma: any = {
    enterpriseWorkflowOutboxEvent: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `outbox_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        outboxStore.set(id, record);
        return record;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(outboxStore.values()).filter((e) => {
          if (where.status && where.status.in && !where.status.in.includes(e.status)) return false;
          if (where.scheduledFor && where.scheduledFor.lte) {
            if (new Date(e.scheduledFor) > new Date(where.scheduledFor.lte)) return false;
          }
          if (where.organisationId && e.organisationId !== where.organisationId) return false;
          return true;
        });
      }),
      findUnique: jest.fn().mockImplementation(({ where }) => {
        return outboxStore.get(where.id) || null;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = outboxStore.get(where.id);
        if (!existing) throw new NotFoundException('Outbox event not found');
        const updated = { ...existing, ...data };
        outboxStore.set(where.id, updated);
        return updated;
      }),
      count: jest.fn().mockImplementation(({ where }) => {
        return Array.from(outboxStore.values()).filter((e) => {
          if (where.organisationId && e.organisationId !== where.organisationId) return false;
          if (where.status && e.status !== where.status) return false;
          return true;
        }).length;
      }),
    },
    enterpriseWorkflowDeadLetter: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `dlq_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        deadLettersStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return (
          Array.from(deadLettersStore.values()).find((d) => {
            if (d.organisationId !== where.organisationId) return false;
            if (where.id && d.id !== where.id) return false;
            return true;
          }) || null
        );
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(deadLettersStore.values()).filter((d) => {
          if (d.organisationId !== where.organisationId) return false;
          if (where.status && d.status !== where.status) return false;
          if (where.originalQueue && d.originalQueue !== where.originalQueue) return false;
          return true;
        });
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = deadLettersStore.get(where.id);
        if (!existing) throw new NotFoundException('Dead letter not found');
        const retryCount = data.retryCount && data.retryCount.increment
          ? (existing.retryCount || 0) + 1
          : existing.retryCount;
        const updated = { ...existing, ...data, retryCount };
        deadLettersStore.set(where.id, updated);
        return updated;
      }),
      count: jest.fn().mockImplementation(({ where }) => {
        return Array.from(deadLettersStore.values()).filter((d) => {
          if (where.organisationId && d.organisationId !== where.organisationId) return false;
          if (where.status && d.status !== where.status) return false;
          return true;
        }).length;
      }),
    },
    enterpriseWorkflowExecution: {
      findMany: jest.fn().mockImplementation(() => []),
    },
    enterpriseWorkflowAuditLog: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `audit_${Date.now()}`;
        const record = { ...data, id };
        auditLogs.push(record);
        return record;
      }),
    },
  };

  const mockConfig: any = { get: jest.fn().mockReturnValue(null) };
  const mockStateMachine: any = {
    transition: jest.fn().mockResolvedValue({}),
  };
  const mockLockManager: any = {
    isLocked: jest.fn().mockResolvedValue(false),
  };

  beforeEach(() => {
    outboxStore.clear();
    deadLettersStore.clear();
    executionsStore.clear();
    auditLogs.length = 0;

    queueService = new EnterpriseWorkflowQueueService(mockConfig, mockPrisma);
    outboxService = new EnterpriseWorkflowOutboxService(mockPrisma, queueService);
    deadLetterService = new EnterpriseWorkflowDeadLetterService(mockPrisma, queueService);
    recoveryService = new EnterpriseWorkflowRecoveryService(
      mockPrisma,
      mockStateMachine,
      mockLockManager,
      queueService,
      undefined,
      outboxService,
    );
  });

  describe('Transactional Outbox Pattern', () => {
    it('should create an outbox event atomically in PENDING status', async () => {
      const orgId = 'org-test';
      const event = await outboxService.createEvent(orgId, {
        topic: 'workflow.execution.dispatch',
        aggregateType: 'execution',
        aggregateId: 'exec_outbox_001',
        payload: { workflowId: 'wf-100', versionId: 'v-1' },
      });

      expect(event.id).toBeDefined();
      expect(event.status).toBe(OUTBOX_STATUS.PENDING);
      expect(event.topic).toBe('workflow.execution.dispatch');
      expect(outboxStore.has(event.id)).toBe(true);
    });

    it('should publish pending outbox events to queues and transition to PUBLISHED', async () => {
      const orgId = 'org-test';
      const event = await outboxService.createEvent(orgId, {
        topic: 'workflow.execution.dispatch',
        aggregateType: 'execution',
        aggregateId: 'exec_outbox_002',
        payload: { workflowId: 'wf-101', versionId: 'v-1', executionId: 'exec_outbox_002' },
      });

      const outcome = await outboxService.publishPendingEvents(50);
      expect(outcome.publishedCount).toBe(1);
      expect(outcome.failedCount).toBe(0);

      const publishedEvent = outboxStore.get(event.id);
      expect(publishedEvent.status).toBe(OUTBOX_STATUS.PUBLISHED);
      expect(publishedEvent.publishedAt).toBeDefined();

      // Check job was enqueued in execution queue
      const dequeued = queueService.dequeueExecution();
      expect(dequeued).toBeDefined();
      expect(dequeued!.data.executionId).toBe('exec_outbox_002');
    });
  });

  describe('Dead-Letter Queue (DLQ) Management', () => {
    it('should route unhandled failed jobs to persistent Dead-Letter Queue', async () => {
      const orgId = 'org-test';

      const result = await queueService.enqueueDeadLetter(
        EnterpriseWorkflowQueueService.EXECUTION_QUEUE,
        { executionId: 'exec_failed_001', organisationId: orgId },
        'Rate limit exhausted against third-party CRM API',
        'Error: Rate limit... at Adapter.call',
      );

      expect(result.status).toBe('dead_lettered');

      const deadLetters = await deadLetterService.listDeadLetters(orgId);
      expect(deadLetters.length).toBe(1);
      expect(deadLetters[0].errorMessage).toContain('Rate limit exhausted');
      expect(deadLetters[0].originalQueue).toBe(EnterpriseWorkflowQueueService.EXECUTION_QUEUE);
    });

    it('should replay a dead-lettered job to the queue and mark REPLAYED with audit trail', async () => {
      const orgId = 'org-test';

      const dl = await deadLetterService['prisma'].enterpriseWorkflowDeadLetter.create({
        data: {
          organisationId: orgId,
          executionId: 'exec_replay_001',
          originalQueue: EnterpriseWorkflowQueueService.EXECUTION_QUEUE,
          jobPayload: { executionId: 'exec_replay_001', workflowId: 'wf-1', organisationId: orgId },
          errorMessage: 'Connection reset by peer',
          status: DEAD_LETTER_STATUS.DEAD_LETTERED,
        },
      });

      const replayResult = await deadLetterService.replayDeadLetter(
        orgId,
        dl.id,
        'user-admin-01',
        { reason: 'Provider outage resolved' },
      );

      expect(replayResult.success).toBe(true);
      expect(replayResult.replayedJobId).toBeDefined();

      const updated = await deadLetterService.getDeadLetterById(orgId, dl.id);
      expect(updated.status).toBe(DEAD_LETTER_STATUS.REPLAYED);
      expect(updated.replayedByUserId).toBe('user-admin-01');

      // Verify audit trail
      expect(auditLogs.length).toBe(1);
      expect(auditLogs[0].action).toBe('dead_letter.replayed');
    });

    it('should discard a dead-letter permanently recording operator reason', async () => {
      const orgId = 'org-test';

      const dl = await deadLetterService['prisma'].enterpriseWorkflowDeadLetter.create({
        data: {
          organisationId: orgId,
          executionId: 'exec_discard_001',
          originalQueue: EnterpriseWorkflowQueueService.EXECUTION_QUEUE,
          jobPayload: { executionId: 'exec_discard_001' },
          errorMessage: 'Corrupt payload format',
          status: DEAD_LETTER_STATUS.DEAD_LETTERED,
        },
      });

      const discardResult = await deadLetterService.discardDeadLetter(
        orgId,
        dl.id,
        'user-admin-01',
        { reason: 'Invalid data format from retired external webhook' },
      );

      expect(discardResult.success).toBe(true);

      const updated = await deadLetterService.getDeadLetterById(orgId, dl.id);
      expect(updated.status).toBe(DEAD_LETTER_STATUS.DISCARDED);
      expect(updated.discardReason).toContain('Invalid data format');

      // Attempting to replay discarded record should fail
      await expect(
        deadLetterService.replayDeadLetter(orgId, dl.id, 'user-admin-01'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('Full Cluster Reconciliation Watchdog', () => {
    it('should reconcile stranded outbox events and generate consolidated report', async () => {
      const orgId = 'org-test';

      // Seed pending outbox event
      await outboxService.createEvent(orgId, {
        topic: 'workflow.execution.dispatch',
        aggregateType: 'execution',
        aggregateId: 'exec_reconcile_001',
        payload: { workflowId: 'wf-rec', executionId: 'exec_reconcile_001' },
      });

      const report = await recoveryService.runFullReconciliation(300);

      expect(report.outboxPublished).toBe(1);
      expect(report.reconciledAt).toBeDefined();
    });
  });
});
