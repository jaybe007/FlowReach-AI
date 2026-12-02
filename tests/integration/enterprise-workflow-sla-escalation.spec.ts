import { EnterpriseWorkflowSlaService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-sla.service';
import { EnterpriseWorkflowEscalationService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-escalation.service';
import { EnterpriseWorkflowOutboxService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-outbox.service';
import { SLA_STATUS, ESCALATION_ACTION, APPROVAL_STATUS } from '@flowreach/shared';

describe('EnterpriseWorkflow SLA Management & Automated Escalations', () => {
  let slaService: EnterpriseWorkflowSlaService;
  let escalationService: EnterpriseWorkflowEscalationService;
  let outboxService: EnterpriseWorkflowOutboxService;

  const slaInstancesStore = new Map<string, any>();
  const escalationsStore = new Map<string, any>();
  const requestsStore = new Map<string, any>();
  const outboxStore = new Map<string, any>();
  const assignmentsStore = new Map<string, any>();
  const auditsStore: any[] = [];

  const mockPrisma: any = {
    enterpriseWorkflowSlaInstance: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `sla_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        slaInstancesStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return slaInstancesStore.get(where.id) || null;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(slaInstancesStore.values()).filter((inst) => {
          if (where.status?.in && !where.status.in.includes(inst.status)) return false;
          if (where.deadlineAt?.lte && new Date(inst.deadlineAt) > new Date(where.deadlineAt.lte)) return false;
          if (where.warningAt?.lte && new Date(inst.warningAt) > new Date(where.warningAt.lte)) return false;
          if (where.deadlineAt?.gt && new Date(inst.deadlineAt) <= new Date(where.deadlineAt.gt)) return false;
          return true;
        });
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = slaInstancesStore.get(where.id);
        const updated = { ...existing, ...data };
        slaInstancesStore.set(where.id, updated);
        return updated;
      }),
      updateMany: jest.fn().mockImplementation(({ where, data }) => {
        let count = 0;
        if (where.id?.in) {
          where.id.in.forEach((id: string) => {
            const existing = slaInstancesStore.get(id);
            if (existing) {
              slaInstancesStore.set(id, { ...existing, ...data });
              count++;
            }
          });
        }
        return { count };
      }),
    },
    enterpriseWorkflowEscalation: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `esc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, triggeredAt: new Date() };
        escalationsStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return Array.from(escalationsStore.values()).find(
          (e) =>
            e.requestId === where.requestId &&
            e.escalationLevel === where.escalationLevel &&
            e.status === where.status,
        ) || null;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(escalationsStore.values()).filter(
          (e) => e.organisationId === where.organisationId && e.requestId === where.requestId,
        );
      }),
    },
    enterpriseWorkflowApprovalRequest: {
      findFirst: jest.fn().mockImplementation(({ where, include }) => {
        const req = requestsStore.get(where.id);
        if (!req) return null;
        const result = { ...req };
        if (include?.assignments) {
          result.assignments = Array.from(assignmentsStore.values()).filter(
            (a) => a.requestId === req.id,
          );
        }
        return result;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = requestsStore.get(where.id);
        const updated = { ...existing, ...data };
        requestsStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowApprovalAssignment: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `asgn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, assignedAt: new Date() };
        assignmentsStore.set(id, record);
        return record;
      }),
    },
    enterpriseWorkflowApprovalAudit: {
      create: jest.fn().mockImplementation(({ data }) => {
        auditsStore.push(data);
        return data;
      }),
    },
    enterpriseWorkflowOutboxEvent: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `outbox_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        outboxStore.set(id, record);
        return record;
      }),
    },
  };

  beforeEach(() => {
    slaInstancesStore.clear();
    escalationsStore.clear();
    requestsStore.clear();
    outboxStore.clear();
    assignmentsStore.clear();
    auditsStore.length = 0;

    // Seed mock request
    requestsStore.set('req_sla_001', {
      id: 'req_sla_001',
      organisationId: 'org_test',
      executionId: 'exec_sla_001',
      approvalTitle: 'Urgent Wire Transfer Authorization',
      status: APPROVAL_STATUS.PENDING,
    });

    assignmentsStore.set('asgn_001', {
      id: 'asgn_001',
      requestId: 'req_sla_001',
      assignedType: 'user',
      assignedToId: 'usr_approver_1',
      assignedUserId: 'usr_approver_1',
      status: 'pending',
    });

    slaService = new EnterpriseWorkflowSlaService(mockPrisma);
    outboxService = new EnterpriseWorkflowOutboxService(mockPrisma, {} as any);
    escalationService = new EnterpriseWorkflowEscalationService(mockPrisma, outboxService);
  });

  it('1. should calculate continuous 24x7 deadline correctly', async () => {
    const startDate = new Date('2026-11-26T10:00:00Z');
    const deadline = slaService.calculateBusinessDeadline(startDate, 120, '24x7', 'UTC');

    // 120 mins = exactly 2 hours later
    expect(deadline.toISOString()).toBe('2026-11-26T12:00:00.000Z');
  });

  it('2. should calculate standard business hours deadline (skipping weekend and off-hours)', async () => {
    // Friday afternoon at 16:00 UTC. 120 minutes duration.
    // 60 minutes used today (16:00 to 17:00).
    // Remaining 60 minutes should roll over weekend to Monday 10:00 UTC!
    const fridayAfternoon = new Date('2026-11-27T16:00:00Z'); // 2026-11-27 is Friday
    const deadline = slaService.calculateBusinessDeadline(
      fridayAfternoon,
      120,
      'STANDARD_BUSINESS_HOURS',
      'UTC',
    );

    // Should be Monday Nov 30 at 10:00 UTC
    expect(deadline.getUTCDay()).toBe(1); // Monday
    expect(deadline.getUTCHours()).toBe(10);
    expect(deadline.getUTCMinutes()).toBe(0);
  });

  it('3. should pause and resume SLA timer extending deadline by exact paused duration', async () => {
    const sla = await slaService.createSlaInstance('org_test', {
      executionId: 'exec_sla_001',
      requestId: 'req_sla_001',
      targetDurationMinutes: 60,
      businessCalendar: '24x7',
    });

    const initialDeadline = new Date(sla.deadlineAt).getTime();

    // Pause SLA
    const paused = await slaService.pauseSla('org_test', sla.id);
    expect(paused.status).toBe(SLA_STATUS.PAUSED);
    expect(paused.pausedAt).toBeDefined();

    // Simulate 30 seconds pause duration
    paused.pausedAt = new Date(Date.now() - 30000);
    slaInstancesStore.set(sla.id, paused);

    // Resume SLA
    const resumed = await slaService.resumeSla('org_test', sla.id);
    expect(resumed.status).toBe(SLA_STATUS.RUNNING);
    expect(resumed.pausedAt).toBeNull();
    expect(resumed.totalPausedDurationMs).toBeGreaterThanOrEqual(30000);

    // New deadline should be pushed forward
    const newDeadline = new Date(resumed.deadlineAt).getTime();
    expect(newDeadline).toBeGreaterThan(initialDeadline);
  });

  it('4. should detect SLA warning and breach conditions', async () => {
    // Instance A: Breached (deadline in past)
    const breachedSla = await slaService.createSlaInstance('org_test', {
      executionId: 'exec_sla_001',
      targetDurationMinutes: 10,
      businessCalendar: '24x7',
    });
    breachedSla.deadlineAt = new Date(Date.now() - 5000); // 5s ago
    slaInstancesStore.set(breachedSla.id, breachedSla);

    // Instance B: Warning (warning in past, deadline in future)
    const warningSla = await slaService.createSlaInstance('org_test', {
      executionId: 'exec_sla_001',
      targetDurationMinutes: 60,
      businessCalendar: '24x7',
    });
    warningSla.warningAt = new Date(Date.now() - 5000);
    warningSla.deadlineAt = new Date(Date.now() + 600000); // 10m in future
    slaInstancesStore.set(warningSla.id, warningSla);

    const checkResult = await slaService.checkSlaBreaches('org_test');
    expect(checkResult.breachedCount).toBe(1);
    expect(checkResult.warningCount).toBe(1);

    const updatedBreached = slaInstancesStore.get(breachedSla.id);
    expect(updatedBreached.status).toBe(SLA_STATUS.BREACHED);

    const updatedWarning = slaInstancesStore.get(warningSla.id);
    expect(updatedWarning.status).toBe(SLA_STATUS.WARNING);
  });

  it('5. should trigger Level 1 escalation (Reminder) and publish outbox event', async () => {
    const result = await escalationService.triggerEscalation('org_test', 'req_sla_001', {
      escalationLevel: 1,
      escalationAction: ESCALATION_ACTION.REMINDER,
      notes: 'Initial SLA approaching warning notification',
    });

    expect(result.skipped).toBe(false);
    expect(result.escalation!.escalationLevel).toBe(1);
    expect(result.escalation!.escalationAction).toBe('REMINDER');

    // Verify Outbox Event created for notification dispatcher
    const outboxEvent = Array.from(outboxStore.values()).find(
      (e) => e.topic === 'workflow.approval.reminder',
    );
    expect(outboxEvent).toBeDefined();
    expect(outboxEvent.aggregateId).toBe('req_sla_001');
  });

  it('6. should trigger Level 2 escalation (Reassign Manager) and update request status', async () => {
    const result = await escalationService.triggerEscalation('org_test', 'req_sla_001', {
      escalationLevel: 2,
      escalationAction: ESCALATION_ACTION.REASSIGN_MANAGER,
      targetUserId: 'usr_senior_manager',
      notes: 'No response after 4 hours; escalated to Senior Manager',
    });

    expect(result.skipped).toBe(false);

    // Verify new assignment created for senior manager
    const newAssignment = Array.from(assignmentsStore.values()).find(
      (a) => a.assignedUserId === 'usr_senior_manager',
    );
    expect(newAssignment).toBeDefined();

    // Verify request updated to ESCALATED status
    const updatedReq = requestsStore.get('req_sla_001');
    expect(updatedReq.status).toBe(APPROVAL_STATUS.ESCALATED);
  });

  it('7. should enforce escalation idempotency (suppressing duplicate triggers for same level)', async () => {
    // First trigger succeeds
    const first = await escalationService.triggerEscalation('org_test', 'req_sla_001', {
      escalationLevel: 3,
      escalationAction: ESCALATION_ACTION.ADMIN_INTERVENE,
    });
    expect(first.skipped).toBe(false);

    // Duplicate trigger for same level -> Suppressed!
    const second = await escalationService.triggerEscalation('org_test', 'req_sla_001', {
      escalationLevel: 3,
      escalationAction: ESCALATION_ACTION.ADMIN_INTERVENE,
    });
    expect(second.skipped).toBe(true);
    expect(second.existing).toBeDefined();
  });
});
