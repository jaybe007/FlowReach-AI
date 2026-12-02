// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 10: CLOUD CURRENT SAAS ADMINISTRATION CONSOLE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import React, { useEffect, useState } from 'react';
import {
  Landmark,
  Users,
  ShieldCheck,
  Activity,
  LifeBuoy,
  Eye,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowUpRight,
  Search,
  Check,
  Ban,
  Play,
  StopCircle,
} from 'lucide-react';
import {
  IMPERSONATION_ACCESS_MODES,
  ImpersonationAccessMode,
  MAKER_CHECKER_ACTION_TYPES,
  MakerCheckerActionType,
  SaasAdminExecutiveOverview,
  TenantQuotaAlertItem,
} from '@flowreach/shared';
import { saasAdminConsoleApi } from '../api/saas-admin-console.api';

interface SaasAdminConsolePageProps {
  onNavigate: (path: string) => void;
}

type AdminConsoleTab =
  | 'overview'
  | 'customers'
  | 'approvals'
  | 'usage'
  | 'support'
  | 'impersonation';

function fmtUsdMinor(minor: string | undefined): string {
  const n = Number(minor || '0') / 100;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

export const SaasAdminConsolePage: React.FC<SaasAdminConsolePageProps> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState<AdminConsoleTab>('overview');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [overview, setOverview] = useState<SaasAdminExecutiveOverview | null>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer360, setSelectedCustomer360] = useState<any | null>(null);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [usageAlerts, setUsageAlerts] = useState<TenantQuotaAlertItem[]>([]);
  const [supportTickets, setSupportTickets] = useState<any[]>([]);
  const [impersonations, setImpersonations] = useState<any[]>([]);
  const [auditEvents, setAuditEvents] = useState<any[]>([]);

  // Maker-checker request form
  const [mcActionType, setMcActionType] = useState<MakerCheckerActionType>('REFUND_HIGH_VALUE');
  const [mcTargetType, setMcTargetType] = useState('PaymentTransaction');
  const [mcTargetId, setMcTargetId] = useState('');
  const [mcOrgId, setMcOrgId] = useState('');
  const [mcAmountMinor, setMcAmountMinor] = useState(75000);
  const [mcJustification, setMcJustification] = useState('');

  // Impersonation form
  const [impOrgId, setImpOrgId] = useState('');
  const [impMode, setImpMode] = useState<ImpersonationAccessMode>('READ_ONLY');
  const [impReason, setImpReason] = useState('');
  const [impTicketRef, setImpTicketRef] = useState('');
  const [impTtl, setImpTtl] = useState(30);

  const loadAll = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ov, custs, apps, usage, sup, imps, aud] = await Promise.all([
        saasAdminConsoleApi.getOverview(),
        saasAdminConsoleApi.listCustomers({ search: searchQuery || undefined }),
        saasAdminConsoleApi.listApprovals(),
        saasAdminConsoleApi.getUsageObservability(0),
        saasAdminConsoleApi.listSupportQueue(),
        saasAdminConsoleApi.listImpersonations(),
        saasAdminConsoleApi.listAuditEvents(100),
      ]);
      setOverview(ov);
      setCustomers(custs || []);
      setApprovals(apps || []);
      setUsageAlerts(usage || []);
      setSupportTickets(sup || []);
      setImpersonations(imps || []);
      setAuditEvents(aud?.items || []);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Super-administrator access is required to load Cloud Current SaaS Console.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleLoadCustomer360 = async (orgId: string) => {
    setErrorMsg(null);
    try {
      const c360 = await saasAdminConsoleApi.getCustomer360(orgId);
      setSelectedCustomer360(c360);
      setImpOrgId(orgId);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to inspect Customer 360.');
    }
  };

  const handleRequestApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const created = await saasAdminConsoleApi.requestApproval({
        actionType: mcActionType,
        organisationId: mcOrgId.trim() || undefined,
        targetEntityType: mcTargetType.trim(),
        targetEntityId: mcTargetId.trim(),
        amountMinorUnits: mcAmountMinor || undefined,
        currency: 'USD',
        justification: mcJustification.trim(),
      });
      setMcTargetId('');
      setMcJustification('');
      setStatusMsg(`Submitted Maker-Checker request ${created.referenceCode}.`);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to create approval request.');
    }
  };

  const handleReviewApproval = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await saasAdminConsoleApi.reviewApproval(id, decision);
      setStatusMsg(`Approval ${decision} cleanly.`);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || `Failed to ${decision} request.`);
    }
  };

  const handleStartImpersonation = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const sess = await saasAdminConsoleApi.startImpersonation({
        targetOrganisationId: impOrgId.trim(),
        accessMode: impMode,
        reason: impReason.trim(),
        ticketReference: impTicketRef.trim() || undefined,
        ttlMinutes: impTtl,
      });
      setImpReason('');
      setImpTicketRef('');
      setStatusMsg(`Started audited ${sess.accessMode} session ${sess.sessionCode}.`);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to start impersonation.');
    }
  };

  const handleResolveTicket = async (ticketId: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await saasAdminConsoleApi.resolveSupportTicket(ticketId, {
        status: 'RESOLVED',
        resolutionNotes: 'Resolved by Cloud Current SaaS Operations Team.',
      });
      setStatusMsg('Support ticket resolved.');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to resolve ticket.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Landmark className="w-5 h-5 text-brand-400" />
            Cloud Current SaaS Administration Console
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Cross-tenant Customer 360, executive SaaS telemetry, dual-authorization maker-checker approvals, quota observability &amp; audited support impersonation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate('/admin/subscriptions')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            Subscriptions <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => onNavigate('/admin/payments')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            Payments <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => onNavigate('/admin/tax')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            Tax Engine <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => onNavigate('/admin/licensing')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            Licensing <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={loadAll}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-medium text-white"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'overview', label: 'Executive Overview', icon: Landmark },
            { id: 'customers', label: `Customer 360 (${customers.length})`, icon: Users },
            { id: 'approvals', label: `Maker-Checker (${approvals.length})`, icon: ShieldCheck },
            { id: 'usage', label: `Usage Observability (${usageAlerts.length})`, icon: Activity },
            { id: 'support', label: `Support SLA Queue (${supportTickets.length})`, icon: LifeBuoy },
            { id: 'impersonation', label: `Impersonation & Audit (${impersonations.length})`, icon: Eye },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                active
                  ? 'bg-brand-600/20 text-brand-300 border-brand-500/40'
                  : 'bg-surface-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-surface-900 border border-slate-800">
            <div className="text-[11px] text-slate-400">Estimated MRR / ARR</div>
            <div className="text-xl font-bold text-emerald-400 mt-1">
              {fmtUsdMinor(overview.estimatedMrrMinorUnits)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              ARR: {fmtUsdMinor(overview.estimatedArrMinorUnits)}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-surface-900 border border-slate-800">
            <div className="text-[11px] text-slate-400">Organisations &amp; Subs</div>
            <div className="text-xl font-bold text-white mt-1">
              {overview.totalOrganisations} orgs
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              {overview.activeSubscriptions} active &middot; {overview.trialingSubscriptions} trial &middot;{' '}
              {overview.pastDueSubscriptions} past-due
            </div>
          </div>
          <div className="p-4 rounded-xl bg-surface-900 border border-slate-800">
            <div className="text-[11px] text-slate-400">Pending Approvals &amp; SLAs</div>
            <div className="text-xl font-bold text-amber-400 mt-1">
              {overview.pendingApprovalsCount} pending
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Tickets: {overview.openSupportTicketsCount} open ({overview.slaBreachedTicketsCount} breached)
            </div>
          </div>
          <div className="p-4 rounded-xl bg-surface-900 border border-slate-800">
            <div className="text-[11px] text-slate-400">Collections &amp; Licensing</div>
            <div className="text-xl font-bold text-sky-400 mt-1">
              {fmtUsdMinor(overview.totalCollectedMinorUnits)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              {overview.activeEnterpriseLicences} licences &middot; {overview.activeLicenceDeployments} nodes
            </div>
          </div>
        </div>
      )}

      {activeTab === 'customers' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search organisation name or slug..."
              className="px-3 py-2 rounded-lg bg-surface-900 border border-slate-700 text-xs text-white flex-1"
            />
            <button
              onClick={loadAll}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              Search
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Organisation</th>
                  <th className="p-3">Plan / Sub Status</th>
                  <th className="p-3">Enterprise Licence</th>
                  <th className="p-3">Members / Tickets</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3">
                      <div className="text-white font-semibold">{c.name}</div>
                      <div className="text-[10px] font-mono text-slate-400">{c.slug}</div>
                    </td>
                    <td className="p-3 text-slate-300">
                      {c.currentPlan} ({c.subscriptionStatus})
                    </td>
                    <td className="p-3 font-mono text-brand-300">
                      {c.enterpriseLicenceKey || 'None'}
                    </td>
                    <td className="p-3 text-slate-300">
                      {c.membersCount} members &middot; {c.ticketsCount} tickets
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => handleLoadCustomer360(c.id)}
                        className="px-2.5 py-1 rounded bg-brand-600/20 text-brand-300 border border-brand-500/30 text-[11px]"
                      >
                        Inspect 360
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedCustomer360 && (
            <div className="p-4 rounded-xl bg-surface-900 border border-brand-500/30 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div className="font-bold text-white">
                  Customer 360 &mdash; {selectedCustomer360.name} ({selectedCustomer360.id})
                </div>
                <button
                  onClick={() => setSelectedCustomer360(null)}
                  className="text-[11px] text-slate-400 underline"
                >
                  Close
                </button>
              </div>
              <div className="text-slate-300">
                Country: {selectedCustomer360.countryCode} &middot; Currency: {selectedCustomer360.currency} &middot;
                Subscriptions: {selectedCustomer360.saasSubscriptions?.length ?? 0} &middot; Licences:{' '}
                {selectedCustomer360.enterpriseLicences?.length ?? 0} &middot; Recent Invoices:{' '}
                {selectedCustomer360.saasInvoices?.length ?? 0}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'approvals' && (
        <div className="space-y-4">
          <form
            onSubmit={handleRequestApproval}
            className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-3"
          >
            <h2 className="text-sm font-semibold text-white">
              Request Maker-Checker Dual Authorization
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select
                value={mcActionType}
                onChange={(e) => setMcActionType(e.target.value as MakerCheckerActionType)}
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              >
                {MAKER_CHECKER_ACTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={mcTargetType}
                onChange={(e) => setMcTargetType(e.target.value)}
                placeholder="Target Entity Type"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                required
                value={mcTargetId}
                onChange={(e) => setMcTargetId(e.target.value)}
                placeholder="Target Entity ID"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="number"
                min={0}
                value={mcAmountMinor}
                onChange={(e) => setMcAmountMinor(Number(e.target.value))}
                placeholder="Amount (minor units)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                value={mcOrgId}
                onChange={(e) => setMcOrgId(e.target.value)}
                placeholder="Organisation ID (optional)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                required
                minLength={5}
                value={mcJustification}
                onChange={(e) => setMcJustification(e.target.value)}
                placeholder="Audit justification..."
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white md:col-span-2"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
            >
              Submit Approval Request
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Action / Target</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {approvals.map((a) => (
                  <tr key={a.id}>
                    <td className="p-3 font-mono text-brand-300">{a.referenceCode}</td>
                    <td className="p-3 text-slate-200">
                      <div>{a.actionType}</div>
                      <div className="text-[10px] text-slate-400">
                        {a.targetEntityType}: {a.targetEntityId}
                      </div>
                    </td>
                    <td className="p-3 text-slate-300">
                      {a.amountMinorUnits ? fmtUsdMinor(a.amountMinorUnits) : '—'}
                    </td>
                    <td className="p-3 text-slate-200">{a.status}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        {a.status === 'PENDING' && (
                          <>
                            <button
                              onClick={() => handleReviewApproval(a.id, 'APPROVED')}
                              title="Approve"
                              className="p-1.5 rounded bg-emerald-900/40 text-emerald-300"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleReviewApproval(a.id, 'REJECTED')}
                              title="Reject"
                              className="p-1.5 rounded bg-rose-900/40 text-rose-300"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {a.status === 'APPROVED' && (
                          <button
                            onClick={() => saasAdminConsoleApi.executeApproval(a.id).then(loadAll)}
                            title="Mark Executed"
                            className="p-1.5 rounded bg-sky-900/40 text-sky-300"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'usage' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Organisation</th>
                <th className="p-3">Executions</th>
                <th className="p-3">AI Tokens</th>
                <th className="p-3">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {usageAlerts.map((u) => (
                <tr key={u.organisationId}>
                  <td className="p-3 text-white font-semibold">{u.organisationName}</td>
                  <td className="p-3 text-slate-300">
                    {u.executionsUsed.toLocaleString()} / {u.executionsLimit.toLocaleString()} ({u.executionPct}%)
                  </td>
                  <td className="p-3 text-slate-300">
                    {u.aiTokensUsed.toLocaleString()} / {u.aiTokensLimit.toLocaleString()} ({u.aiTokensPct}%)
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        u.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-300'
                          : u.severity === 'WARNING'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {u.severity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'support' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Ticket #</th>
                <th className="p-3">Organisation</th>
                <th className="p-3">Subject</th>
                <th className="p-3">SLA Tier / Breach</th>
                <th className="p-3">Status</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {supportTickets.map((t) => (
                <tr key={t.id}>
                  <td className="p-3 font-mono text-brand-300">{t.ticketNumber}</td>
                  <td className="p-3 text-white">{t.organisation?.name || t.organisationId}</td>
                  <td className="p-3 text-slate-200">{t.subject}</td>
                  <td className="p-3">
                    {t.slaTier}{' '}
                    {t.isSlaBreached && (
                      <span className="ml-1 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px]">
                        BREACHED
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-slate-300">{t.status}</td>
                  <td className="p-3">
                    {!['RESOLVED', 'CLOSED'].includes(t.status) && (
                      <button
                        onClick={() => handleResolveTicket(t.id)}
                        className="px-2.5 py-1 rounded bg-emerald-600/20 text-emerald-300 text-[11px]"
                      >
                        Resolve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'impersonation' && (
        <div className="space-y-6">
          <form
            onSubmit={handleStartImpersonation}
            className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-3"
          >
            <h2 className="text-sm font-semibold text-white">
              Start Audited Admin Impersonation Session
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={impOrgId}
                onChange={(e) => setImpOrgId(e.target.value)}
                placeholder="Target Organisation ID"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <select
                value={impMode}
                onChange={(e) => setImpMode(e.target.value as ImpersonationAccessMode)}
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              >
                {IMPERSONATION_ACCESS_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={impTicketRef}
                onChange={(e) => setImpTicketRef(e.target.value)}
                placeholder="Support Ticket # (e.g. SUP-...)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="number"
                min={5}
                max={60}
                value={impTtl}
                onChange={(e) => setImpTtl(Number(e.target.value))}
                placeholder="TTL Minutes (5-60)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <input
              type="text"
              required
              minLength={5}
              value={impReason}
              onChange={(e) => setImpReason(e.target.value)}
              placeholder="Audit reason for impersonation..."
              className="w-full px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
            >
              Start Audited Session
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Session</th>
                  <th className="p-3">Target Organisation</th>
                  <th className="p-3">Mode</th>
                  <th className="p-3">Expires</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {impersonations.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-mono text-brand-300">{s.sessionCode}</td>
                    <td className="p-3 text-white">{s.targetOrganisation?.name || s.targetOrganisationId}</td>
                    <td className="p-3 text-slate-300">{s.accessMode}</td>
                    <td className="p-3 text-slate-400">{new Date(s.expiresAt).toLocaleString()}</td>
                    <td className="p-3 text-slate-200">{s.status}</td>
                    <td className="p-3">
                      {s.status === 'ACTIVE' && (
                        <button
                          onClick={() => saasAdminConsoleApi.endImpersonation(s.id).then(loadAll)}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-rose-900/40 text-rose-300 text-[11px]"
                        >
                          <StopCircle className="w-3 h-3" /> End
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <div className="p-3 border-b border-slate-800 text-xs font-semibold text-white">
              SaaS Governance Audit Ledger ({auditEvents.length})
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Category / Action</th>
                  <th className="p-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {auditEvents.map((ev) => (
                  <tr key={ev.id}>
                    <td className="p-3 text-slate-400">{new Date(ev.createdAt).toLocaleString()}</td>
                    <td className="p-3 font-mono text-brand-300">
                      [{ev.category}] {ev.action}
                    </td>
                    <td className="p-3 font-mono text-[11px] text-slate-400">
                      {JSON.stringify(ev.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
