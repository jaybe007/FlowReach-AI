import React, { useState, useEffect } from 'react';
import {
  Brain,
  Cpu,
  Coins,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Zap,
  ShieldCheck,
  Activity,
  Layers,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { AiOperationsAnalyticsResult } from '@flowreach/shared';

export const AiOperationsAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AiOperationsAnalyticsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      setRefreshing(true);
      const res = await apiClient.get<AiOperationsAnalyticsResult>('/analytics/ai-operations');
      setData(res);
    } catch (err) {
      console.error('Failed to load AI Operations analytics', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
          <p className="text-sm text-slate-400">Loading AI Operations & Cost Audit...</p>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis ?? [];
  const exec = data?.executionBreakdown;
  const models = data?.modelTokenUsage ?? [];
  const workflows = data?.workflowAutomationMetrics;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white tracking-tight">AI Operations & Cost Analytics</h1>
            <Badge variant="brand">Autonomous Infrastructure</Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Token consumption telemetry, model expenditure audits, and human-in-the-loop approval rates.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={refreshing}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh Audit
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.key} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{kpi.name}</span>
              <Badge variant={kpi.status === 'healthy' ? 'success' : 'neutral'}>{kpi.status}</Badge>
            </div>
            <div className="text-2xl font-bold text-white">
              {kpi.unit === 'usd'
                ? `$${kpi.currentValue.toLocaleString()}`
                : kpi.unit === 'percentage'
                ? `${kpi.currentValue}%`
                : kpi.currentValue.toLocaleString()}
            </div>
            <p className="text-[10px] text-slate-400">{kpi.explanation}</p>
          </div>
        ))}
      </div>

      {/* Execution Reliability & Human Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agent Execution Reliability */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-brand-400" /> Autonomous Agent Reliability Breakdown
            </h3>
            <Badge variant="success">98.5% Target SLA</Badge>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400">Total Executions</span>
              <div className="text-lg font-bold text-white mt-1">{exec?.totalExecutions}</div>
            </div>
            <div className="bg-emerald-950/20 p-3 rounded-lg border border-emerald-800/40">
              <span className="text-[10px] text-emerald-400">Successful Runs</span>
              <div className="text-lg font-bold text-emerald-400 mt-1">{exec?.successfulExecutions}</div>
            </div>
            <div className="bg-rose-950/20 p-3 rounded-lg border border-rose-800/40">
              <span className="text-[10px] text-rose-400">Failed Runs</span>
              <div className="text-lg font-bold text-rose-400 mt-1">{exec?.failedExecutions}</div>
            </div>
          </div>

          <div className="bg-slate-950/60 p-3.5 rounded-lg border border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-300">Mean Step Duration:</span>
            <span className="font-mono font-bold text-white">{exec?.averageDurationSeconds}s</span>
          </div>
        </div>

        {/* Human-in-the-Loop Governance */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Human-in-the-Loop Governance
            </h3>
            <span className="text-xs text-slate-400">Security Gate</span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs bg-slate-950/60 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-400">Active Orchestration Workflows:</span>
              <span className="font-bold text-white">{workflows?.activeWorkflows}</span>
            </div>
            <div className="flex items-center justify-between text-xs bg-slate-950/60 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-400">Approval Requests Processed:</span>
              <span className="font-bold text-white">{workflows?.approvalsRequested}</span>
            </div>
            <div className="flex items-center justify-between text-xs bg-slate-950/60 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-400">Human Approval Rate:</span>
              <span className="font-bold text-emerald-400">{workflows?.approvalRate}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Model Token Consumption Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400" /> Audited Model Token Consumption & Expenditure
          </h3>
          <span className="text-xs text-slate-400">Pricing Matrix Audited</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Model Name</th>
                <th className="p-3">Input Tokens</th>
                <th className="p-3">Output Tokens</th>
                <th className="p-3">Total Tokens</th>
                <th className="p-3">Audited Cost (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {models.map((m) => (
                <tr key={m.modelName} className="hover:bg-slate-800/40 transition-colors">
                  <td className="p-3 font-mono font-semibold text-brand-300">{m.modelName}</td>
                  <td className="p-3 text-slate-300">{m.inputTokens.toLocaleString()}</td>
                  <td className="p-3 text-slate-300">{m.outputTokens.toLocaleString()}</td>
                  <td className="p-3 font-bold text-white">{m.totalTokens.toLocaleString()}</td>
                  <td className="p-3 font-mono font-bold text-emerald-400">${m.costUsd.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
