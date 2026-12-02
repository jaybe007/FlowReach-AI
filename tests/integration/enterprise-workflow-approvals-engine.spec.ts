import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { EnterpriseWorkflowApprovalService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-approval.service';
import {
  APPROVAL_STATUS,
  APPROVAL_DECISION,
  APPROVAL_POLICY_OUTCOME,
  APPROVAL_PRIORITY,
} from '@flowreach/shared';

describe('EnterpriseWorkflowApprovalService (Core Approval Subsystem & Consensus Policies)', () => {
  let service: EnterpriseWorkflowApprovalService;

  const requestsStore = new Map<string, any>();
  const assignmentsStore = new Map<string, any>();
  const decisionsStore = new Map<string, any>();
  const policiesStore = new Map<string, any>();
  const delegationsStore = new Map<string, any>();
  const auditsStore: any[] = [];
  const executionsStore = new Map<string, any>();

  const mockPrisma: any = {
    enterpriseWorkflowExecution: {
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return executionsStore.get(where.id) || null;
      }),
    },
    enterpriseWorkflowApprovalRequest: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `req_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        requestsStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where, include }) => {
        const req = requestsStore.get(where.id);
        if (!req) return null;
        if (where.organisationId && req.organisationId !== where.organisationId) return null;

        const result = { ...req };
        if (include?.assignments) {
          result.assignments = Array.from(assignmentsStore.values()).filter(
            (a) => a.requestId === req.id,
          );
        }
        if (include?.decisions) {
          result.decisions = Array.from(decisionsStore.values()).filter(
            (d) => d.requestId === req.id,
          );
        }
        if (include?.policy && req.policyId) {
          result.policy = policiesStore.get(req.policyId) || null;
        }
        return result;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(requestsStore.values()).filter((req) => {
          if (where.organisationId && req.organisationId !== where.organisationId) return false;
          if (where.status && where.status !== req.status) {
            if (where.status.in && !where.status.in.includes(req.status)) return false;
            if (!where.status.in) return false;
          }
          if (where.assignments?.some) {
            const reqAssignments = Array.from(assignmentsStore.values()).filter(
              (a) => a.requestId === req.id,
            );
            const matches = reqAssignments.some((a) => {
              const cond = where.assignments.some;
              if (cond.status && a.status !== cond.status) return false;
              if (cond.OR) {
                return cond.OR.some((orClause: any) => {
                  if (orClause.assignedUserId && a.assignedUserId === orClause.assignedUserId) return true;
                  if (orClause.assignedToId && a.assignedToId === orClause.assignedToId) return true;
                  if (orClause.assignedToId?.in && orClause.assignedToId.in.includes(a.assignedToId)) return true;
                  return false;
                });
              }
              return true;
            });
            if (!matches) return false;
          }
          return true;
        });
      }),
      update: jest.fn().mockImplementation(({ where, data, include }) => {
        const existing = requestsStore.get(where.id);
        if (!existing) throw new NotFoundException();
        const updated = { ...existing, ...data };
        requestsStore.set(where.id, updated);
        const result = { ...updated };
        if (include?.assignments) {
          result.assignments = Array.from(assignmentsStore.values()).filter(
            (a) => a.requestId === where.id,
          );
        }
        if (include?.decisions) {
          result.decisions = Array.from(decisionsStore.values()).filter(
            (d) => d.requestId === where.id,
          );
        }
        return result;
      }),
    },
    enterpriseWorkflowApprovalAssignment: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `asgn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, assignedAt: new Date() };
        assignmentsStore.set(id, record);
        return record;
      }),
      updateMany: jest.fn().mockImplementation(({ where, data }) => {
        let count = 0;
        for (const [id, asgn] of assignmentsStore.entries()) {
          if (asgn.requestId === where.requestId) {
            if (where.OR) {
              const matches = where.OR.some(
                (clause: any) =>
                  (clause.assignedUserId && asgn.assignedUserId === clause.assignedUserId) ||
                  (clause.assignedToId && asgn.assignedToId === clause.assignedToId),
              );
              if (matches) {
                assignmentsStore.set(id, { ...asgn, ...data });
                count++;
              }
            } else {
              assignmentsStore.set(id, { ...asgn, ...data });
              count++;
            }
          }
        }
        return { count };
      }),
    },
    enterpriseWorkflowApprovalDecision: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `dec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, decidedAt: new Date() };
        decisionsStore.set(id, record);
        return record;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(decisionsStore.values()).filter(
          (d) => d.requestId === where.requestId,
        );
      }),
    },
    enterpriseWorkflowApprovalPolicy: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `pol_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        policiesStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return policiesStore.get(where.id) || null;
      }),
    },
    enterpriseWorkflowApprovalDelegation: {
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(delegationsStore.values()).filter(
          (d) => d.organisationId === where.organisationId && d.isActive,
        );
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return Array.from(delegationsStore.values()).find(
          (d) =>
            d.organisationId === where.organisationId &&
            d.delegatorUserId === where.delegatorUserId &&
            d.delegateeUserId === where.delegateeUserId &&
            d.isActive,
        ) || null;
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `dlg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        delegationsStore.set(id, record);
        return record;
      }),
    },
    enterpriseWorkflowApprovalAudit: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        auditsStore.push(record);
        return record;
      }),
    },
  };

  beforeEach(() => {
    requestsStore.clear();
    assignmentsStore.clear();
    decisionsStore.clear();
    policiesStore.clear();
    delegationsStore.clear();
    auditsStore.length = 0;
    executionsStore.clear();

    // Seed mock execution
    executionsStore.set('exec_appr_001', {
      id: 'exec_appr_001',
      organisationId: 'org_test',
      status: 'running',
    });

    service = new EnterpriseWorkflowApprovalService(mockPrisma);
  });

  it('1. should create an approval request with assignments, priority and audit trail', async () => {
    const created = await service.createApprovalRequest('org_test', {
      executionId: 'exec_appr_001',
      nodeKey: 'approval_step_1',
      approvalTitle: 'Approve High-Value Invoice #INV-902',
      approvalDescription: 'Invoice amount $25,000 exceeds threshold',
      priority: APPROVAL_PRIORITY.URGENT,
      requestingUserId: 'usr_sales_rep',
      minimumApprovals: 1,
      assignments: [
        { assignedType: 'user', assignedToId: 'usr_finance_lead', assignedUserId: 'usr_finance_lead' },
        { assignedType: 'role', assignedToId: 'cfo' },
      ],
    });

    expect(created.id).toBeDefined();
    expect(created.status).toBe(APPROVAL_STATUS.PENDING);
    expect(created.priority).toBe('urgent');
    expect(created.assignments.length).toBe(2);

    const audit = auditsStore.find((a) => a.action === 'CREATED');
    expect(audit).toBeDefined();
    expect(audit.details.title).toContain('Invoice #INV-902');
  });

  it('2. should submit approval decision, verify signature proof, and complete assignment', async () => {
    const req = await service.createApprovalRequest('org_test', {
      executionId: 'exec_appr_001',
      nodeKey: 'approval_step_1',
      approvalTitle: 'Standard Deal Approval',
      requestingUserId: 'usr_sales_rep',
      assignments: [
        { assignedType: 'user', assignedToId: 'usr_manager_1', assignedUserId: 'usr_manager_1' },
      ],
    });

    const result = await service.submitDecision('org_test', req.id, 'usr_manager_1', {
      decision: 'approved',
      comments: 'Looks good. Discount within allowable bounds.',
    });

    expect(result.decision.decision).toBe('approved');
    expect(result.decision.signatureHash).toBeDefined();
    expect(result.request.status).toBe(APPROVAL_STATUS.APPROVED);
    expect(result.request.resolvedAt).toBeDefined();

    const decisionAudit = auditsStore.find((a) => a.action === 'APPROVED');
    expect(decisionAudit).toBeDefined();
    expect(decisionAudit.details.comments).toContain('Discount within allowable bounds');
  });

  it('3. should reject self-approval when policy prohibits it', async () => {
    const policy = await service.createPolicy('org_test', {
      name: 'Strict Four-Eyes Policy',
      allowSelfApproval: false,
    });

    const req = await service.createApprovalRequest('org_test', {
      executionId: 'exec_appr_001',
      nodeKey: 'approval_step_1',
      approvalTitle: 'Sensitive Expense Claim',
      requestingUserId: 'usr_author',
      policyId: policy.id,
      assignments: [{ assignedType: 'user', assignedToId: 'usr_author', assignedUserId: 'usr_author' }],
    });

    await expect(
      service.submitDecision('org_test', req.id, 'usr_author', {
        decision: 'approved',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('4. should prevent duplicate decisions by the same user on a request', async () => {
    const req = await service.createApprovalRequest('org_test', {
      executionId: 'exec_appr_001',
      nodeKey: 'approval_step_1',
      approvalTitle: 'Deal Approval',
      assignments: [{ assignedType: 'user', assignedToId: 'usr_manager_2', assignedUserId: 'usr_manager_2' }],
    });

    await service.submitDecision('org_test', req.id, 'usr_manager_2', {
      decision: 'approved',
    });

    await expect(
      service.submitDecision('org_test', req.id, 'usr_manager_2', {
        decision: 'approved',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('5. should evaluate ALL_APPROVE policy (requires all approvers; any rejection rejects immediately)', async () => {
    const policy = await service.createPolicy('org_test', {
      name: 'Unanimous Policy',
      outcomeRule: APPROVAL_POLICY_OUTCOME.ALL_APPROVE,
    });

    const req = await service.createApprovalRequest('org_test', {
      executionId: 'exec_appr_001',
      nodeKey: 'approval_step_1',
      approvalTitle: 'Joint Review',
      policyId: policy.id,
      assignments: [
        { assignedType: 'user', assignedToId: 'usr_a', assignedUserId: 'usr_a' },
        { assignedType: 'user', assignedToId: 'usr_b', assignedUserId: 'usr_b' },
      ],
    });

    // Approver A approves -> Still pending
    const resA = await service.submitDecision('org_test', req.id, 'usr_a', { decision: 'approved' });
    expect(resA.consensus.isResolved).toBe(false);
    expect(resA.request.status).toBe(APPROVAL_STATUS.PENDING);

    // Approver B approves -> Resolved as APPROVED
    const resB = await service.submitDecision('org_test', req.id, 'usr_b', { decision: 'approved' });
    expect(resB.consensus.isResolved).toBe(true);
    expect(resB.consensus.outcome).toBe(APPROVAL_STATUS.APPROVED);
    expect(resB.request.status).toBe(APPROVAL_STATUS.APPROVED);
  });

  it('6. should evaluate ANY_APPROVE policy (single approval resolves immediately)', async () => {
    const policy = await service.createPolicy('org_test', {
      name: 'First Available Lead',
      outcomeRule: APPROVAL_POLICY_OUTCOME.ANY_APPROVE,
    });

    const req = await service.createApprovalRequest('org_test', {
      executionId: 'exec_appr_001',
      nodeKey: 'approval_step_1',
      approvalTitle: 'Triage Request',
      policyId: policy.id,
      assignments: [
        { assignedType: 'user', assignedToId: 'usr_lead_1', assignedUserId: 'usr_lead_1' },
        { assignedType: 'user', assignedToId: 'usr_lead_2', assignedUserId: 'usr_lead_2' },
      ],
    });

    const res = await service.submitDecision('org_test', req.id, 'usr_lead_1', { decision: 'approved' });
    expect(res.consensus.isResolved).toBe(true);
    expect(res.consensus.outcome).toBe(APPROVAL_STATUS.APPROVED);
    expect(res.request.status).toBe(APPROVAL_STATUS.APPROVED);
  });

  it('7. should evaluate MAJORITY_APPROVE policy (resolves when >= majority threshold approve)', async () => {
    const policy = await service.createPolicy('org_test', {
      name: 'Board Majority',
      outcomeRule: APPROVAL_POLICY_OUTCOME.MAJORITY_APPROVE,
      majorityThresholdPct: 50,
    });

    const req = await service.createApprovalRequest('org_test', {
      executionId: 'exec_appr_001',
      nodeKey: 'approval_step_1',
      approvalTitle: 'Capital Expenditure',
      policyId: policy.id,
      assignments: [
        { assignedType: 'user', assignedToId: 'dir_1', assignedUserId: 'dir_1' },
        { assignedType: 'user', assignedToId: 'dir_2', assignedUserId: 'dir_2' },
        { assignedType: 'user', assignedToId: 'dir_3', assignedUserId: 'dir_3' },
      ],
    });

    // 1 of 3 (33%) -> not resolved
    const res1 = await service.submitDecision('org_test', req.id, 'dir_1', { decision: 'approved' });
    expect(res1.consensus.isResolved).toBe(false);

    // 2 of 3 (66%) -> resolved as APPROVED
    const res2 = await service.submitDecision('org_test', req.id, 'dir_2', { decision: 'approved' });
    expect(res2.consensus.isResolved).toBe(true);
    expect(res2.consensus.outcome).toBe(APPROVAL_STATUS.APPROVED);
  });

  it('8. should advance multi-level approval chain from Level 1 to Level 2 upon initial approval', async () => {
    const req = await service.createApprovalRequest('org_test', {
      executionId: 'exec_appr_001',
      nodeKey: 'approval_step_1',
      approvalTitle: 'Procurement Request Chain',
      chainLevel: 1,
      maxChainLevels: 2,
      assignments: [{ assignedType: 'user', assignedToId: 'usr_dept_head', assignedUserId: 'usr_dept_head' }],
    });

    const res = await service.submitDecision('org_test', req.id, 'usr_dept_head', { decision: 'approved' });

    // Request stays PENDING but chainLevel advances to 2
    expect(res.request.chainLevel).toBe(2);
    expect(res.request.status).toBe(APPROVAL_STATUS.PENDING);

    const chainAudit = auditsStore.find((a) => a.action === 'CHAIN_LEVEL_ADVANCED');
    expect(chainAudit).toBeDefined();
    expect(chainAudit.details.newLevel).toBe(2);
  });

  it('9. should cancel and withdraw approval requests with immutable audit logs', async () => {
    const req = await service.createApprovalRequest('org_test', {
      executionId: 'exec_appr_001',
      nodeKey: 'approval_step_1',
      approvalTitle: 'Withdrawable Request',
      requestingUserId: 'usr_requester',
      assignments: [{ assignedType: 'user', assignedToId: 'usr_rev', assignedUserId: 'usr_rev' }],
    });

    const withdrawn = await service.withdrawApprovalRequest('org_test', req.id, 'usr_requester', 'Customer cancelled order');
    expect(withdrawn.status).toBe(APPROVAL_STATUS.WITHDRAWN);

    const withdrawAudit = auditsStore.find((a) => a.action === 'WITHDRAWN');
    expect(withdrawAudit).toBeDefined();
  });
});
