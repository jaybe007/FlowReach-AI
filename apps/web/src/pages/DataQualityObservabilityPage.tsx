import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Database,
  Activity,
  Layers,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { DataQualitySummaryResult } from '@flowreach/shared';

export const DataQualityObservabilityPage: React.FC = () => {
  const [data, setData] = useState<DataQualitySummaryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAudit = async () => {
    try {
      setRefreshing(true);
      const res = await apiClient.get<DataQualitySummaryResult>('/analytics/data-quality');
      setData(res);
    } catch (err) {
      console.error('Failed to load data quality audit', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAudit();
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
          <p className="text-sm text-slate-400">Executing Data Quality & Freshness Observability Sweep...</p>
        </div>
      </div>
    );
  }

  const checks = data?.checks ?? [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white tracking-tight">Data Quality & Observability Suite</h1>
            <Badge variant={data?.overallStatus === 'healthy' ? 'success' : 'warning'}>
              System {data?.overallStatus?.toUpperCase()}
            </Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Automated integrity sweeps: missing values, orphaned records, calculation consistency, and freshness SLA lag.
          </p>
        </div>

        <button
          onClick={fetchAudit}
          disabled={refreshing}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition-all shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Run Integrity Audit
        </button>
      </div>

      {/* Summary Scorecards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Overall Health</span>
          <div className="text-2xl font-bold text-white flex items-center gap-2">
            {data?.overallStatus === 'healthy' ? (
              <span className="text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-5 h-5" /> 100% Healthy
              </span>
            ) : (
              <span className="text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-5 h-5" /> Warnings Detected
              </span>
            )}
          </div>
          <p className="text-[10px] text-slate-400">Audited across all core platform entities</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Freshness Latency</span>
          <div className="text-2xl font-bold text-brand-400">{data?.freshnessLagMinutes} Minutes</div>
          <p className="text-[10px] text-slate-400">Target Freshness SLA: &lt; 60 Minutes</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Integrity Checks</span>
          <div className="text-2xl font-bold text-white">
            <span className="text-emerald-400">{data?.healthyChecks} Pass</span> / {data?.totalChecks} Total
          </div>
          <p className="text-[10px] text-slate-400">{data?.warningChecks} warnings, {data?.criticalChecks} critical</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Last Audit Execution</span>
          <div className="text-base font-bold text-slate-200 mt-1">
            {data?.inspectedAt ? new Date(data.inspectedAt).toLocaleTimeString() : 'Live'}
          </div>
          <p className="text-[10px] text-slate-400">Real-time background sweep</p>
        </div>
      </div>

      {/* Integrity Checks Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-brand-400" /> Automated Data Observability Check Results
          </h3>
          <span className="text-xs text-slate-400">Total Checks: {checks.length}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Entity Type</th>
                <th className="p-3">Check Description</th>
                <th className="p-3">Type</th>
                <th className="p-3">Issues Found</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {checks.map((chk) => (
                <tr key={chk.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="p-3 font-mono font-semibold text-brand-300">{chk.entityType}</td>
                  <td className="p-3 text-slate-200 max-w-md">{chk.message}</td>
                  <td className="p-3 font-mono text-[11px] text-slate-400">{chk.checkType}</td>
                  <td className="p-3 font-semibold text-white">{chk.issuesCount}</td>
                  <td className="p-3">
                    <Badge
                      variant={
                        chk.status === 'healthy'
                          ? 'success'
                          : chk.status === 'warning'
                          ? 'warning'
                          : 'danger'
                      }
                    >
                      {chk.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
