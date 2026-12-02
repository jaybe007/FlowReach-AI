// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 13: ENTERPRISE CONTRACTS & PROVISIONING PAGE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
  Cpu,
  CalendarClock,
  FilePlus2,
  Check,
  XCircle,
} from 'lucide-react';
import {
  COMMERCIAL_CONTRACT_TYPES,
  CommercialContractType,
  CONTRACT_SLA_TIERS,
  DEPLOYMENT_TOPOLOGIES,
  DeploymentTopology,
  EnterpriseContractsOverview,
} from '@flowreach/shared';
import { enterpriseContractsApi } from '../api/enterprise-contracts.api';

interface EnterpriseContractsAdminPageProps {
  onNavigate: (path: string) => void;
}

type ContractsTab = 'registry' | 'create' | 'provisioning' | 'expiring';

function fmtMinor(minor: string | undefined, currency = 'USD'): string {
  const n = Number(minor || '0') / 100;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

export const EnterpriseContractsAdminPage: React.FC<EnterpriseContractsAdminPageProps> = ({
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<ContractsTab>('registry');
  const [currency, setCurrency] = useState('USD');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [overview, setOverview] = useState<EnterpriseContractsOverview | null>(null);
  const [contracts, setContracts] = useState<any[]>([]);
  const [expiring, setExpiring] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  // Create contract form state
  const [orgId, setOrgId] = useState('');
  const [contractType, setContractType] = useState<CommercialContractType>('MSA');
  const [title, setTitle] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [effectiveDate, setEffectiveDate] = useState('2026-12-01');
  const [terminationDate, setTerminationDate] = useState('2027-12-01');
  const [tcvMinor, setTcvMinor] = useState(2400000);
  const [topology, setTopology] = useState<DeploymentTopology>('CLOUD_DEDICATED');
  const [slaTier, setSlaTier] = useState('99.95%');
  const [seatQuota, setSeatQuota] = useState(100);
  const [monthlyExecQuota, setMonthlyExecQuota] = useState(1000000);

  const loadAll = async (cur = currency) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ov, list, exp, ord] = await Promise.all([
        enterpriseContractsApi.getOverview(cur),
        enterpriseContractsApi.listContracts({ limit: 100 }),
        enterpriseContractsApi.listExpiring(60),
        enterpriseContractsApi.listProvisioningOrders({ limit: 100 }),
      ]);
      setOverview(ov);
      setContracts(list || []);
      setExpiring(exp || []);
      setOrders(ord || []);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Super-administrator access is required to load Enterprise Contracts & Provisioning.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(currency);
  }, [currency]);

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const created = await enterpriseContractsApi.createContract({
        organisationId: orgId.trim(),
        contractType,
        title: title.trim(),
        purchaseOrderNumber: poNumber.trim() || undefined,
        effectiveDate,
        terminationDate,
        totalContractValueMinorUnits: tcvMinor,
        currency,
        deploymentTopology: topology,
        slaUptimeTarget: slaTier,
        seatQuota,
        monthlyExecutionQuota: monthlyExecQuota,
      });
      setTitle('');
      setPoNumber('');
      setStatusMsg(`Drafted Enterprise Contract ${created.contractNumber}.`);
      setActiveTab('registry');
      await loadAll(currency);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to draft contract.');
    }
  };

  const handleCountersign = async (contractId: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const updated = await enterpriseContractsApi.countersignContract(contractId, {
        signedByCustomerName: 'Authorized Customer Officer',
      });
      setStatusMsg(`Countersigned and activated contract ${updated.contractNumber}.`);
      await loadAll(currency);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to activate contract.');
    }
  };

  const handleProvision = async (contractId: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await enterpriseContractsApi.provisionContract(contractId, {
        targetRegion: 'us-east-1',
        issueEnterpriseLicence: true,
      });
      setStatusMsg(
        res.alreadyProvisioned
          ? `Contract already provisioned (${res.order.orderCode}).`
          : `Provisioning completed cleanly (${res.order.orderCode}).`,
      );
      await loadAll(currency);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to provision contract.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-brand-400" />
            Enterprise Contracts &amp; Provisioning Engine
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Enterprise MSAs, SOWs, Purchase Orders, billing milestones, countersignature activation &amp; automated quota/licence provisioning.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-white"
          >
            {['USD', 'EUR', 'GBP', 'NGN'].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            onClick={() => onNavigate('/admin/licensing')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            Licensing <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => onNavigate('/admin/console')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            SaaS Console <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => loadAll(currency)}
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

      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">Active TCV ({overview.currency})</div>
            <div className="text-lg font-bold text-white mt-1">
              {fmtMinor(overview.totalActiveTcvMinorUnits, overview.currency)}
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              Active: {overview.activeContractsCount} · Drafts: {overview.draftContractsCount}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">Expiring Within 60d</div>
            <div className="text-lg font-bold text-amber-300 mt-1">
              {overview.expiringWithin60DaysCount}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              TCV at Risk: {fmtMinor(overview.expiring60dTcvMinorUnits, overview.currency)}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">Scheduled Milestones</div>
            <div className="text-lg font-bold text-brand-300 mt-1">
              {fmtMinor(overview.scheduledMilestonesMinorUnits, overview.currency)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Unbilled installments</div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">Provisioning Orders</div>
            <div className="text-lg font-bold text-white mt-1">
              {overview.completedProvisioningOrdersCount}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Pending: {overview.pendingProvisioningOrdersCount}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'registry', label: 'Contracts Registry', icon: Briefcase },
            { id: 'create', label: 'Create Contract', icon: FilePlus2 },
            { id: 'provisioning', label: 'Provisioning Orders', icon: Cpu },
            { id: 'expiring', label: 'Expiring & Milestones', icon: CalendarClock },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                active
                  ? 'bg-brand-600/20 border-brand-500 text-brand-300'
                  : 'bg-surface-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'registry' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Contract</th>
                <th className="p-3">Organisation</th>
                <th className="p-3">Topology / SLA</th>
                <th className="p-3">TCV</th>
                <th className="p-3">Term</th>
                <th className="p-3">Status &amp; Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {contracts.map((c) => (
                <tr key={c.id}>
                  <td className="p-3">
                    <div className="font-mono text-brand-300">{c.contractNumber}</div>
                    <div className="text-white font-medium">{c.title}</div>
                  </td>
                  <td className="p-3 text-white">{c.organisation?.name || c.organisationId}</td>
                  <td className="p-3 text-slate-300">
                    {c.deploymentTopology} · {c.slaUptimeTarget}
                  </td>
                  <td className="p-3 text-white font-semibold">
                    {fmtMinor(c.totalContractValueMinorUnits, c.currency)}
                  </td>
                  <td className="p-3 text-slate-400">
                    {new Date(c.effectiveDate).toLocaleDateString()} –{' '}
                    {new Date(c.terminationDate).toLocaleDateString()}
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[11px]">
                        {c.status}
                      </span>
                      {['DRAFT', 'PENDING_SIGNATURE'].includes(c.status) && (
                        <button
                          onClick={() => handleCountersign(c.id)}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-700 text-white text-[11px]"
                        >
                          <Check className="w-3 h-3" /> Activate
                        </button>
                      )}
                      {c.status === 'ACTIVE' && (
                        <>
                          <button
                            onClick={() => handleProvision(c.id)}
                            className="flex items-center gap-1 px-2 py-1 rounded bg-brand-600 text-white text-[11px]"
                          >
                            <Cpu className="w-3 h-3" /> Provision
                          </button>
                          <button
                            onClick={() =>
                              enterpriseContractsApi
                                .terminateContract(c.id, 'Terminated by governance administrator.')
                                .then(() => loadAll(currency))
                            }
                            className="flex items-center gap-1 px-2 py-1 rounded bg-rose-800 text-white text-[11px]"
                          >
                            <XCircle className="w-3 h-3" /> Terminate
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {contracts.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-slate-500">
                    No enterprise commercial contracts created yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'create' && (
        <form
          onSubmit={handleCreateContract}
          className="p-4 rounded-xl border border-slate-800 bg-surface-900 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={orgId}
              onChange={(e) => setOrgId(e.target.value)}
              placeholder="Organisation UUID"
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
            <select
              value={contractType}
              onChange={(e) => setContractType(e.target.value as CommercialContractType)}
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            >
              {COMMERCIAL_CONTRACT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              placeholder="Optional PO Number"
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
          </div>
          <input
            type="text"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contract Title (e.g. Global Enterprise Master Services Agreement)"
            className="w-full px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
          />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="date"
              required
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
            <input
              type="date"
              required
              value={terminationDate}
              onChange={(e) => setTerminationDate(e.target.value)}
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
            <input
              type="number"
              required
              min={1}
              value={tcvMinor}
              onChange={(e) => setTcvMinor(Number(e.target.value))}
              placeholder="TCV Minor Units"
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
            <select
              value={topology}
              onChange={(e) => setTopology(e.target.value as DeploymentTopology)}
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            >
              {DEPLOYMENT_TOPOLOGIES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={slaTier}
              onChange={(e) => setSlaTier(e.target.value)}
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            >
              {CONTRACT_SLA_TIERS.map((s) => (
                <option key={s} value={s}>
                  SLA Uptime: {s}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={seatQuota}
              onChange={(e) => setSeatQuota(Number(e.target.value))}
              placeholder="Seat Quota"
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
            <input
              type="number"
              min={1}
              value={monthlyExecQuota}
              onChange={(e) => setMonthlyExecQuota(Number(e.target.value))}
              placeholder="Monthly Execution Quota"
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
          >
            Create Enterprise Contract Draft
          </button>
        </form>
      )}

      {activeTab === 'provisioning' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Order Code</th>
                <th className="p-3">Contract / Org</th>
                <th className="p-3">Region / Topology</th>
                <th className="p-3">Quotas</th>
                <th className="p-3">Licence Provisioned</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="p-3 font-mono text-brand-300">{o.orderCode}</td>
                  <td className="p-3 text-white">
                    {o.contract?.contractNumber || o.contractId} ·{' '}
                    {o.organisation?.name || o.organisationId}
                  </td>
                  <td className="p-3 text-slate-300">
                    {o.targetRegion} ({o.deploymentTopology})
                  </td>
                  <td className="p-3 text-slate-300">
                    {o.seatQuotaAllocated} seats · {o.monthlyExecutionQuotaAllocated} execs/mo
                  </td>
                  <td className="p-3 text-emerald-400">
                    {o.licenceProvisioned ? `Issued (${o.issuedLicenceId})` : 'Quota Only / Pending Key'}
                  </td>
                  <td className="p-3 text-white font-semibold">{o.status}</td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-slate-500">
                    No provisioning orders executed yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'expiring' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Contract Number</th>
                <th className="p-3">Organisation</th>
                <th className="p-3">Termination Date</th>
                <th className="p-3">Auto Renew</th>
                <th className="p-3">TCV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {expiring.map((c) => (
                <tr key={c.id}>
                  <td className="p-3 font-mono text-brand-300">{c.contractNumber}</td>
                  <td className="p-3 text-white">{c.organisation?.name || c.organisationId}</td>
                  <td className="p-3 text-amber-300">
                    {new Date(c.terminationDate).toLocaleDateString()}
                  </td>
                  <td className="p-3 text-slate-300">{c.autoRenew ? 'Yes' : 'No'}</td>
                  <td className="p-3 text-white">
                    {fmtMinor(c.totalContractValueMinorUnits, c.currency)}
                  </td>
                </tr>
              ))}
              {expiring.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-slate-500">
                    No active contracts expiring within 60 days.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
