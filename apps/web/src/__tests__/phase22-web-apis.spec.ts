// ==============================================================================
// FLOWREACH AI — PHASE 22 WEB API CLIENTS UNIT TESTS
// Owner: Cloud Current International Limited
// ==============================================================================

import { apiClient } from '../api/client';
import { collectionsDunningApi } from '../api/collections-dunning.api';
import { complianceAuditApi } from '../api/compliance-audit.api';
import { customerPortalApi } from '../api/customer-portal.api';
import { enterpriseContractsApi } from '../api/enterprise-contracts.api';
import { licensingApi } from '../api/licensing.api';
import { revenueIntelligenceApi } from '../api/revenue-intelligence.api';
import { saasAdminConsoleApi } from '../api/saas-admin-console.api';

describe('Phase 22 Web API Clients (Stages 8-14)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('routes Enterprise Licensing (Stage 8) requests to /licensing/* endpoints', async () => {
    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValue([]);
    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValue({ valid: true });
    const delSpy = jest.spyOn(apiClient, 'delete').mockResolvedValue({ deactivated: true });

    await licensingApi.listMyLicences();
    await licensingApi.verifyLicenceKey('FR-ENT-2026');
    await licensingApi.deactivateMyDeployment('dep-1');

    expect(getSpy).toHaveBeenCalledWith('/licensing/licences');
    expect(postSpy).toHaveBeenCalledWith('/licensing/verify', { licenceKey: 'FR-ENT-2026' });
    expect(delSpy).toHaveBeenCalledWith('/licensing/deployments/dep-1');
  });

  it('routes Customer Self-Service Portal (Stage 9) requests accurately', async () => {
    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValue({});
    const patchSpy = jest.spyOn(apiClient, 'patch').mockResolvedValue({});
    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValue({});

    await customerPortalApi.getOverview();
    await customerPortalApi.setDefaultPaymentMethod('pm-9');
    await customerPortalApi.createTicket({
      category: 'BILLING',
      priority: 'HIGH',
      subject: 'Invoice clarification',
      description: 'Need VAT breakdown',
    });

    expect(getSpy).toHaveBeenCalledWith('/portal/overview');
    expect(patchSpy).toHaveBeenCalledWith('/portal/payment-methods/pm-9/default', {});
    expect(postSpy).toHaveBeenCalledWith('/portal/support/tickets', expect.objectContaining({ subject: 'Invoice clarification' }));
  });

  it('routes SaaS Admin Console (Stage 10) maker-checker & overview endpoints accurately', async () => {
    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValue({});
    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValue({});

    await saasAdminConsoleApi.getOverview();
    await saasAdminConsoleApi.reviewApproval('appr-1', 'APPROVED', 'Verified');

    expect(getSpy).toHaveBeenCalledWith('/admin/console/overview');
    expect(postSpy).toHaveBeenCalledWith('/admin/console/approvals/appr-1/review', {
      decision: 'APPROVED',
      reviewNotes: 'Verified',
    });
  });

  it('routes Revenue Intelligence (Stage 11) ledger & trial balance calls accurately', async () => {
    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValue({});
    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValue({});

    await revenueIntelligenceApi.getTrialBalance({ currency: 'USD', fiscalPeriod: '2026-12' });
    await revenueIntelligenceApi.computeSnapshot({ currency: 'USD', snapshotDate: '2026-12-01' });

    expect(getSpy).toHaveBeenCalledWith('/admin/revenue-intelligence/ledger/trial-balance', {
      currency: 'USD',
      fiscalPeriod: '2026-12',
    });
    expect(postSpy).toHaveBeenCalledWith('/admin/revenue-intelligence/snapshots/compute', {
      currency: 'USD',
      snapshotDate: '2026-12-01',
    });
  });

  it('routes Collections, Renewals & Dunning (Stage 12) calls accurately', async () => {
    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValue({});
    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValue({});

    await collectionsDunningApi.getAging('EUR');
    await collectionsDunningApi.dispatchRenewalReminders(7, true);

    expect(getSpy).toHaveBeenCalledWith('/admin/collections/aging', { currency: 'EUR' });
    expect(postSpy).toHaveBeenCalledWith('/admin/collections/renewals/dispatch-reminders', {
      windowDays: 7,
      dryRun: true,
    });
  });

  it('routes Enterprise Contracts (Stage 13) & Compliance Audit (Stage 14) calls accurately', async () => {
    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValue({});
    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValue({});

    await enterpriseContractsApi.countersignContract('ctr-1', { signedByCustomerName: 'Jane Doe' });
    await enterpriseContractsApi.provisionContract('ctr-1', { targetRegion: 'us-east-1' });
    await complianceAuditApi.getOverview();
    await complianceAuditApi.executeRun('RBAC');

    expect(postSpy).toHaveBeenNthCalledWith(1, '/admin/contracts/ctr-1/countersign', {
      signedByCustomerName: 'Jane Doe',
    });
    expect(postSpy).toHaveBeenNthCalledWith(2, '/admin/contracts/ctr-1/provision', {
      targetRegion: 'us-east-1',
    });
    expect(getSpy).toHaveBeenCalledWith('/admin/compliance-audit/overview');
    expect(postSpy).toHaveBeenNthCalledWith(3, '/admin/compliance-audit/runs', { scope: 'RBAC' });
  });
});
