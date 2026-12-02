/**
 * FLOWREACH AI — PHASE 21, STAGE 4
 * Enterprise Workflow Trigger & Event Engine Subsystem Test Suite
 * Product of Cloud Current International Limited
 */

import * as crypto from 'crypto';
import {
  WORKFLOW_TRIGGER_TYPE,
  ENTERPRISE_WORKFLOW_STATUS,
  ENTERPRISE_WORKFLOW_DEPARTMENT,
  ENTERPRISE_WORKFLOW_CATEGORY,
} from '@flowreach/shared';

import { EnterpriseWorkflowWebhookService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-webhook.service';
import { EnterpriseWorkflowScheduleService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-schedule.service';
import { EnterpriseWorkflowEventBusService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-event-bus.service';
import { EnterpriseWorkflowDebounceService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-debounce.service';
import { EnterpriseWorkflowTriggerService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-trigger.service';

describe('Phase 21 Stage 4: Enterprise Workflow Trigger & Event Engine Subsystem', () => {
  const TENANT_ALPHA = 'org-tenant-alpha-001';
  const TENANT_BETA = 'org-tenant-beta-002';

  const USER_ALPHA = 'user-alpha-lead-01';
  const USER_BETA = 'user-beta-intruder-02';

  let webhookService: EnterpriseWorkflowWebhookService;
  let scheduleService: EnterpriseWorkflowScheduleService;
  let eventBus: EnterpriseWorkflowEventBusService;
  let debounceService: EnterpriseWorkflowDebounceService;
  let triggerService: EnterpriseWorkflowTriggerService;

  // In-memory mock database store for multi-tenant trigger testing
  let workflowsStore: Map<string, any>;
  let versionsStore: Map<string, any>;
  let triggersStore: Map<string, any>;
  let schedulesStore: Map<string, any>;
  let executionsStore: Map<string, any>;
  let auditLogsStore: any[];

  let mockPrisma: any;

  beforeEach(() => {
    workflowsStore = new Map();
    versionsStore = new Map();
    triggersStore = new Map();
    schedulesStore = new Map();
    executionsStore = new Map();
    auditLogsStore = [];

    mockPrisma = {
      $transaction: jest.fn(async (cb) => cb(mockPrisma)),
      enterpriseWorkflow: {
        findFirst: jest.fn().mockImplementation(({ where }) => {
          for (const wf of workflowsStore.values()) {
            if (where.id && wf.id !== where.id) continue;
            if (where.organisationId && wf.organisationId !== where.organisationId) continue;
            if (where.status && wf.status !== where.status) continue;
            return Promise.resolve(wf);
          }
          return Promise.resolve(null);
        }),
      },
      enterpriseWorkflowVersion: {
        findFirst: jest.fn().mockImplementation(({ where }) => {
          for (const v of versionsStore.values()) {
            if (where.workflowId && v.workflowId !== where.workflowId) continue;
            if (where.organisationId && v.organisationId !== where.organisationId) continue;
            if (where.version && v.version !== where.version) continue;
            if (where.isPublished !== undefined && v.isPublished !== where.isPublished) continue;
            return Promise.resolve(v);
          }
          return Promise.resolve(null);
        }),
      },
      enterpriseWorkflowTrigger: {
        create: jest.fn().mockImplementation(({ data }) => {
          const id = data.id || `trig-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          const record = { id, createdAt: new Date(), ...data };
          triggersStore.set(id, record);
          return Promise.resolve(record);
        }),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          for (const t of triggersStore.values()) {
            if (where.id && t.id !== where.id) continue;
            if (where.workflowId && t.workflowId !== where.workflowId) continue;
            if (where.organisationId && t.organisationId !== where.organisationId) continue;
            return Promise.resolve(t);
          }
          return Promise.resolve(null);
        }),
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.webhookToken) {
            for (const t of triggersStore.values()) {
              if (t.webhookToken === where.webhookToken) {
                const wf = workflowsStore.get(t.workflowId);
                return Promise.resolve({ ...t, workflow: wf });
              }
            }
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockImplementation(({ where }) => {
          const list = Array.from(triggersStore.values()).filter((t) => {
            if (where.workflowId && t.workflowId !== where.workflowId) return false;
            if (where.organisationId && t.organisationId !== where.organisationId) return false;
            if (where.eventName && t.eventName !== where.eventName) return false;
            if (where.triggerType && t.triggerType !== where.triggerType) return false;
            if (where.isActive !== undefined && t.isActive !== where.isActive) return false;
            return true;
          });
          return Promise.resolve(
            list.map((t) => ({ ...t, workflow: workflowsStore.get(t.workflowId) })),
          );
        }),
        update: jest.fn().mockImplementation(({ where, data }) => {
          const t = triggersStore.get(where.id);
          if (!t) return Promise.reject(new Error('Trigger not found'));
          const updated = { ...t, ...data };
          triggersStore.set(where.id, updated);
          return Promise.resolve(updated);
        }),
        delete: jest.fn().mockImplementation(({ where }) => {
          triggersStore.delete(where.id);
          return Promise.resolve({ id: where.id });
        }),
      },
      enterpriseWorkflowSchedule: {
        create: jest.fn().mockImplementation(({ data }) => {
          const id = data.id || `sched-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          const record = { id, createdAt: new Date(), ...data };
          schedulesStore.set(id, record);
          return Promise.resolve(record);
        }),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          for (const s of schedulesStore.values()) {
            if (where.id && s.id !== where.id) continue;
            if (where.workflowId && s.workflowId !== where.workflowId) continue;
            if (where.organisationId && s.organisationId !== where.organisationId) continue;
            return Promise.resolve(s);
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockImplementation(({ where, take }) => {
          let list = Array.from(schedulesStore.values()).filter((s) => {
            if (where.workflowId && s.workflowId !== where.workflowId) return false;
            if (where.organisationId && s.organisationId !== where.organisationId) return false;
            if (where.isActive !== undefined && s.isActive !== where.isActive) return false;
            if (where.nextRunAt && where.nextRunAt.lte && s.nextRunAt > where.nextRunAt.lte) return false;
            return true;
          });
          if (take) list = list.slice(0, take);
          return Promise.resolve(
            list.map((s) => ({ ...s, workflow: workflowsStore.get(s.workflowId) })),
          );
        }),
        update: jest.fn().mockImplementation(({ where, data }) => {
          const s = schedulesStore.get(where.id);
          if (!s) return Promise.reject(new Error('Schedule not found'));
          const updated = { ...s, ...data };
          schedulesStore.set(where.id, updated);
          return Promise.resolve(updated);
        }),
        delete: jest.fn().mockImplementation(({ where }) => {
          schedulesStore.delete(where.id);
          return Promise.resolve({ id: where.id });
        }),
      },
      enterpriseWorkflowExecution: {
        create: jest.fn().mockImplementation(({ data }) => {
          const id = data.id || `exec-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          const record = { id, createdAt: new Date(), ...data };
          executionsStore.set(id, record);
          return Promise.resolve(record);
        }),
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.idempotencyKey) {
            for (const ex of executionsStore.values()) {
              if (ex.idempotencyKey === where.idempotencyKey) return Promise.resolve(ex);
            }
          }
          return Promise.resolve(null);
        }),
      },
      enterpriseWorkflowAuditLog: {
        create: jest.fn().mockImplementation(({ data }) => {
          const record = { id: `audit-${Date.now()}`, timestamp: new Date(), ...data };
          auditLogsStore.push(record);
          return Promise.resolve(record);
        }),
      },
    };

    webhookService = new EnterpriseWorkflowWebhookService(mockPrisma);
    scheduleService = new EnterpriseWorkflowScheduleService(mockPrisma);
    debounceService = new EnterpriseWorkflowDebounceService();
    eventBus = new EnterpriseWorkflowEventBusService(mockPrisma, debounceService);
    triggerService = new EnterpriseWorkflowTriggerService(
      mockPrisma,
      webhookService,
      scheduleService,
      eventBus,
      debounceService,
    );

    // Seed Active Workflow with Published Version 1 in Tenant Alpha
    const alphaWorkflow = {
      id: 'wf-alpha-001',
      organisationId: TENANT_ALPHA,
      name: 'Alpha Deal Won Pipeline',
      status: 'active',
      activeVersion: 1,
      department: 'sales',
      category: 'general',
      createdById: USER_ALPHA,
    };
    workflowsStore.set(alphaWorkflow.id, alphaWorkflow);

    versionsStore.set('ver-alpha-001', {
      id: 'ver-alpha-001',
      workflowId: alphaWorkflow.id,
      organisationId: TENANT_ALPHA,
      version: 1,
      isPublished: true,
      definitionHash: 'hash-alpha-v1',
      nodes: [
        { nodeKey: 'trigger_start', nodeType: 'trigger', label: 'Start' },
        { nodeKey: 'end_done', nodeType: 'end', label: 'Done' },
      ],
      edges: [
        { edgeKey: 'e1', sourceNodeKey: 'trigger_start', targetNodeKey: 'end_done' },
      ],
    });

    // Seed Active Workflow in Tenant Beta
    const betaWorkflow = {
      id: 'wf-beta-002',
      organisationId: TENANT_BETA,
      name: 'Beta Finance Invoicing',
      status: 'active',
      activeVersion: 1,
      department: 'finance',
      category: 'approval',
      createdById: USER_BETA,
    };
    workflowsStore.set(betaWorkflow.id, betaWorkflow);

    versionsStore.set('ver-beta-002', {
      id: 'ver-beta-002',
      workflowId: betaWorkflow.id,
      organisationId: TENANT_BETA,
      version: 1,
      isPublished: true,
      definitionHash: 'hash-beta-v1',
      nodes: [
        { nodeKey: 'trigger_start', nodeType: 'trigger', label: 'Start' },
        { nodeKey: 'end_done', nodeType: 'end', label: 'Done' },
      ],
      edges: [],
    });
  });

  afterEach(() => {
    debounceService.onModuleDestroy();
  });

  // ============================================================================
  // TEST SUITE 1: TRIGGER DEFINITION CRUD & CREDENTIAL GENERATION
  // ============================================================================
  describe('1. Trigger Definition CRUD & Webhook Credentials', () => {
    it('should create domain_event trigger with filter expression', async () => {
      const trigger = await triggerService.createTrigger(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          triggerType: WORKFLOW_TRIGGER_TYPE.DOMAIN_EVENT,
          eventName: 'crm.deal.won',
          filterExpression: 'payload.amount >= 50000',
          debounceWindowMs: 500,
        },
      );

      expect(trigger.id).toBeDefined();
      expect(trigger.triggerType).toBe('domain_event');
      expect(trigger.eventName).toBe('crm.deal.won');
      expect(trigger.filterExpression).toBe('payload.amount >= 50000');
      expect(trigger.debounceWindowMs).toBe(500);
      expect(trigger.isActive).toBe(true);
    });

    it('should automatically provision high-entropy webhookToken and HMAC secret for webhook triggers', async () => {
      const trigger = await triggerService.createTrigger(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          triggerType: WORKFLOW_TRIGGER_TYPE.WEBHOOK,
        },
      );

      expect(trigger.webhookToken).toBeDefined();
      expect(trigger.webhookToken).toMatch(/^whk_[a-f0-9]{48}$/);
      expect(trigger.webhookSecret).toBeDefined();
      expect(trigger.webhookSecret).toMatch(/^whsec_[a-f0-9]{64}$/);
    });

    it('should update trigger active state and delete trigger', async () => {
      const trigger = await triggerService.createTrigger(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          triggerType: WORKFLOW_TRIGGER_TYPE.DOMAIN_EVENT,
          eventName: 'support.ticket.created',
        },
      );

      const updated = await triggerService.updateTrigger(
        TENANT_ALPHA,
        'wf-alpha-001',
        trigger.id,
        USER_ALPHA,
        { isActive: false },
      );
      expect(updated.isActive).toBe(false);

      const del = await triggerService.deleteTrigger(
        TENANT_ALPHA,
        'wf-alpha-001',
        trigger.id,
        USER_ALPHA,
      );
      expect(del.success).toBe(true);
    });
  });

  // ============================================================================
  // TEST SUITE 2: SCHEDULE ENGINE & CRON EVALUATION
  // ============================================================================
  describe('2. Schedule Engine & Cron Evaluation', () => {
    it('should validate cron expressions and calculate next execution timestamp', () => {
      expect(scheduleService.validateCronExpression('0 9 * * 1-5')).toBe(true);
      expect(scheduleService.validateCronExpression('*/15 * * * *')).toBe(true);
      expect(scheduleService.validateCronExpression('invalid cron')).toBe(false);

      const fromDate = new Date('2026-11-25T08:30:00.000Z');
      const nextRun = scheduleService.calculateNextRun('0 9 * * *', 'UTC', fromDate);

      expect(nextRun.getUTCHours()).toBe(9);
      expect(nextRun.getUTCMinutes()).toBe(0);
      expect(nextRun.getTime()).toBeGreaterThan(fromDate.getTime());
    });

    it('should create schedule and process due schedules', async () => {
      const schedule = await triggerService.createSchedule(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          cronExpression: '0 9 * * *',
          timezone: 'America/New_York',
        },
      );

      expect(schedule.id).toBeDefined();
      expect(schedule.nextRunAt).toBeDefined();

      // Simulate schedule being due
      schedulesStore.set(schedule.id, {
        ...schedule,
        nextRunAt: new Date(Date.now() - 10000), // 10s in the past
      });

      const dispatchSpy = jest.fn().mockResolvedValue(true);
      const processedCount = await scheduleService.processDueSchedules(dispatchSpy, new Date());

      expect(processedCount).toBe(1);
      expect(dispatchSpy).toHaveBeenCalled();

      // Verify nextRunAt updated into the future
      const updatedSchedule = schedulesStore.get(schedule.id);
      expect(updatedSchedule.nextRunAt.getTime()).toBeGreaterThan(Date.now());
    });
  });

  // ============================================================================
  // TEST SUITE 3: DOMAIN EVENT BUS & SANDBOXED FILTER EVALUATION
  // ============================================================================
  describe('3. Domain Event Bus & Filter Evaluation', () => {
    it('should evaluate comparison filter expressions safely without eval()', () => {
      expect(
        eventBus.evaluateFilterExpression('deal.amount > 50000', { deal: { amount: 75000 } }),
      ).toBe(true);

      expect(
        eventBus.evaluateFilterExpression('deal.amount > 50000', { deal: { amount: 25000 } }),
      ).toBe(false);

      expect(
        eventBus.evaluateFilterExpression('customer.tier === "enterprise"', {
          customer: { tier: 'enterprise' },
        }),
      ).toBe(true);

      expect(
        eventBus.evaluateFilterExpression('status !== "closed"', { status: 'open' }),
      ).toBe(true);

      expect(
        eventBus.evaluateFilterExpression(null, { any: 'data' }),
      ).toBe(true); // Empty filter = always true
    });

    it('should dispatch execution when published domain event matches trigger and filter', async () => {
      await triggerService.createTrigger(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          triggerType: WORKFLOW_TRIGGER_TYPE.DOMAIN_EVENT,
          eventName: 'crm.deal.won',
          filterExpression: 'amount >= 50000',
        },
      );

      // Publish event meeting filter
      const triggered = await triggerService.publishDomainEvent(
        TENANT_ALPHA,
        'crm.deal.won',
        { dealId: 'deal-999', amount: 80000 },
      );
      expect(triggered).toBe(1);

      // Verify execution created in pending status
      expect(executionsStore.size).toBe(1);
      const execution = Array.from(executionsStore.values())[0];
      expect(execution.workflowId).toBe('wf-alpha-001');
      expect(execution.status).toBe('pending');
      expect(execution.triggerType).toBe('domain_event');
      expect((execution.triggerPayload as any).amount).toBe(80000);

      // Publish event NOT meeting filter
      const notTriggered = await triggerService.publishDomainEvent(
        TENANT_ALPHA,
        'crm.deal.won',
        { dealId: 'deal-001', amount: 10000 },
      );
      expect(notTriggered).toBe(0);
      expect(executionsStore.size).toBe(1); // No new execution created
    });
  });

  // ============================================================================
  // TEST SUITE 4: PUBLIC WEBHOOK INGESTION & HMAC VERIFICATION
  // ============================================================================
  describe('4. Public Webhook Ingestion & HMAC Verification', () => {
    it('should successfully ingest webhook with valid HMAC-SHA256 signature', async () => {
      const trigger = await triggerService.createTrigger(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          triggerType: WORKFLOW_TRIGGER_TYPE.WEBHOOK,
        },
      );

      const payload = { customerId: 'cust-100', event: 'subscription.created' };
      const rawBody = JSON.stringify(payload);

      // Generate valid HMAC signature
      const validHmac = crypto
        .createHmac('sha256', trigger.webhookSecret!)
        .update(Buffer.from(rawBody))
        .digest('hex');

      const response = await triggerService.ingestWebhook(
        trigger.webhookToken!,
        payload,
        rawBody,
        `sha256=${validHmac}`,
      );

      expect(response.received).toBe(true);
      expect(response.status).toBe('dispatched');
      expect(response.executionId).toBeDefined();

      const execution = executionsStore.get(response.executionId!);
      expect(execution).toBeDefined();
      expect(execution.triggerType).toBe('webhook');
    });

    it('should reject webhook ingestion with invalid HMAC signature with 401 Unauthorized', async () => {
      const trigger = await triggerService.createTrigger(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          triggerType: WORKFLOW_TRIGGER_TYPE.WEBHOOK,
        },
      );

      const rawBody = JSON.stringify({ attack: true });
      const invalidSignature = 'sha256=badf00dbadf00dbadf00dbadf00dbadf00dbadf00dbadf00dbadf00dbadf00d';

      await expect(
        triggerService.ingestWebhook(trigger.webhookToken!, { attack: true }, rawBody, invalidSignature),
      ).rejects.toThrow('Invalid or missing HMAC-SHA256 webhook signature.');
    });

    it('should reject webhook with non-existent token with 404 Not Found', async () => {
      await expect(
        triggerService.ingestWebhook('whk_non_existent_token_12345', {}, '{}'),
      ).rejects.toThrow('invalid or expired');
    });

    it('should reject webhook if parent workflow is not in active status', async () => {
      // Set workflow to draft
      workflowsStore.set('wf-alpha-001', {
        ...workflowsStore.get('wf-alpha-001'),
        status: 'draft',
      });

      const trigger = await triggerService.createTrigger(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        { triggerType: WORKFLOW_TRIGGER_TYPE.WEBHOOK },
      );

      await expect(
        triggerService.ingestWebhook(trigger.webhookToken!, {}, '{}'),
      ).rejects.toThrow('cannot accept triggers');
    });
  });

  // ============================================================================
  // TEST SUITE 5: DEBOUNCE BUFFER & BURST COALESCING
  // ============================================================================
  describe('5. Debounce Buffer & Burst Coalescing', () => {
    it('should coalesce rapid burst events into a single execution dispatch', async () => {
      const trigger = await triggerService.createTrigger(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          triggerType: WORKFLOW_TRIGGER_TYPE.DOMAIN_EVENT,
          eventName: 'iot.sensor.reading',
          debounceWindowMs: 100, // 100ms debounce
        },
      );

      // Fire 5 rapid events in parallel
      await Promise.all([
        triggerService.publishDomainEvent(TENANT_ALPHA, 'iot.sensor.reading', { temp: 21 }),
        triggerService.publishDomainEvent(TENANT_ALPHA, 'iot.sensor.reading', { temp: 22 }),
        triggerService.publishDomainEvent(TENANT_ALPHA, 'iot.sensor.reading', { temp: 23 }),
        triggerService.publishDomainEvent(TENANT_ALPHA, 'iot.sensor.reading', { temp: 24 }),
        triggerService.publishDomainEvent(TENANT_ALPHA, 'iot.sensor.reading', { temp: 25 }),
      ]);

      // At T=0, buffer is holding the coalesced burst
      expect(executionsStore.size).toBe(0);

      // Wait 150ms for debounce window to close
      await new Promise((resolve) => setTimeout(resolve, 150));

      // Exactly 1 execution should have been created with latest payload
      expect(executionsStore.size).toBe(1);
      const execution = Array.from(executionsStore.values())[0];
      expect((execution.triggerPayload as any).temp).toBe(25);
    });
  });

  // ============================================================================
  // TEST SUITE 6: MANUAL TRIGGER & IDEMPOTENCY SAFEGUARDS
  // ============================================================================
  describe('6. Manual Trigger & Idempotency Safeguards', () => {
    it('should manually trigger workflow with context payload', async () => {
      const execution = await triggerService.triggerWorkflowManually(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          payload: { dealId: 'deal-enterprise-01', priority: 'high' },
          correlationId: 'corr-external-123',
        },
      );

      expect(execution.id).toBeDefined();
      expect(execution.triggerType).toBe('manual');
      expect(execution.correlationId).toBe('corr-external-123');
      expect((execution.contextData as any).trigger.dealId).toBe('deal-enterprise-01');
    });

    it('should return existing execution idempotently when duplicate idempotencyKey is supplied', async () => {
      const idempotencyKey = 'unique-transaction-key-999';

      const exec1 = await triggerService.triggerWorkflowManually(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          payload: { orderId: 'ord-1' },
          idempotencyKey,
        },
      );

      const exec2 = await triggerService.triggerWorkflowManually(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          payload: { orderId: 'ord-1' },
          idempotencyKey,
        },
      );

      expect(exec1.id).toBe(exec2.id);
      expect(executionsStore.size).toBe(1); // Zero duplicate executions created
    });
  });

  // ============================================================================
  // TEST SUITE 7: ZERO-TRUST MULTI-TENANT EVENT ISOLATION
  // ============================================================================
  describe('7. Zero-Trust Multi-Tenant Event Isolation', () => {
    it('should strictly isolate domain events between Tenant Alpha and Tenant Beta', async () => {
      // Trigger in Alpha
      await triggerService.createTrigger(
        TENANT_ALPHA,
        'wf-alpha-001',
        USER_ALPHA,
        {
          triggerType: WORKFLOW_TRIGGER_TYPE.DOMAIN_EVENT,
          eventName: 'common.event.invoice_created',
        },
      );

      // Trigger in Beta
      await triggerService.createTrigger(
        TENANT_BETA,
        'wf-beta-002',
        USER_BETA,
        {
          triggerType: WORKFLOW_TRIGGER_TYPE.DOMAIN_EVENT,
          eventName: 'common.event.invoice_created',
        },
      );

      // Publish event in Tenant Alpha
      const alphaCount = await triggerService.publishDomainEvent(
        TENANT_ALPHA,
        'common.event.invoice_created',
        { invoiceId: 'inv-alpha-01' },
      );

      expect(alphaCount).toBe(1);
      expect(executionsStore.size).toBe(1);

      // Verify that execution created belongs to Alpha and NOT Beta
      const execution = Array.from(executionsStore.values())[0];
      expect(execution.organisationId).toBe(TENANT_ALPHA);
      expect(execution.workflowId).toBe('wf-alpha-001');

      // Attempt cross-tenant manual trigger
      await expect(
        triggerService.triggerWorkflowManually(TENANT_BETA, 'wf-alpha-001', USER_BETA),
      ).rejects.toThrow('not found in organisation');
    });
  });
});
