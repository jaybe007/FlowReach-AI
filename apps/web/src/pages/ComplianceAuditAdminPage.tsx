// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 14: SECURITY, COMPLIANCE & AUDIT CONSOLE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowUpRight,
  Play,
  Check,
} from 'lucide-react';
import {
  COMPLIANCE_AUDIT_SCOPES,
  ComplianceAuditOverview,
  ComplianceAuditScope,
  CryptoKeyPostureItem,
} from '@flowreach/shared';
import { complianceAuditApi } from '../api/compliance-audit.api';

interface ComplianceAuditAdminPageProps {
  onNavigate: (path: string) => void;
}

type ComplianceTab = 'runs' | 'findings' | 'crypto';

export const ComplianceAuditAdminPage: React.FC<ComplianceAuditAdminPageProps> = ({
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<ComplianceTab>('runs');
  const [scope, setScope] = useState<ComplianceAuditScope>('FULL_COMMERCIAL');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [overview, setOverview] = useState<ComplianceAuditOverview | null>(null);
  const [runs, setRuns] = useState<any[]>([]);
  const [findings, setFindings] = useState<any[]>([]);
  const [posture, setPosture] = useState<CryptoKeyPostureItem[]>([]);

  const loadAll = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ov, r, f, p] = await Promise.all([
        complianceAuditApi.getOverview(),
        complianceAuditApi.listRuns(30),
        complianceAuditApi.listFindings({ limit: 100 }),
        complianceAuditApi.getCryptoPosture(),
      ]);
      setOverview(ov);
      setRuns(r || []);
      setFindings(f || []);
      setPosture(p || []);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Super-administrator privileges are required to view Security & Compliance Audit.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRunAudit = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await complianceAuditApi.executeRun(scope);
      setStatusMsg(
        `Completed audit run ${res.runCode} (${res.status}): ${res.checksPassed} passed, ${res.checksWarned} warned, ${res.checksFailed} failed.`,
      );
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to execute audit run.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-brand-400" />
            Security, Compliance &amp; Financial Audit Console
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Automated double-entry ledger balance checks, invoice snapshot immutability, RBAC least-privilege boundary verification &amp; 6-service fail-closed key posture.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate('/admin/revenue-intelligence')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            Revenue Ledger <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => onNavigate('/admin/console')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            SaaS Console <ArrowUpRight className="w-3 h-3" />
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

      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">Latest Audit Status</div>
            <div className="text-lg font-bold text-white mt-1">
              {overview.latestRunStatus || 'NOT RUN YET'}
            </div>
            <div className="text-[11px] text-brand-300 mt-1">{overview.latestRunCode || '—'}</div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">Open Critical / High</div>
            <div className="text-lg font-bold text-rose-400 mt-1">
              {overview.openCriticalCount} / {overview.openHighCount}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Total Open: {overview.openTotalCount} · Resolved: {overview.resolvedCount}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">Fail-Closed Crypto Services</div>
            <div className="text-lg font-bold text-emerald-400 mt-1">
              {overview.failClosedCryptoServicesCount} / {overview.totalCryptoServicesCount}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Zero JWT_SECRET or static fallbacks</div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">RBAC Least-Privilege</div>
            <div
              className={`text-lg font-bold mt-1 ${
                overview.rbacLeastPrivilegeVerified ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {overview.rbacLeastPrivilegeVerified ? 'VERIFIED' : 'VIOLATION'}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">7-role strict boundary</div>
          </div>
        </div>
      )}

      <div className="p-4 rounded-xl border border-slate-800 bg-surface-900 flex flex-wrap items-center gap-3">
        <select
          value={scope}
          onChange={(e) => setScope(e.target.value as ComplianceAuditScope)}
          className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
        >
          {COMPLIANCE_AUDIT_SCOPES.map((s) => (
            <option key={s} value={s}>
              Scope: {s}
            </option>
          ))}
        </select>
        <button
          onClick={handleRunAudit}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
        >
          <Play className="w-3.5 h-3.5" /> Execute Integrity &amp; Security Audit
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'runs', label: 'Audit Runs & Integrity Checks', icon: ShieldCheck },
            { id: 'findings', label: 'Findings Remediation Queue', icon: ShieldAlert },
            { id: 'crypto', label: 'Fail-Closed Crypto Posture', icon: KeyRound },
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

      {activeTab === 'runs' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Run Code</th>
                <th className="p-3">Scope</th>
                <th className="p-3">Status</th>
                <th className="p-3">Checks (P/W/F)</th>
                <th className="p-3">Findings</th>
                <th className="p-3">Executed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {runs.map((r) => (
                <tr key={r.id}>
                  <td className="p-3 font-mono text-brand-300">{r.runCode}</td>
                  <td className="p-3 text-white">{r.scope}</td>
                  <td className="p-3 font-semibold text-white">{r.status}</td>
                  <td className="p-3 text-slate-300">
                    {r.checksPassed} / {r.checksWarned} / {r.checksFailed} (of {r.checksTotal})
                  </td>
                  <td className="p-3 text-slate-300">{r._count?.findings ?? 0}</td>
                  <td className="p-3 text-slate-400">{new Date(r.executedAt).toLocaleString()}</td>
                </tr>
              ))}
              {runs.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-slate-500">
                    No compliance audit runs recorded yet. Click &quot;Execute Integrity &amp; Security Audit&quot;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'findings' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Finding</th>
                <th className="p-3">Domain / Severity</th>
                <th className="p-3">Details &amp; Guidance</th>
                <th className="p-3">Status / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {findings.map((f) => (
                <tr key={f.id}>
                  <td className="p-3">
                    <div className="font-mono text-brand-300">{f.findingCode}</div>
                    <div className="text-white font-medium">{f.title}</div>
                  </td>
                  <td className="p-3">
                    <div className="text-slate-300">{f.domain}</div>
                    <div className="text-amber-300 font-semibold">{f.severity}</div>
                  </td>
                  <td className="p-3 text-slate-300">
                    <div>{f.description}</div>
                    <div className="text-[11px] text-slate-500 mt-1">{f.remediationGuidance}</div>
                  </td>
                  <td className="p-3">
                    {f.status === 'RESOLVED' ? (
                      <span className="text-emerald-400">Resolved</span>
                    ) : (
                      <button
                        onClick={() =>
                          complianceAuditApi
                            .updateFindingStatus(f.id, 'RESOLVED')
                            .then(loadAll)
                        }
                        className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-700 text-white text-[11px]"
                      >
                        <Check className="w-3 h-3" /> Resolve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {findings.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-slate-500">
                    Zero open compliance findings.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'crypto' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Encryption Service</th>
                <th className="p-3">Mandatory Environment Variable</th>
                <th className="p-3">Fail-Closed Enforced</th>
                <th className="p-3">Runtime Posture</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {posture.map((p) => (
                <tr key={p.serviceName}>
                  <td className="p-3 text-white font-medium">{p.serviceName}</td>
                  <td className="p-3 font-mono text-brand-300">{p.envVarName}</td>
                  <td className="p-3 text-emerald-400">{p.failClosedEnforced ? 'YES (Strict 32-Byte)' : 'NO'}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        p.status === 'READY'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : p.status === 'MISSING_KEY'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
