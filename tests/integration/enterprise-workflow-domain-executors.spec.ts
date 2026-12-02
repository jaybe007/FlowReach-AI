/**
 * FLOWREACH AI — PHASE 21, STAGE 6
 * Domain Executors & Action Adapters Comprehensive Integration Test Suite
 * Product of Cloud Current International Limited
 */

import {
  WORKFLOW_DOMAIN_ADAPTER,
  IActionExecutionContext,
  ACTION_ERROR_CODE,
} from '@flowreach/shared';

import { CrmDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/crm-domain.adapter';
import { SalesDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/sales-domain.adapter';
import { MarketingDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/marketing-domain.adapter';
import { FinanceDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/finance-domain.adapter';
import { SupportDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/support-domain.adapter';
import { OperationsDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/operations-domain.adapter';
import { CustomApiDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/custom-api-domain.adapter';
import { HrDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/hr-domain.adapter';

describe('Phase 21 Stage 6: Domain Executors & Action Adapters', () => {
  const TENANT_ID = 'org-tenant-stage6-001';

  let crmAdapter: CrmDomainAdapter;
  let salesAdapter: SalesDomainAdapter;
  let marketingAdapter: MarketingDomainAdapter;
  let financeAdapter: FinanceDomainAdapter;
  let supportAdapter: SupportDomainAdapter;
  let operationsAdapter: OperationsDomainAdapter;
  let customApiAdapter: CustomApiDomainAdapter;
  let hrAdapter: HrDomainAdapter;

  const context: IActionExecutionContext = {
    organisationId: TENANT_ID,
    executionId: 'exec_stage6_test_01',
    nodeKey: 'domain_step',
    contextData: {},
  };

  beforeEach(() => {
    const mockPrisma: any = {
      lead: {
        findFirst: jest.fn().mockResolvedValue({ id: 'lead_1', score: 50 }),
        update: jest.fn().mockResolvedValue({ id: 'lead_1', score: 75 }),
      },
    };

    crmAdapter = new CrmDomainAdapter(mockPrisma);
    salesAdapter = new SalesDomainAdapter(mockPrisma);
    marketingAdapter = new MarketingDomainAdapter(mockPrisma);
    financeAdapter = new FinanceDomainAdapter(mockPrisma);
    supportAdapter = new SupportDomainAdapter(mockPrisma);
    operationsAdapter = new OperationsDomainAdapter(mockPrisma);
    customApiAdapter = new CustomApiDomainAdapter();
    hrAdapter = new HrDomainAdapter(mockPrisma);
  });

  describe('1. CRM Domain Actions', () => {
    it('creates and updates contacts', async () => {
      const createRes = await crmAdapter.executeAction(
        'create_contact',
        { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', company: 'Babbage Analytics' },
        context,
      );
      expect(createRes.success).toBe(true);
      expect(createRes.data!.email).toBe('ada@example.com');
      expect(createRes.data!.status).toBe('active');

      const updateRes = await crmAdapter.executeAction(
        'update_contact',
        { contactId: createRes.data!.contactId, data: { phone: '+44 20 7946 0991' } },
        context,
      );
      expect(updateRes.success).toBe(true);
      expect(updateRes.data!.updatedFields).toContain('phone');
    });

    it('manages companies and accounts', async () => {
      const compRes = await crmAdapter.executeAction(
        'create_company',
        { name: 'Analytical Engines Ltd', industry: 'Computing', annualRevenue: 5000000 },
        context,
      );
      expect(compRes.success).toBe(true);
      expect(compRes.data!.name).toBe('Analytical Engines Ltd');

      const updateComp = await crmAdapter.executeAction(
        'update_company',
        { companyId: compRes.data!.companyId, data: { domain: 'analytical.co.uk' } },
        context,
      );
      expect(updateComp.success).toBe(true);
      expect(updateComp.data!.updatedFields).toContain('domain');
    });

    it('creates leads, assigns account owners, and creates opportunities', async () => {
      const leadRes = await crmAdapter.executeAction(
        'create_lead',
        { firstName: 'Charles', lastName: 'Babbage', email: 'charles@engines.com', company: 'Difference Corp' },
        context,
      );
      expect(leadRes.success).toBe(true);
      expect(leadRes.data!.initialScore).toBe(60);

      const assignRes = await crmAdapter.executeAction(
        'assign_account_owner',
        { accountId: 'acc_99', ownerUserId: 'user_rep_12' },
        context,
      );
      expect(assignRes.success).toBe(true);
      expect(assignRes.data!.ownerUserId).toBe('user_rep_12');

      const oppRes = await crmAdapter.executeAction(
        'create_opportunity',
        { title: 'Difference Engine v2 Deal', accountId: 'acc_99', value: 250000 },
        context,
      );
      expect(oppRes.success).toBe(true);
      expect(oppRes.data!.value).toBe(250000);
    });

    it('retrieves customer info and updates generic CRM records', async () => {
      const custRes = await crmAdapter.executeAction('get_customer_info', { customerId: 'cust_77' }, context);
      expect(custRes.success).toBe(true);
      expect(custRes.data!.found).toBe(true);

      const recRes = await crmAdapter.executeAction(
        'update_crm_record',
        { recordType: 'deal', recordId: 'deal_101', fields: { customStage: 'Board Review' } },
        context,
      );
      expect(recRes.success).toBe(true);
      expect(recRes.data!.recordType).toBe('deal');
    });
  });

  describe('2. Sales Domain Actions', () => {
    it('creates, updates quotes, and generates invoices', async () => {
      const quoteRes = await salesAdapter.executeAction(
        'create_quotation',
        { opportunityId: 'opp_55', amount: 85000, currency: 'USD' },
        context,
      );
      expect(quoteRes.success).toBe(true);
      expect(quoteRes.data!.quoteNumber).toMatch(/^QT-/);
      expect(quoteRes.data!.amount).toBe(85000);

      const updateQuote = await salesAdapter.executeAction(
        'update_quotation',
        { quoteId: quoteRes.data!.quoteId, status: 'approved' },
        context,
      );
      expect(updateQuote.success).toBe(true);
      expect(updateQuote.data!.status).toBe('approved');

      const invRes = await salesAdapter.executeAction(
        'generate_invoice',
        { opportunityId: 'opp_55', amount: 85000, customerEmail: 'billing@client.com' },
        context,
      );
      expect(invRes.success).toBe(true);
      expect(invRes.data!.invoiceNumber).toMatch(/^INV-/);
      expect(invRes.data!.status).toBe('issued');
    });

    it('manages sales orders and assigns sales representatives', async () => {
      const orderRes = await salesAdapter.executeAction(
        'create_sales_order',
        { quoteId: 'qt_1', customerAccountId: 'acc_99', totalAmount: 85000 },
        context,
      );
      expect(orderRes.success).toBe(true);
      expect(orderRes.data!.status).toBe('confirmed');

      const updateOrder = await salesAdapter.executeAction(
        'update_sales_order',
        { orderId: orderRes.data!.orderId, status: 'fulfilled' },
        context,
      );
      expect(updateOrder.success).toBe(true);
      expect(updateOrder.data!.status).toBe('fulfilled');

      const repRes = await salesAdapter.executeAction(
        'assign_sales_rep',
        { opportunityId: 'opp_55', repUserId: 'user_rep_01' },
        context,
      );
      expect(repRes.success).toBe(true);
      expect(repRes.data!.repUserId).toBe('user_rep_01');
    });
  });

  describe('3. Marketing Domain Actions', () => {
    it('creates, updates campaigns, and manages subscribers', async () => {
      const campRes = await marketingAdapter.executeAction(
        'create_campaign',
        { name: 'Q4 Global Outreach', channel: 'email', budget: 15000 },
        context,
      );
      expect(campRes.success).toBe(true);
      expect(campRes.data!.name).toBe('Q4 Global Outreach');

      const updateCamp = await marketingAdapter.executeAction(
        'update_campaign',
        { campaignId: campRes.data!.campaignId, data: { status: 'active' } },
        context,
      );
      expect(updateCamp.success).toBe(true);

      const subRes = await marketingAdapter.executeAction(
        'manage_subscriber',
        { email: 'subscriber@domain.com', status: 'subscribed', lists: ['enterprise_news'] },
        context,
      );
      expect(subRes.success).toBe(true);
      expect(subRes.data!.status).toBe('subscribed');
    });

    it('removes from audience, pauses campaigns, and retrieves performance data', async () => {
      const remRes = await marketingAdapter.executeAction(
        'remove_from_audience',
        { segmentId: 'seg_churntarget', contactId: 'cnt_123' },
        context,
      );
      expect(remRes.success).toBe(true);

      const pauseRes = await marketingAdapter.executeAction(
        'pause_campaign',
        { campaignId: 'cmp_99', reason: 'Content revision' },
        context,
      );
      expect(pauseRes.success).toBe(true);
      expect(pauseRes.data!.status).toBe('paused');

      const perfRes = await marketingAdapter.executeAction(
        'get_campaign_performance',
        { campaignId: 'cmp_99' },
        context,
      );
      expect(perfRes.success).toBe(true);
      expect(perfRes.data!.sent).toBeGreaterThan(0);
    });
  });

  describe('4. Finance Domain Actions', () => {
    it('creates transaction requests, checks status, and manages invoice status', async () => {
      const txRes = await financeAdapter.executeAction(
        'create_transaction_request',
        { accountId: 'acc_77', amount: 12500, currency: 'USD', description: 'Licensing expansion' },
        context,
      );
      expect(txRes.success).toBe(true);
      expect(txRes.data!.status).toBe('pending_approval');

      const payStat = await financeAdapter.executeAction(
        'get_payment_status',
        { paymentId: 'pay_9981' },
        context,
      );
      expect(payStat.success).toBe(true);
      expect(payStat.data!.status).toBe('captured');

      const updInv = await financeAdapter.executeAction(
        'update_invoice_status',
        { invoiceId: 'inv_101', status: 'paid' },
        context,
      );
      expect(updInv.success).toBe(true);
      expect(updInv.data!.status).toBe('paid');
    });

    it('logs expenses, retrieves financial summaries, and enforces payment approval tokens', async () => {
      const expRes = await financeAdapter.executeAction(
        'create_expense',
        { amount: 450, category: 'Travel', merchant: 'Delta Air Lines' },
        context,
      );
      expect(expRes.success).toBe(true);
      expect(expRes.data!.category).toBe('Travel');

      const sumRes = await financeAdapter.executeAction('get_financial_summary', {}, context);
      expect(sumRes.success).toBe(true);
      expect(sumRes.data!.totalInvoiced).toBe(125000);

      // Verify rejection of unauthorized disbursement without appr_ token
      const unauthDisb = await financeAdapter.executeAction(
        'initiate_approved_payment',
        { paymentId: 'pay_1', approvalToken: 'invalid_token', amount: 5000 },
        context,
      );
      expect(unauthDisb.success).toBe(false);
      expect(unauthDisb.errorCode).toBe(ACTION_ERROR_CODE.PERMISSION_DENIED);

      // Verify verified approval token succeeds
      const authDisb = await financeAdapter.executeAction(
        'initiate_approved_payment',
        { paymentId: 'pay_1', approvalToken: 'appr_valid_signoff_2026', amount: 5000 },
        context,
      );
      expect(authDisb.success).toBe(true);
      expect(authDisb.data!.status).toBe('disbursed');
    });
  });

  describe('5. Customer Support Actions', () => {
    it('updates ticket status, assigns agents, fetches info, and sends notifications', async () => {
      const updTicket = await supportAdapter.executeAction(
        'update_ticket_status',
        { ticketId: 'tkt_123', status: 'resolved' },
        context,
      );
      expect(updTicket.success).toBe(true);
      expect(updTicket.data!.status).toBe('resolved');

      const assignAgent = await supportAdapter.executeAction(
        'assign_ticket_agent',
        { ticketId: 'tkt_123', agentUserId: 'agent_clara' },
        context,
      );
      expect(assignAgent.success).toBe(true);
      expect(assignAgent.data!.agentUserId).toBe('agent_clara');

      const infoRes = await supportAdapter.executeAction(
        'get_ticket_info',
        { ticketId: 'tkt_123' },
        context,
      );
      expect(infoRes.success).toBe(true);

      const notifRes = await supportAdapter.executeAction(
        'send_customer_notification',
        { ticketId: 'tkt_123', message: 'Your support ticket has been resolved.', channel: 'email' },
        context,
      );
      expect(notifRes.success).toBe(true);
      expect(notifRes.data!.delivered).toBe(true);
    });
  });

  describe('6. HR Domain Actions', () => {
    it('updates employee records, creates/assigns tasks, updates leave, and sends notices', async () => {
      const updEmp = await hrAdapter.executeAction(
        'update_employee_record',
        { employeeId: 'emp_01', fields: { department: 'AI Research' } },
        context,
      );
      expect(updEmp.success).toBe(true);

      const taskRes = await hrAdapter.executeAction(
        'create_onboarding_task',
        { employeeId: 'emp_01', title: 'Complete SOC2 Security Training' },
        context,
      );
      expect(taskRes.success).toBe(true);

      const assignTask = await hrAdapter.executeAction(
        'assign_employee_task',
        { taskId: taskRes.data!.taskId, assigneeId: 'mgr_dave' },
        context,
      );
      expect(assignTask.success).toBe(true);

      const leaveRes = await hrAdapter.executeAction(
        'update_leave_request',
        { requestId: 'leave_88', status: 'approved' },
        context,
      );
      expect(leaveRes.success).toBe(true);
      expect(leaveRes.data!.status).toBe('approved');

      const hrNotif = await hrAdapter.executeAction(
        'send_hr_notification',
        { employeeId: 'emp_01', message: 'Your leave has been approved' },
        context,
      );
      expect(hrNotif.success).toBe(true);

      const infoRes = await hrAdapter.executeAction('get_employee_info', { employeeId: 'emp_01' }, context);
      expect(infoRes.success).toBe(true);
      expect(infoRes.data!.active).toBe(true);
    });
  });

  describe('7. Operations Domain Actions', () => {
    it('manages operational tasks, approvals, and business processes', async () => {
      const taskRes = await operationsAdapter.executeAction(
        'create_operational_task',
        { title: 'Rotate Database Connection Certificates', priority: 'high' },
        context,
      );
      expect(taskRes.success).toBe(true);
      expect(taskRes.data!.title).toBe('Rotate Database Connection Certificates');

      const assignRes = await operationsAdapter.executeAction(
        'assign_operational_task',
        { taskId: taskRes.data!.taskId, assigneeId: 'eng_lead' },
        context,
      );
      expect(assignRes.success).toBe(true);

      const statusRes = await operationsAdapter.executeAction(
        'update_operational_task_status',
        { taskId: taskRes.data!.taskId, status: 'completed' },
        context,
      );
      expect(statusRes.success).toBe(true);

      const apprRes = await operationsAdapter.executeAction(
        'manage_operational_approval',
        { approvalId: 'appr_ops_12', action: 'approve', reason: 'Change window reviewed' },
        context,
      );
      expect(apprRes.success).toBe(true);
      expect(apprRes.data!.decision).toBe('approve');

      const procRes = await operationsAdapter.executeAction(
        'trigger_business_process',
        { processKey: 'database_failover_drill', payload: { cluster: 'us-east-1' } },
        context,
      );
      expect(procRes.success).toBe(true);
      expect(procRes.data!.status).toBe('initiated');
    });
  });
});
