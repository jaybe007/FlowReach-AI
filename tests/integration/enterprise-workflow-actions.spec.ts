/**
 * FLOWREACH AI — PHASE 21, STAGE 5
 * Enterprise Workflow Action Execution Framework & Domain Adapters Integration Test Suite
 * Product of Cloud Current International Limited
 */

import {
  WORKFLOW_DOMAIN_ADAPTER,
  WORKFLOW_COMPENSATION_STATUS,
  IActionExecutionContext,
} from '@flowreach/shared';

import { EnterpriseWorkflowInterpolationService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-interpolation.service';
import { EnterpriseWorkflowAdapterRegistryService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-adapter-registry.service';
import { EnterpriseWorkflowStepTrackerService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-step-tracker.service';
import { EnterpriseWorkflowCompensationService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-compensation.service';
import { EnterpriseWorkflowActionRunnerService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-action-runner.service';

import { CrmDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/crm-domain.adapter';
import { SalesDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/sales-domain.adapter';
import { MarketingDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/marketing-domain.adapter';
import { FinanceDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/finance-domain.adapter';
import { SupportDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/support-domain.adapter';
import { OperationsDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/operations-domain.adapter';
import { CustomApiDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/custom-api-domain.adapter';
import { HrDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/hr-domain.adapter';

describe('Phase 21 Stage 5: Action Execution Framework & Domain Adapters', () => {
  const TENANT_ALPHA = 'org-tenant-alpha-001';
  const TENANT_BETA = 'org-tenant-beta-002';

  let interpolator: EnterpriseWorkflowInterpolationService;
  let adapterRegistry: EnterpriseWorkflowAdapterRegistryService;
  let stepTracker: EnterpriseWorkflowStepTrackerService;
  let compensationService: EnterpriseWorkflowCompensationService;
  let actionRunner: EnterpriseWorkflowActionRunnerService;

  let crmAdapter: CrmDomainAdapter;
  let salesAdapter: SalesDomainAdapter;
  let marketingAdapter: MarketingDomainAdapter;
  let financeAdapter: FinanceDomainAdapter;
  let supportAdapter: SupportDomainAdapter;
  let operationsAdapter: OperationsDomainAdapter;
  let customApiAdapter: CustomApiDomainAdapter;
  let hrAdapter: HrDomainAdapter;

  // In-memory mock database store for multi-tenant execution testing
  let executionsStore: Map<string, any>;
  let stepExecutionsStore: Map<string, any>;
  let executionLogsStore: any[];
  let compensationActionsStore: Map<string, any>;
  let leadsStore: Map<string, any>;

  let mockPrisma: any;

  beforeEach(() => {
    executionsStore = new Map();
    stepExecutionsStore = new Map();
    executionLogsStore = [];
    compensationActionsStore = new Map();
    leadsStore = new Map();

    mockPrisma = {
      lead: {
        findFirst: jest.fn().mockImplementation(async ({ where }) => {
          for (const lead of leadsStore.values()) {
            if (lead.id === where.id && lead.organisationId === where.organisationId) {
              return lead;
            }
          }
          return null;
        }),
        update: jest.fn().mockImplementation(async ({ where, data }) => {
          const lead = leadsStore.get(where.id);
          if (lead) {
            Object.assign(lead, data);
            return lead;
          }
          return null;
        }),
        updateMany: jest.fn().mockImplementation(async ({ where, data }) => {
          let count = 0;
          for (const lead of leadsStore.values()) {
            if (lead.id === where.id && lead.organisationId === where.organisationId) {
              Object.assign(lead, data);
              count++;
            }
          }
          return { count };
        }),
      },

      enterpriseWorkflowExecution: {
        findFirst: jest.fn().mockImplementation(async ({ where }) => {
          for (const exec of executionsStore.values()) {
            if (exec.id === where.id && exec.organisationId === where.organisationId) {
              return exec;
            }
          }
          return null;
        }),
        update: jest.fn().mockImplementation(async ({ where, data }) => {
          const exec = executionsStore.get(where.id);
          if (exec) {
            Object.assign(exec, data);
            return exec;
          }
          return null;
        }),
      },

      enterpriseWorkflowStepExecution: {
        create: jest.fn().mockImplementation(async ({ data }) => {
          const id = `step_exec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          const step = { id, ...data, createdAt: new Date() };
          stepExecutionsStore.set(id, step);
          return step;
        }),
        update: jest.fn().mockImplementation(async ({ where, data }) => {
          const step = stepExecutionsStore.get(where.id);
          if (step) {
            Object.assign(step, data);
            return step;
          }
          return null;
        }),
      },

      enterpriseWorkflowExecutionLog: {
        create: jest.fn().mockImplementation(async ({ data }) => {
          const id = `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          const log = { id, ...data, timestamp: new Date() };
          executionLogsStore.push(log);
          return log;
        }),
        createMany: jest.fn().mockImplementation(async ({ data }) => {
          const entries = data.map((d: any) => ({
            id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            ...d,
            timestamp: new Date(),
          }));
          executionLogsStore.push(...entries);
          return { count: entries.length };
        }),
        findMany: jest.fn().mockImplementation(async ({ where }) => {
          return executionLogsStore.filter((l) => l.stepExecutionId === where.stepExecutionId);
        }),
      },

      enterpriseWorkflowCompensationAction: {
        create: jest.fn().mockImplementation(async ({ data }) => {
          const id = `comp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          const comp = { id, ...data, createdAt: new Date() };
          compensationActionsStore.set(id, comp);
          return comp;
        }),
        findMany: jest.fn().mockImplementation(async ({ where, orderBy }) => {
          let results = Array.from(compensationActionsStore.values()).filter((c) => {
            if (c.executionId !== where.executionId) return false;
            if (where.isCompensatable !== undefined && c.isCompensatable !== where.isCompensatable) return false;
            if (where.status && where.status.in && !where.status.in.includes(c.status)) return false;
            return true;
          });
          if (orderBy?.id === 'desc') {
            results.reverse();
          }
          return results;
        }),
        update: jest.fn().mockImplementation(async ({ where, data }) => {
          const comp = compensationActionsStore.get(where.id);
          if (comp) {
            if (data.attemptCount?.increment) {
              comp.attemptCount = (comp.attemptCount || 0) + data.attemptCount.increment;
              delete data.attemptCount;
            }
            Object.assign(comp, data);
            return comp;
          }
          return null;
        }),
      },
    };

    interpolator = new EnterpriseWorkflowInterpolationService();

    crmAdapter = new CrmDomainAdapter(mockPrisma);
    salesAdapter = new SalesDomainAdapter(mockPrisma);
    marketingAdapter = new MarketingDomainAdapter(mockPrisma);
    financeAdapter = new FinanceDomainAdapter(mockPrisma);
    supportAdapter = new SupportDomainAdapter(mockPrisma);
    operationsAdapter = new OperationsDomainAdapter(mockPrisma);
    customApiAdapter = new CustomApiDomainAdapter();
    hrAdapter = new HrDomainAdapter(mockPrisma);

    adapterRegistry = new EnterpriseWorkflowAdapterRegistryService(
      crmAdapter,
      salesAdapter,
      marketingAdapter,
      financeAdapter,
      supportAdapter,
      operationsAdapter,
      customApiAdapter,
      hrAdapter,
    );
    adapterRegistry.onModuleInit();

    stepTracker = new EnterpriseWorkflowStepTrackerService(mockPrisma);
    compensationService = new EnterpriseWorkflowCompensationService(mockPrisma, adapterRegistry);
    actionRunner = new EnterpriseWorkflowActionRunnerService(
      mockPrisma,
      adapterRegistry,
      interpolator,
      stepTracker,
      compensationService,
    );
  });

  // ============================================================================
  // 1. PARAMETER INTERPOLATION & TEMPLATE ENGINE
  // ============================================================================

  describe('1. Parameter Interpolation Engine', () => {
    const sampleContext = {
      trigger: {
        deal: {
          id: 'deal_omega_99',
          amount: 85000,
          currency: 'USD',
          stage: 'closed_won',
        },
        customer: {
          id: 'cust_alpha_1',
          name: 'Apex Global Logistics',
          email: 'finance@apexlogistics.io',
          isEnterprise: true,
        },
        tags: ['vip', 'enterprise_tier_1'],
        scores: [90, 95, 98],
      },
      steps: {
        checkSanctions: {
          passed: true,
          riskLevel: 'LOW',
        },
      },
      variables: {
        defaultTermsDays: 30,
      },
    };

    it('preserves native numeric type when template is a single variable', () => {
      const res = interpolator.interpolate('{{trigger.deal.amount}}', sampleContext);
      expect(res).toBe(85000);
      expect(typeof res).toBe('number');
    });

    it('preserves native boolean type when template is a single variable', () => {
      const res = interpolator.interpolate('{{trigger.customer.isEnterprise}}', sampleContext);
      expect(res).toBe(true);
      expect(typeof res).toBe('boolean');
    });

    it('preserves complex object and array structures', () => {
      const objRes = interpolator.interpolate('{{trigger.deal}}', sampleContext);
      expect(objRes).toEqual(sampleContext.trigger.deal);

      const arrRes = interpolator.interpolate('{{trigger.tags}}', sampleContext);
      expect(arrRes).toEqual(['vip', 'enterprise_tier_1']);
    });

    it('interpolates multiple tokens embedded within string sentences', () => {
      const template = 'Customer "{{trigger.customer.name}}" closed deal for ${{trigger.deal.amount}} {{trigger.deal.currency}}.';
      const res = interpolator.interpolate(template, sampleContext);
      expect(res).toBe('Customer "Apex Global Logistics" closed deal for $85000 USD.');
    });

    it('supports bracket array indexing and dot array notation', () => {
      const bracket = interpolator.interpolate('{{trigger.scores[1]}}', sampleContext);
      expect(bracket).toBe(95);

      const dot = interpolator.interpolate('{{trigger.tags.0}}', sampleContext);
      expect(dot).toBe('vip');
    });

    it('resolves fallback expressions gracefully when properties are missing', () => {
      const withFallback = interpolator.interpolate('{{trigger.missingField || "default_tenant_domain"}}', sampleContext);
      expect(withFallback).toBe('default_tenant_domain');

      const withNumericFallback = interpolator.interpolate('{{trigger.missingNumber || 45}}', sampleContext);
      expect(withNumericFallback).toBe(45);
    });

    it('extracts all referenced tokens for graph dependency analysis', () => {
      const template = {
        title: 'Notification for {{trigger.customer.name}}',
        amount: '{{trigger.deal.amount}}',
        sanctions: '{{steps.checkSanctions.passed}}',
      };
      const tokens = interpolator.extractTokens(template);
      expect(tokens).toEqual(
        expect.arrayContaining([
          'trigger.customer.name',
          'trigger.deal.amount',
          'steps.checkSanctions.passed',
        ]),
      );
    });
  });

  // ============================================================================
  // 2. DOMAIN ADAPTERS REGISTRY & EXECUTION (All 8 Domains)
  // ============================================================================

  describe('2. Domain Adapters Subsystem', () => {
    it('initializes and registers all 8 domain adapters with metadata', () => {
      const allMeta = adapterRegistry.getAllMetadata();
      expect(allMeta.length).toBe(8);

      const adapterKeys = allMeta.map((a) => a.key);
      expect(adapterKeys).toEqual(
        expect.arrayContaining([
          'crm',
          'sales',
          'marketing',
          'finance',
          'support',
          'operations',
          'custom_api',
          'hr',
        ]),
      );
    });

    it('executes CRM actions and generates telemetry logs', async () => {
      // Seed a tenant lead
      leadsStore.set('lead_1', {
        id: 'lead_1',
        organisationId: TENANT_ALPHA,
        score: 40,
      });

      const context: IActionExecutionContext = {
        organisationId: TENANT_ALPHA,
        executionId: 'exec_crm_01',
        nodeKey: 'crm_step',
        contextData: {},
      };

      // update_lead_score
      const scoreRes = await crmAdapter.executeAction(
        'update_lead_score',
        { leadId: 'lead_1', scoreDelta: 25 },
        context,
      );
      expect(scoreRes.success).toBe(true);
      expect(scoreRes.data!.previousScore).toBe(40);
      expect(scoreRes.data!.newScore).toBe(65);
      expect(scoreRes.logs).toHaveLength(1);

      // add_contact_tag
      const tagRes = await crmAdapter.executeAction(
        'add_contact_tag',
        { contactId: 'contact_99', tag: 'qualified_mql' },
        context,
      );
      expect(tagRes.success).toBe(true);
      expect(tagRes.data!.tag).toBe('qualified_mql');

      // create_crm_task
      const taskRes = await crmAdapter.executeAction(
        'create_crm_task',
        { title: 'Follow up with procurement', priority: 'high' },
        context,
      );
      expect(taskRes.success).toBe(true);
      expect(taskRes.data!.title).toBe('Follow up with procurement');
    });

    it('executes Sales actions (opportunity stage, quotation, discount)', async () => {
      const context: IActionExecutionContext = {
        organisationId: TENANT_ALPHA,
        executionId: 'exec_sales_01',
        nodeKey: 'sales_step',
        contextData: {},
      };

      const quoteRes = await salesAdapter.executeAction(
        'create_quotation',
        { opportunityId: 'opp_123', amount: 50000, currency: 'USD' },
        context,
      );
      expect(quoteRes.success).toBe(true);
      expect(quoteRes.data!.amount).toBe(50000);
      expect(quoteRes.data!.quoteNumber).toMatch(/^QT-/);

      const discountRes = await salesAdapter.executeAction(
        'apply_discount',
        { opportunityId: 'opp_123', discountPercentage: 15 },
        context,
      );
      expect(discountRes.success).toBe(true);
      expect(discountRes.data!.discountPercentage).toBe(15);
    });

    it('executes Marketing actions (campaign trigger, audience segment, AI content)', async () => {
      const context: IActionExecutionContext = {
        organisationId: TENANT_ALPHA,
        executionId: 'exec_mktg_01',
        nodeKey: 'mktg_step',
        contextData: {},
      };

      const campRes = await marketingAdapter.executeAction(
        'trigger_campaign',
        { campaignId: 'camp_enterprise_q4', channel: 'email' },
        context,
      );
      expect(campRes.success).toBe(true);
      expect(campRes.data!.status).toBe('dispatched');

      const enrollRes = await marketingAdapter.executeAction(
        'enroll_audience_segment',
        { segmentId: 'seg_high_intent', contactId: 'contact_55' },
        context,
      );
      expect(enrollRes.success).toBe(true);
      expect(enrollRes.data!.enrolledAt).toBeDefined();

      const aiRes = await marketingAdapter.executeAction(
        'request_ai_content',
        { prompt: 'Generate high-urgency subject line', contentType: 'headline' },
        context,
      );
      expect(aiRes.success).toBe(true);
      expect(aiRes.data!.status).toBe('queued');
    });

    it('executes Finance actions (create invoice, record payment, credit note)', async () => {
      const context: IActionExecutionContext = {
        organisationId: TENANT_ALPHA,
        executionId: 'exec_fin_01',
        nodeKey: 'fin_step',
        contextData: {},
      };

      const invRes = await financeAdapter.executeAction(
        'create_invoice',
        { customerId: 'cust_apex', amount: 12500, currency: 'USD' },
        context,
      );
      expect(invRes.success).toBe(true);
      expect(invRes.data!.amount).toBe(12500);
      expect(invRes.data!.invoiceNumber).toMatch(/^INV-/);

      const payRes = await financeAdapter.executeAction(
        'record_payment',
        { invoiceId: invRes.data!.invoiceId, amount: 12500, paymentMethod: 'stripe' },
        context,
      );
      expect(payRes.success).toBe(true);
      expect(payRes.data!.status).toBe('succeeded');
    });

    it('executes Support actions (create ticket, escalate priority, assign agent)', async () => {
      const context: IActionExecutionContext = {
        organisationId: TENANT_ALPHA,
        executionId: 'exec_supp_01',
        nodeKey: 'supp_step',
        contextData: {},
      };

      const tktRes = await supportAdapter.executeAction(
        'create_support_ticket',
        { subject: 'API Latency Spike', customerId: 'cust_apex', priority: 'medium' },
        context,
      );
      expect(tktRes.success).toBe(true);
      expect(tktRes.data!.ticketNumber).toMatch(/^TKT-/);

      const escRes = await supportAdapter.executeAction(
        'escalate_ticket_priority',
        { ticketId: tktRes.data!.ticketId, targetPriority: 'urgent' },
        context,
      );
      expect(escRes.success).toBe(true);
      expect(escRes.data!.newPriority).toBe('urgent');
    });

    it('executes Operations actions (incident alert, resolve incident, webhook broadcast)', async () => {
      const context: IActionExecutionContext = {
        organisationId: TENANT_ALPHA,
        executionId: 'exec_ops_01',
        nodeKey: 'ops_step',
        contextData: {},
      };

      const incRes = await operationsAdapter.executeAction(
        'create_incident_alert',
        { serviceName: 'PaymentGatewayWorker', severity: 'P1_CRITICAL', message: 'Downstream webhook timeout' },
        context,
      );
      expect(incRes.success).toBe(true);
      expect(incRes.data!.status).toBe('investigating');

      const resolveRes = await operationsAdapter.executeAction(
        'resolve_incident',
        { incidentId: incRes.data!.incidentId, resolutionSummary: 'Failover cluster promoted' },
        context,
      );
      expect(resolveRes.success).toBe(true);
      expect(resolveRes.data!.status).toBe('resolved');
    });

    it('executes Custom API HTTP dispatcher and enforces SSRF protections', async () => {
      const context: IActionExecutionContext = {
        organisationId: TENANT_ALPHA,
        executionId: 'exec_api_01',
        nodeKey: 'api_step',
        contextData: {},
      };

      // Mock remote endpoint
      const validCall = await customApiAdapter.executeAction(
        'http_request',
        { url: 'https://mock.flowreach.test/api/v1/webhook', method: 'POST', body: { event: 'deal_won' } },
        context,
      );
      expect(validCall.success).toBe(true);
      expect(validCall.data!.statusCode).toBe(200);

      // Block AWS Metadata SSRF
      const ssrfAws = await customApiAdapter.executeAction(
        'http_request',
        { url: 'http://169.254.169.254/latest/meta-data/' },
        context,
      );
      expect(ssrfAws.success).toBe(false);
      expect(ssrfAws.error).toContain('restricted by SSRF protection policy');

      // Block Localhost probe
      const ssrfLocal = await customApiAdapter.executeAction(
        'http_request',
        { url: 'http://127.0.0.1:8080/admin' },
        context,
      );
      expect(ssrfLocal.success).toBe(false);
      expect(ssrfLocal.error).toContain('restricted by SSRF protection policy');
    });

    it('executes HR actions (onboarding step, role provisioning)', async () => {
      const context: IActionExecutionContext = {
        organisationId: TENANT_ALPHA,
        executionId: 'exec_hr_01',
        nodeKey: 'hr_step',
        contextData: {},
      };

      const onbRes = await hrAdapter.executeAction(
        'advance_onboarding_step',
        { employeeUserId: 'emp_101', stepKey: 'security_compliance_quiz' },
        context,
      );
      expect(onbRes.success).toBe(true);
      expect(onbRes.data!.stepKey).toBe('security_compliance_quiz');

      const roleRes = await hrAdapter.executeAction(
        'assign_provisioning_role',
        { employeeUserId: 'emp_101', roleKey: 'sales_executive' },
        context,
      );
      expect(roleRes.success).toBe(true);
      expect(roleRes.data!.roleKey).toBe('sales_executive');
    });
  });

  // ============================================================================
  // 3. ACTION RUNNER ORCHESTRATION & STEP TELEMETRY
  // ============================================================================

  describe('3. Action Runner Orchestrator', () => {
    it('executes node end-to-end, resolving variables and storing step output in contextData', async () => {
      // Seed execution in store
      const execId = 'exec_full_001';
      executionsStore.set(execId, {
        id: execId,
        organisationId: TENANT_ALPHA,
        status: 'running',
        contextData: {
          trigger: {
            customer: { id: 'cust_apex_01' },
            deal: { totalAmount: 45000 },
          },
        },
      });

      const node = {
        nodeKey: 'generate_billing_invoice',
        nodeType: 'action',
        domainAdapter: 'finance',
        actionName: 'create_invoice',
        config: {
          domainAdapter: 'finance',
          actionName: 'create_invoice',
          params: {
            customerId: '{{trigger.customer.id}}',
            amount: '{{trigger.deal.totalAmount}}',
            currency: 'USD',
          },
          isCompensatable: true,
          compensationHandler: 'void_invoice',
        },
      };

      const result = await actionRunner.executeNode({
        organisationId: TENANT_ALPHA,
        executionId: execId,
        node,
        contextData: executionsStore.get(execId).contextData,
      });

      expect(result.success).toBe(true);
      expect(result.data!.amount).toBe(45000);
      expect(result.data!.customerId).toBe('cust_apex_01');

      // Check step execution checkpointed in Model 284
      expect(stepExecutionsStore.size).toBe(1);
      const stepRecord = Array.from(stepExecutionsStore.values())[0];
      expect(stepRecord.nodeKey).toBe('generate_billing_invoice');
      expect(stepRecord.status).toBe('completed');
      expect(stepRecord.outputData.amount).toBe(45000);

      // Check contextData updated on execution model
      const updatedExec = executionsStore.get(execId);
      expect(updatedExec.contextData.steps.generate_billing_invoice.amount).toBe(45000);

      // Check Saga compensation registered in Model 293
      expect(compensationActionsStore.size).toBe(1);
      const compRecord = Array.from(compensationActionsStore.values())[0];
      expect(compRecord.nodeKey).toBe('generate_billing_invoice');
      expect(compRecord.compensationHandler).toBe('void_invoice');
      expect(compRecord.status).toBe(WORKFLOW_COMPENSATION_STATUS.REGISTERED);
    });

    it('validates action parameters and reports missing required fields', () => {
      const validation = adapterRegistry.validateActionParams('finance', 'create_invoice', {
        // missing customerId and amount
        currency: 'EUR',
      });

      expect(validation.valid).toBe(false);
      expect(validation.errors).toHaveLength(2);
      expect(validation.errors[0]).toContain("Required parameter 'customerId' is missing");
      expect(validation.errors[1]).toContain("Required parameter 'amount' is missing");
    });
  });

  // ============================================================================
  // 4. SAGA COMPENSATION FRAMEWORK & LIFO ROLLBACK
  // ============================================================================

  describe('4. Saga Compensation Framework', () => {
    it('executes registered compensation actions in strict LIFO order upon workflow rollback', async () => {
      const execId = 'exec_rollback_001';
      executionsStore.set(execId, {
        id: execId,
        organisationId: TENANT_ALPHA,
        status: 'running',
        contextData: {},
      });

      // 1. Forward Action 1: Create Invoice
      const comp1 = await compensationService.registerCompensation(
        execId,
        'step_1_invoice',
        'void_invoice',
        { invoiceId: 'inv_1001' },
        true,
      );

      // 2. Forward Action 2: Apply Opportunity Discount
      const comp2 = await compensationService.registerCompensation(
        execId,
        'step_2_discount',
        'remove_discount',
        { opportunityId: 'opp_2002' },
        true,
      );

      // 3. Forward Action 3: Add Contact Tag
      const comp3 = await compensationService.registerCompensation(
        execId,
        'step_3_tag',
        'remove_contact_tag',
        { contactId: 'contact_3003', tag: 'vip' },
        true,
      );

      // Perform Saga Rollback
      const rollbackResult = await compensationService.rollbackExecution(
        execId,
        TENANT_ALPHA,
        'Downstream provisioning failed at step 4',
      );

      expect(rollbackResult.totalCompensations).toBe(3);
      expect(rollbackResult.executedCount).toBe(3);
      expect(rollbackResult.failedCount).toBe(0);
      expect(rollbackResult.status).toBe('compensated');

      // Verify LIFO order: step_3_tag -> step_2_discount -> step_1_invoice
      expect(rollbackResult.details[0].nodeKey).toBe('step_3_tag');
      expect(rollbackResult.details[1].nodeKey).toBe('step_2_discount');
      expect(rollbackResult.details[2].nodeKey).toBe('step_1_invoice');

      // Execution marked compensated
      const finalExec = executionsStore.get(execId);
      expect(finalExec.status).toBe('compensated');
      expect(finalExec.isCompensated).toBe(true);
    });
  });

  // ============================================================================
  // 5. ZERO-TRUST MULTI-TENANT ISOLATION
  // ============================================================================

  describe('5. Zero-Trust Multi-Tenant Isolation', () => {
    it('prevents Tenant Beta from reading or rolling back Tenant Alpha compensations', async () => {
      const execIdAlpha = 'exec_alpha_isolated';
      executionsStore.set(execIdAlpha, {
        id: execIdAlpha,
        organisationId: TENANT_ALPHA,
        status: 'running',
        contextData: {},
      });

      await compensationService.registerCompensation(
        execIdAlpha,
        'step_alpha',
        'void_invoice',
        { invoiceId: 'inv_alpha_1' },
        true,
      );

      // Tenant Beta attempts to get compensations
      await expect(
        compensationService.getCompensations(execIdAlpha, TENANT_BETA),
      ).rejects.toThrow('Workflow execution exec_alpha_isolated not found for this organisation');

      // Tenant Beta attempts to trigger rollback
      await expect(
        compensationService.rollbackExecution(execIdAlpha, TENANT_BETA, 'Malicious rollback attempt'),
      ).rejects.toThrow('Workflow execution exec_alpha_isolated not found for this organisation');
    });
  });
});
