// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: CUSTOMER ENTERPRISE LICENSING PORTAL PAGE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import React, { useEffect, useState } from 'react';
import {
  KeyRound,
  ShieldCheck,
  Server,
  Download,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { LicenceEnvironmentType, LICENCE_ENVIRONMENTS } from '@flowreach/shared';
import { licensingApi } from '../api/licensing.api';

export const CustomerLicensingPage: React.FC = () => {
  const [licences, setLicences] = useState<any[]>([]);
  const [deployments, setDeployments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<any | null>(null);

  // Activation form
  const [licenceKeyInput, setLicenceKeyInput] = useState('');
  const [deploymentName, setDeploymentName] = useState('');
  const [environmentType, setEnvironmentType] = useState<LicenceEnvironmentType>('production');
  const [hostname, setHostname] = useState('');

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [lics, deps] = await Promise.all([
        licensingApi.listMyLicences(),
        licensingApi.listMyDeployments(),
      ]);
      setLicences(lics || []);
      setDeployments(deps || []);
      if (lics?.length > 0 && !licenceKeyInput) {
        setLicenceKeyInput(lics[0].licenceKey);
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Unable to load enterprise licences.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleVerifyKey = async (key: string) => {
    setErrorMsg(null);
    try {
      const res = await licensingApi.verifyLicenceKey(key);
      setVerifyResult(res);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Verification failed.');
    }
  };

  const handleExportBundle = async (id: string, key: string) => {
    setErrorMsg(null);
    try {
      const bundle = await licensingApi.exportMyOfflineBundle(id);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${key}.flowreach-licence.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Offline bundle export unavailable.');
    }
  };

  const handleActivateNode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await licensingApi.activateDeployment({
        licenceKey: licenceKeyInput.trim(),
        deploymentName: deploymentName.trim(),
        environmentType,
        hostname: hostname.trim() || undefined,
      });
      setDeploymentName('');
      setHostname('');
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Deployment activation failed.');
    }
  };

  const handleDeactivateNode = async (id: string) => {
    setErrorMsg(null);
    try {
      await licensingApi.deactivateMyDeployment(id);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to deactivate node.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-brand-400" />
            Enterprise Licences &amp; Deployments
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Inspect active Ed25519 software licences, bind private/VPC clusters, and export offline verification bundles.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-200"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          {errorMsg}
        </div>
      )}

      {verifyResult && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-start justify-between gap-4 ${
            verifyResult.valid
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          }`}
        >
          <div className="flex items-start gap-2">
            {verifyResult.valid ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="font-semibold">
                {verifyResult.licenceKey} &mdash; {verifyResult.effectiveStatus} ({verifyResult.complianceStatus})
              </div>
              <div className="text-[11px] opacity-85 mt-1">
                Ed25519 Signature: {verifyResult.signatureValid ? 'VALID' : 'INVALID'} &middot; Payload SHA-256:{' '}
                {verifyResult.payloadHashValid ? 'VERIFIED' : 'MISMATCH'} &middot; Days to Expiry:{' '}
                {verifyResult.daysUntilExpiry}
              </div>
              {verifyResult.reasons?.length > 0 && (
                <ul className="list-disc ml-4 mt-1 text-[11px]">
                  {verifyResult.reasons.map((r: string, i: number) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <button onClick={() => setVerifyResult(null)} className="text-[11px] underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Active Licences Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {licences.map((lic) => (
          <div key={lic.id} className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-sm font-bold text-brand-300">{lic.licenceKey}</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {lic.licenceType} &middot; Contract: {lic.contractReference || 'Standard MSA'}
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                {lic.status}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2 rounded bg-surface-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Max Seats</div>
                <div className="text-white font-semibold">{lic.maxSeats}</div>
              </div>
              <div className="p-2 rounded bg-surface-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Max Nodes</div>
                <div className="text-white font-semibold">{lic.maxDeployments}</div>
              </div>
              <div className="p-2 rounded bg-surface-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Expires</div>
                <div className="text-white font-semibold">{String(lic.expiryDate).slice(0, 10)}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={() => handleVerifyKey(lic.licenceKey)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Verify Cryptographic Signature
              </button>
              {lic.isOfflineVerificationAllowed && (
                <button
                  onClick={() => handleExportBundle(lic.id, lic.licenceKey)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-sky-300"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Signed JSON Bundle
                </button>
              )}
            </div>
          </div>
        ))}
        {licences.length === 0 && (
          <div className="p-6 rounded-xl bg-surface-900 border border-slate-800 text-xs text-slate-400 col-span-full">
            No enterprise licences are assigned to your organisation. Contact Cloud Current enterprise sales to provision a dedicated or private deployment licence.
          </div>
        )}
      </div>

      {/* Activate Node Form */}
      <form
        onSubmit={handleActivateNode}
        className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-3"
      >
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-brand-400" />
          Activate Deployment Node
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={licenceKeyInput}
            onChange={(e) => setLicenceKeyInput(e.target.value)}
            placeholder="Licence Key (FLR-ENT-...)"
            className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
          />
          <input
            type="text"
            required
            value={deploymentName}
            onChange={(e) => setDeploymentName(e.target.value)}
            placeholder="Deployment Name (e.g. prod-eu-k8s)"
            className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
          />
          <select
            value={environmentType}
            onChange={(e) => setEnvironmentType(e.target.value as LicenceEnvironmentType)}
            className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
          >
            {LICENCE_ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {env}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={hostname}
            onChange={(e) => setHostname(e.target.value)}
            placeholder="Cluster Hostname (optional)"
            className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
        >
          Activate Node
        </button>
      </form>

      {/* Bound Deployments */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
        <div className="p-3 border-b border-slate-800 text-xs font-semibold text-white flex items-center gap-2">
          <Server className="w-4 h-4 text-brand-400" />
          Bound Deployments ({deployments.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
            <tr>
              <th className="p-3">Deployment</th>
              <th className="p-3">Environment</th>
              <th className="p-3">Fingerprint</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {deployments.map((d) => (
              <tr key={d.id}>
                <td className="p-3 text-white font-medium">{d.deploymentName}</td>
                <td className="p-3 text-slate-300">{d.environmentType}</td>
                <td className="p-3 font-mono text-[11px] text-slate-400">{d.nodeFingerprint.slice(0, 24)}...</td>
                <td className="p-3 text-slate-200">{d.status}</td>
                <td className="p-3">
                  {d.status !== 'DEACTIVATED' && (
                    <button
                      onClick={() => handleDeactivateNode(d.id)}
                      className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-rose-900/40 text-rose-300 text-[11px]"
                    >
                      <Trash2 className="w-3 h-3" />
                      Deactivate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
