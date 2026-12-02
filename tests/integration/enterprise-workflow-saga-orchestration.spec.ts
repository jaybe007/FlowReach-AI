import { NotFoundException } from '@nestjs/common';
import { EnterpriseWorkflowSagaService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-saga.service';
import {
  SAGA_STATUS,
  SAGA_COMPENSATION_STRATEGY,
  WORKFLOW_COMPENSATION_STATUS,
} from '@flowreach/shared';

describe('EnterpriseWorkflowSagaService (Saga Orchestration & Compensation)', () => {
  let sagaService: EnterpriseWorkflowSagaService;

  const sagasStore = new Map<string, any>();
  const executionsStore = new Map<string, any>();
  const compensationsStore = new Map<string, any>();
  const auditLogs: any[] = [];

  const mockAdapterRegistry: any = {
    getAllAdapters: jest.fn().mockReturnValue([
      {
        getMetadata: () => ({
          actions: [
            { actionId: 'charge_card', compensationHandler: 'refund_charge' },
            { actionId: 'allocate_inventory', compensationHandler: 'release_inventory' },
            { actionId: 'create_crm_deal', compensationHandler: 'delete_crm_deal' },
            { actionId: 'send_physical_goods', compensationHandler: 'recall_delivery' },
          ],
        }),
        compensateAction: jest.fn().mockImplementation(async (handler, payload, context) => {
          if (handler === 'refund_charge') return { success: true };
          if (handler === 'release_inventory') return { success: true };
          if (handler === 'delete_crm_deal') return { success: true };
          if (handler === 'recall_delivery') {
            return { success: false, error: 'Package already in transit with courier' };
          }
          return { success: true };
        }),
      },
    ]),
  };

  const mockStateMachine: any = {
    canTransition: jest.fn().mockReturnValue(true),
    transition: jest.fn().mockImplementation((execId, toState) => {
      const exec = executionsStore.get(execId);
      if (exec) exec.status = toState;
      return exec;
    }),
  };

  const mockPrisma: any = {
    enterpriseWorkflowSagaInstance: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `saga_pk_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        sagasStore.set(data.sagaId, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return (
          Array.from(sagasStore.values()).find((s) => {
            if (s.organisationId !== where.organisationId) return false;
            if (where.OR) {
              return where.OR.some(
                (cond: any) =>
                  (cond.sagaId && s.sagaId === cond.sagaId) ||
                  (cond.executionId && s.executionId === cond.executionId),
              );
            }
            if (where.sagaId && s.sagaId === where.sagaId) return true;
            return false;
          }) || null
        );
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(sagasStore.values()).filter((s) => {
          if (s.organisationId !== where.organisationId) return false;
          if (where.status && s.status !== where.status) return false;
          return true;
        });
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const saga = Array.from(sagasStore.values()).find((s) => s.id === where.id);
        if (!saga) throw new NotFoundException('Saga not found');
        const updated = { ...saga, ...data, updatedAt: new Date() };
        sagasStore.set(saga.sagaId, updated);
        return updated;
      }),
    },
    enterpriseWorkflowExecution: {
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return (
          Array.from(executionsStore.values()).find((e) => {
            if (e.organisationId !== where.organisationId) return false;
            if (where.OR) {
              return where.OR.some((cond: any) => cond.id && e.id === cond.id);
            }
            if (where.id && e.id === where.id) return true;
            return false;
          }) || null
        );
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const exec = executionsStore.get(where.id);
        if (!exec) throw new NotFoundException('Execution not found');
        const updated = { ...exec, ...data };
        executionsStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowCompensationAction: {
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(compensationsStore.values())
          .filter((c) => {
            if (c.executionId !== where.executionId) return false;
            if (where.status && where.status.in && !where.status.in.includes(c.status)) return false;
            return true;
          })
          .sort((a, b) => b.order - a.order); // LIFO order
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const comp = compensationsStore.get(where.id);
        if (!comp) throw new NotFoundException('Compensation action not found');
        const updated = { ...comp, ...data };
        compensationsStore.set(where.id, updated);
        return updated;
      }),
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

  beforeEach(() => {
    sagasStore.clear();
    executionsStore.clear();
    compensationsStore.clear();
    auditLogs.length = 0;

    sagaService = new EnterpriseWorkflowSagaService(
      mockPrisma,
      mockAdapterRegistry,
      mockStateMachine,
    );
  });

  describe('Saga Initialization & Strategy', () => {
    it('should initialize a Saga instance in PENDING status with sequential strategy', async () => {
      const orgId = 'org-test';
      const execId = 'exec-saga-001';

      const saga = await sagaService.createSaga(
        execId,
        orgId,
        SAGA_COMPENSATION_STRATEGY.BACKWARD_SEQUENTIAL,
        3,
      );

      expect(saga.sagaId).toContain('saga_exec-saga-001_');
      expect(saga.status).toBe(SAGA_STATUS.PENDING);
      expect(saga.compensationStrategy).toBe(SAGA_COMPENSATION_STRATEGY.BACKWARD_SEQUENTIAL);
      expect(saga.totalSteps).toBe(3);
    });
  });

  describe('Sequential Rollback (BACKWARD_SEQUENTIAL)', () => {
    it('should execute registered compensations in reverse LIFO order and mark COMPENSATED', async () => {
      const orgId = 'org-test';
      const execId = 'exec-seq-002';

      executionsStore.set(execId, {
        id: execId,
        organisationId: orgId,
        status: 'running',
        contextData: {},
      });

      // Register step 1: charge_card (order 1)
      compensationsStore.set('c1', {
        id: 'c1',
        executionId: execId,
        nodeKey: 'step_charge',
        compensationHandler: 'refund_charge',
        payload: { amount: 250 },
        isCompensatable: true,
        status: WORKFLOW_COMPENSATION_STATUS.REGISTERED,
        order: 1,
      });

      // Register step 2: allocate_inventory (order 2)
      compensationsStore.set('c2', {
        id: 'c2',
        executionId: execId,
        nodeKey: 'step_inventory',
        compensationHandler: 'release_inventory',
        payload: { sku: 'SKU-001', qty: 2 },
        isCompensatable: true,
        status: WORKFLOW_COMPENSATION_STATUS.REGISTERED,
        order: 2,
      });

      const result = await sagaService.executeSagaRollback(execId, orgId, {
        reason: 'Payment gateway fraud alert downstream',
        strategy: SAGA_COMPENSATION_STRATEGY.BACKWARD_SEQUENTIAL,
      });

      expect(result.status).toBe(SAGA_STATUS.COMPENSATED);
      expect(result.totalCompensations).toBe(2);
      expect(result.executedCount).toBe(2);
      expect(result.failedCount).toBe(0);
      expect(result.requiresIntervention).toBe(false);

      // Verify execution status was updated to compensated
      expect(executionsStore.get(execId).status).toBe('compensated');
    });
  });

  describe('Parallel Rollback (PARALLEL)', () => {
    it('should execute independent compensations concurrently under PARALLEL strategy', async () => {
      const orgId = 'org-test';
      const execId = 'exec-par-003';

      executionsStore.set(execId, {
        id: execId,
        organisationId: orgId,
        status: 'running',
      });

      compensationsStore.set('cp1', {
        id: 'cp1',
        executionId: execId,
        nodeKey: 'crm_step',
        compensationHandler: 'delete_crm_deal',
        payload: { dealId: 'deal_99' },
        isCompensatable: true,
        status: WORKFLOW_COMPENSATION_STATUS.REGISTERED,
        order: 1,
      });

      compensationsStore.set('cp2', {
        id: 'cp2',
        executionId: execId,
        nodeKey: 'inv_step',
        compensationHandler: 'release_inventory',
        payload: { sku: 'ITEM-88' },
        isCompensatable: true,
        status: WORKFLOW_COMPENSATION_STATUS.REGISTERED,
        order: 2,
      });

      const result = await sagaService.executeSagaRollback(execId, orgId, {
        strategy: SAGA_COMPENSATION_STRATEGY.PARALLEL,
      });

      expect(result.status).toBe(SAGA_STATUS.COMPENSATED);
      expect(result.executedCount).toBe(2);
    });
  });

  describe('Irreversible Actions & Manual Intervention', () => {
    it('should halt and transition Saga to REQUIRES_INTERVENTION when an action is irreversible', async () => {
      const orgId = 'org-test';
      const execId = 'exec-irrev-004';

      executionsStore.set(execId, {
        id: execId,
        organisationId: orgId,
        status: 'running',
      });

      // Irreversible action (e.g. physical shipping handed off to carrier)
      compensationsStore.set('c_irrev', {
        id: 'c_irrev',
        executionId: execId,
        nodeKey: 'ship_goods_node',
        compensationHandler: 'recall_physical_shipment',
        payload: { trackingNumber: 'TRK-12345' },
        isCompensatable: false, // Explicitly non-compensatable
        status: WORKFLOW_COMPENSATION_STATUS.REGISTERED,
        order: 1,
      });

      const result = await sagaService.executeSagaRollback(execId, orgId, {
        reason: 'Customer cancelled order after dispatch',
      });

      expect(result.status).toBe(SAGA_STATUS.REQUIRES_INTERVENTION);
      expect(result.requiresIntervention).toBe(true);
      expect(executionsStore.get(execId).status).toBe('requires_intervention');
    });

    it('should allow authorized operator to resolve a manual intervention state with audit trail', async () => {
      const orgId = 'org-test';
      const execId = 'exec-resolve-005';

      executionsStore.set(execId, { id: execId, organisationId: orgId, status: 'requires_intervention' });

      const saga = await sagaService.createSaga(execId, orgId);
      // Force to REQUIRES_INTERVENTION
      sagasStore.set(saga.sagaId, {
        ...saga,
        status: SAGA_STATUS.REQUIRES_INTERVENTION,
      });

      const resolved = await sagaService.resolveManualIntervention(
        saga.sagaId,
        orgId,
        'user-ops-lead-01',
        'Customer agreed to accept delivery with 20% courtesy credit issued manually in CRM',
        SAGA_STATUS.COMPENSATED,
      );

      expect(resolved.status).toBe(SAGA_STATUS.COMPENSATED);
      expect(resolved.manualInterventionNote).toContain('user-ops-lead-01');

      // Verify audit trail
      expect(auditLogs.length).toBe(1);
      expect(auditLogs[0].action).toBe('saga.intervention_resolved');
      expect(auditLogs[0].actorUserId).toBe('user-ops-lead-01');
    });
  });
});
