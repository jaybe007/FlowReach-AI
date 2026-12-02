// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: ADMIN ENTERPRISE LICENSING GOVERNANCE CONSOLE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import React, { useEffect, useState } from 'react';
import {
  KeyRound,
  ShieldCheck,
  Server,
  History,
  Plus,
  RefreshCw,
  RotateCw,
  Ban,
  PauseCircle,
  PlayCircle,
  Download,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { EnterpriseLicenceType, LICENCE_TYPES } from '@flowreach/shared';
import { licensingApi } from '../api/licensing.api';

type AdminTab = 'overview' | 'licences' | 'keys' | 'deployments' | 'audit';

export const EnterpriseLicensingAdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [overview, setOverview] = useState<any | null>(null);
  const [licences, setLicences] = useState<any[]>([]);
  const [signingKeys, setSigningKeys] = useState<any[]>([]);
  const [deployments, setDeployments] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Issue licence form state
  const [orgId, setOrgId] = useState('');
  const [customerLegalName, setCustomerLegalName] = useState('');
  const [licenceType, setLicenceType] = useState<EnterpriseLicenceType>('PRIVATE_VPC');
  const [contractReference, setContractReference] = useState('');
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [maxSeats, setMaxSeats] = useState(100);
  const [maxDeployments, setMaxDeployments] = useState(4);
  const [allowOffline, setAllowOffline] = useState(true);
  const [newKeyId, setNewKeyId] = useState('');

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ov, lic, keys, deps, logs] = await Promise.all([
        licensingApi.getAdminOverview(),
        licensingApi.listAllLicences(),
        licensingApi.listSigningKeys(),
        licensingApi.listAllDeployments(),
        licensingApi.listAdminAuditLogs(100),
      ]);
      setOverview(ov);
      setLicences(lic || []);
      setSigningKeys(keys || []);
      setDeployments(deps || []);
      setAuditLogs(logs?.items || []);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to load licensing console data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerateKey = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await licensingApi.createSigningKey({
        keyId: newKeyId.trim() || undefined,
        setAsPrimary: true,
      });
      setNewKeyId('');
      setStatusMsg(`Generated primary Ed25519 signing key '${res.keyId}'.`);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Key generation failed.');
    }
  };

  const handleRotateKey = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await licensingApi.rotateSigningKey({});
      setStatusMsg(`Rotated primary signing key to '${res.keyId}'.`);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Key rotation failed.');
    }
  };

  const handleIssueLicence = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const created = await licensingApi.issueLicence({
        organisationId: orgId.trim(),
        customerLegalName: customerLegalName.trim(),
        licenceType,
        contractReference: contractReference.trim() || undefined,
        expiryDate: new Date(expiryDate).toISOString(),
        maxSeats,
        maxDeployments,
        isOfflineVerificationAllowed: allowOffline,
      });
      setStatusMsg(`Issued Ed25519-signed licence '${created.licenceKey}'.`);
      setOrgId('');
      setCustomerLegalName('');
      setContractReference('');
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to issue licence.');
    }
  };

  const handleDownloadBundle = async (id: string, key: string) => {
    try {
      const bundle = await licensingApi.exportAdminOfflineBundle(id);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${key}.flowreach-licence.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Bundle export failed.');
    }
  };

  const handleLifecycleAction = async (
    action: 'suspend' | 'reactivate' | 'revoke',
    id: string,
  ) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      if (action === 'reactivate') {
        await licensingApi.reactivateLicence(id);
        setStatusMsg('Licence reactivated cleanly.');
      } else if (action === 'suspend') {
        await licensingApi.suspendLicence(id, 'Administrative suspension pending compliance review');
        setStatusMsg('Licence suspended.');
      } else {
        await licensingApi.revokeLicence(id, 'Administrative termination and key invalidation');
        setStatusMsg('Licence permanently revoked and linked deployments blocked.');
      }
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || `Failed to ${action} licence.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-brand-400" />
            Enterprise Licensing Governance
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Ed25519 asymmetric signing keys, enterprise licences, deployment bindings &amp; audit trail.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-200 hover:border-brand-500"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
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

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'overview', label: 'Overview', icon: ShieldCheck },
            { id: 'licences', label: `Licences (${licences.length})`, icon: KeyRound },
            { id: 'keys', label: `Ed25519 Signing Keys (${signingKeys.length})`, icon: RotateCw },
            { id: 'deployments', label: `Deployments (${deployments.length})`, icon: Server },
            { id: 'audit', label: `Audit Trail (${auditLogs.length})`, icon: History },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                isActive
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

      {/* Overview Tab */}
      {activeTab === 'overview' && overview && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-surface-900 border border-slate-800">
              <div className="text-[11px] text-slate-400">Active Licences</div>
              <div className="text-2xl font-bold text-emerald-400 mt-1">{overview.activeLicences}</div>
              <div className="text-[11px] text-slate-500 mt-1">Total issued: {overview.totalLicences}</div>
            </div>
            <div className="p-4 rounded-xl bg-surface-900 border border-slate-800">
              <div className="text-[11px] text-slate-400">Active Nodes</div>
              <div className="text-2xl font-bold text-sky-400 mt-1">{overview.activeDeployments}</div>
              <div className="text-[11px] text-slate-500 mt-1">Expiring &le;30d: {overview.expiringWithin30Days}</div>
            </div>
            <div className="p-4 rounded-xl bg-surface-900 border border-slate-800">
              <div className="text-[11px] text-slate-400">Suspended / Revoked</div>
              <div className="text-2xl font-bold text-amber-400 mt-1">
                {overview.suspendedLicences} / {overview.revokedLicences}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Active Signing Keys: {overview.activeSigningKeys}</div>
            </div>
            <div className="p-4 rounded-xl bg-surface-900 border border-slate-800">
              <div className="text-[11px] text-slate-400">Signing Master Key</div>
              <div
                className={`text-sm font-bold mt-2 ${
                  overview.masterKeyConfigured ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {overview.masterKeyConfigured ? 'CONFIGURED (AES-256-GCM)' : 'NOT CONFIGURED'}
              </div>
              {!overview.masterKeyConfigured && overview.masterKeyReason && (
                <div className="text-[10px] text-rose-300 mt-1">{overview.masterKeyReason}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Licences Tab */}
      {activeTab === 'licences' && (
        <div className="space-y-6">
          <form
            onSubmit={handleIssueLicence}
            className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-4"
          >
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-brand-400" />
              Issue Cryptographically Signed Enterprise Licence
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={orgId}
                onChange={(e) => setOrgId(e.target.value)}
                placeholder="Organisation ID (UUID)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                required
                value={customerLegalName}
                onChange={(e) => setCustomerLegalName(e.target.value)}
                placeholder="Customer Legal Entity Name"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <select
                value={licenceType}
                onChange={(e) => setLicenceType(e.target.value as EnterpriseLicenceType)}
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              >
                {Object.entries(LICENCE_TYPES).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={contractReference}
                onChange={(e) => setContractReference(e.target.value)}
                placeholder="Contract Reference (e.g. MSA-2026-001)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={maxSeats}
                  onChange={(e) => setMaxSeats(Number(e.target.value))}
                  placeholder="Max Seats"
                  className="w-1/2 px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
                />
                <input
                  type="number"
                  min={1}
                  value={maxDeployments}
                  onChange={(e) => setMaxDeployments(Number(e.target.value))}
                  placeholder="Max Nodes"
                  className="w-1/2 px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={allowOffline}
                  onChange={(e) => setAllowOffline(e.target.checked)}
                />
                Allow Signed Offline Licence Bundle Export
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
              >
                Issue Signed Licence
              </button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Licence Key</th>
                  <th className="p-3">Organisation / Entity</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Quotas</th>
                  <th className="p-3">Expiry</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {licences.map((lic) => (
                  <tr key={lic.id} className="hover:bg-surface-950/50">
                    <td className="p-3 font-mono text-brand-300">{lic.licenceKey}</td>
                    <td className="p-3">
                      <div className="text-white font-medium">{lic.customerLegalName}</div>
                      <div className="text-[10px] text-slate-400">{lic.organisation?.name || lic.organisationId}</div>
                    </td>
                    <td className="p-3 text-slate-300">{lic.licenceType}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-200">
                        {lic.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300">
                      {lic.maxSeats} seats &middot; {lic.maxDeployments} nodes
                    </td>
                    <td className="p-3 text-slate-300">{String(lic.expiryDate).slice(0, 10)}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleDownloadBundle(lic.id, lic.licenceKey)}
                          title="Export Offline JSON Bundle"
                          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        {lic.status === 'ACTIVE' && (
                          <button
                            onClick={() => handleLifecycleAction('suspend', lic.id)}
                            title="Suspend Licence"
                            className="p-1.5 rounded bg-slate-800 hover:bg-amber-900/40 text-amber-300"
                          >
                            <PauseCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {lic.status === 'SUSPENDED' && (
                          <button
                            onClick={() => handleLifecycleAction('reactivate', lic.id)}
                            title="Reactivate Licence"
                            className="p-1.5 rounded bg-slate-800 hover:bg-emerald-900/40 text-emerald-300"
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {lic.status !== 'REVOKED' && (
                          <button
                            onClick={() => handleLifecycleAction('revoke', lic.id)}
                            title="Permanently Revoke"
                            className="p-1.5 rounded bg-slate-800 hover:bg-rose-900/40 text-rose-400"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {licences.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-slate-500">
                      No enterprise licences issued yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Signing Keys Tab */}
      {activeTab === 'keys' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl bg-surface-900 border border-slate-800">
            <input
              type="text"
              value={newKeyId}
              onChange={(e) => setNewKeyId(e.target.value)}
              placeholder="Optional Key ID (auto-generated if empty)"
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white flex-1 min-w-[220px]"
            />
            <button
              onClick={handleGenerateKey}
              className="px-3 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Generate Primary Ed25519 Key
            </button>
            <button
              onClick={handleRotateKey}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-amber-300 flex items-center gap-1.5"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Rotate Primary Key
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {signingKeys.map((k) => (
              <div key={k.id} className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-mono text-xs text-white font-semibold">
                    {k.keyId}{' '}
                    {k.isPrimary && (
                      <span className="ml-2 px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                        PRIMARY
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {k.algorithm} &middot; {k.status} &middot; {k.licenceCount ?? 0} licences
                  </span>
                </div>
                <pre className="p-2 rounded bg-surface-950 text-[10px] text-slate-400 overflow-x-auto">
                  {k.publicKeyPem}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Deployments Tab */}
      {activeTab === 'deployments' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Node / Cluster</th>
                <th className="p-3">Licence Key</th>
                <th className="p-3">Environment</th>
                <th className="p-3">Reported Usage</th>
                <th className="p-3">Last Heartbeat</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {deployments.map((d) => (
                <tr key={d.id}>
                  <td className="p-3">
                    <div className="text-white font-medium">{d.deploymentName}</div>
                    <div className="text-[10px] font-mono text-slate-500">{d.nodeFingerprint.slice(0, 20)}...</div>
                  </td>
                  <td className="p-3 font-mono text-brand-300">{d.licence?.licenceKey || d.licenceId}</td>
                  <td className="p-3 text-slate-300">{d.environmentType}</td>
                  <td className="p-3 text-slate-300">
                    {d.activeSeatsReported} seats &middot; {d.monthlyExecutionsReported} execs
                  </td>
                  <td className="p-3 text-slate-400">
                    {d.lastHeartbeatAt ? new Date(d.lastHeartbeatAt).toLocaleString() : 'Never'}
                  </td>
                  <td className="p-3 text-slate-200">{d.status}</td>
                </tr>
              ))}
              {deployments.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    No active deployment nodes registered.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Audit Log Tab */}
      {activeTab === 'audit' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Timestamp</th>
                <th className="p-3">Action</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="p-3 text-slate-400">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="p-3 font-mono text-brand-300">{log.action}</td>
                  <td className="p-3 text-slate-300">
                    {log.actorType} {log.actorId ? `(${log.actorId.slice(0, 12)})` : ''}
                  </td>
                  <td className="p-3 font-mono text-[11px] text-slate-400">
                    {JSON.stringify(log.details)}
                  </td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-slate-500">
                    No licensing audit events logged yet.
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
