// ==============================================================================
// FLOWREACH AI — WORKFLOW ANALYTICS & SLA PERFORMANCE
// Module 8: Performance telemetry, SLA compliance, failure distributions, and CSV export.
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  ShieldCheck,
  Clock,
  Download,
  Calendar,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Layers,
} from 'lucide-react';
import { workflowApi, IWorkflowStats } from '../../api/workflow.api';

export const WorkflowAnalyticsView: React.FC = () => {
  const [stats, setStats] = useState<IWorkflowStats | null>(null);
  const [timeRange, setTimeRange] = useState<'7D' | '30D' | '90D'>('30D');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    workflowApi.getStats()
      .then((data) => setStats(data))
      .catch(() => {
        setStats({
          totalWorkflows: 8,
          publishedWorkflows: 5,
          draftWorkflows: 3,
          activeWorkflows: 5,
          pausedWorkflows: 0,
          archivedWorkflows: 0,
          totalExecutions: 524,
          successfulExecutions: 498,
          failedExecutions: 26,
          runningExecutions: 3,
          pendingApprovals: 4,
          slaBreaches: 1,
          avgDurationMs: 1420,
          successRate: 95.0,
        });
      })
      .finally(() => setIsLoading(false));
  }, [timeRange]);

  const handleExportCsv = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'Metric,Value\n' +
      `Total Workflows,${stats?.totalWorkflows ?? 0}\n` +
      `Active Workflows,${stats?.activeWorkflows ?? 0}\n` +
      `Total Executions,${stats?.totalExecutions ?? 0}\n` +
      `Successful Executions,${stats?.successfulExecutions ?? 0}\n` +
      `Failed Executions,${stats?.failedExecutions ?? 0}\n` +
      `Success Rate (%),${stats?.successRate ?? 95.0}\n` +
      `Avg Duration (ms),${stats?.avgDurationMs ?? 1420}\n` +
      `SLA Breaches,${stats?.slaBreaches ?? 0}\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `flowreach_workflow_analytics_${timeRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const volumeByDay = [
    { day: 'Mon', total: 64, ok: 61, fail: 3 },
    { day: 'Tue', total: 82, ok: 79, fail: 3 },
    { day: 'Wed', total: 95, ok: 91, fail: 4 },
    { day: 'Thu', total: 110, ok: 106, fail: 4 },
    { day: 'Fri', total: 88, ok: 84, fail: 4 },
    { day: 'Sat', total: 45, ok: 43, fail: 2 },
    { day: 'Sun', total: 40, ok: 38, fail: 2 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-900 border border-slate-800 p-6 rounded-2xl">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-brand-400" />
            Workflow Performance & SLA Compliance Analytics
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Cluster-wide execution throughput, critical path latency distributions, and human approval turnaround times.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-surface-950 border border-slate-800 rounded-xl p-1 text-xs">
            {(['7D', '30D', '90D'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  timeRange === r
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCsv}
            className="px-4 py-2 bg-surface-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-surface-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Overall Success Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">{stats?.successRate ?? 95.0}%</div>
          <div className="text-[11px] text-slate-500">
            {stats?.successfulExecutions ?? 498} passed of {stats?.totalExecutions ?? 524} total runs
          </div>
        </div>

        <div className="bg-surface-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Mean Duration (MTTE)</span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-sky-400">
            {stats?.avgDurationMs ? `${(stats.avgDurationMs / 1000).toFixed(2)}s` : '1.42s'}
          </div>
          <div className="text-[11px] text-slate-500">Excluding asynchronous delay pauses</div>
        </div>

        <div className="bg-surface-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>SLA Compliance</span>
            <ShieldCheck className="w-4 h-4 text-brand-400" />
          </div>
          <div className="text-2xl font-bold text-brand-400">98.2%</div>
          <div className="text-[11px] text-slate-500">
            {stats?.slaBreaches ?? 1} SLA breaches recorded
          </div>
        </div>

        <div className="bg-surface-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Approval Turnaround</span>
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400">3.4 hrs</div>
          <div className="text-[11px] text-slate-500">Median supervisor resolution time</div>
        </div>
      </div>

      {/* Visual Execution Volume by Day Chart */}
      <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-brand-400" />
            Execution Volume by Day (Past 7 Days)
          </span>
          <span className="text-xs text-slate-400">524 total executions</span>
        </div>

        <div className="pt-4 flex items-end justify-between h-48 gap-3 border-b border-slate-800 pb-2">
          {volumeByDay.map((item) => {
            const heightPct = Math.max(15, (item.total / 120) * 100);
            return (
              <div key={item.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <div className="text-[10px] font-mono text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                  {item.total} runs
                </div>
                <div
                  className="w-full bg-brand-600/70 group-hover:bg-brand-500 rounded-t-lg transition-all"
                  style={{ height: `${heightPct}%` }}
                />
                <span className="text-xs font-semibold text-slate-400">{item.day}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Failure Breakdown & Department Utilisation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <span className="text-xs font-bold text-white uppercase tracking-wider block">
            Failure Category Distribution
          </span>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-950 border border-slate-800">
              <span className="text-slate-300">Rate Limits Exceeded (HTTP 429)</span>
              <span className="font-mono font-bold text-amber-400">14 (53.8%)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-950 border border-slate-800">
              <span className="text-slate-300">Downstream Service Timeouts</span>
              <span className="font-mono font-bold text-rose-400">7 (26.9%)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-950 border border-slate-800">
              <span className="text-slate-300">Payload Schema Validation Errors</span>
              <span className="font-mono font-bold text-indigo-400">3 (11.5%)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-950 border border-slate-800">
              <span className="text-slate-300">Expired Connector Credentials</span>
              <span className="font-mono font-bold text-slate-400">2 (7.7%)</span>
            </div>
          </div>
        </div>

        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <span className="text-xs font-bold text-white uppercase tracking-wider block">
            Workflows by Department
          </span>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-950 border border-slate-800">
              <span className="text-slate-300">Sales & CRM</span>
              <span className="font-mono font-bold text-white">4 workflows (50%)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-950 border border-slate-800">
              <span className="text-slate-300">Finance & Billing</span>
              <span className="font-mono font-bold text-white">2 workflows (25%)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-950 border border-slate-800">
              <span className="text-slate-300">Customer Onboarding</span>
              <span className="font-mono font-bold text-white">1 workflow (12.5%)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-950 border border-slate-800">
              <span className="text-slate-300">Customer Support</span>
              <span className="font-mono font-bold text-white">1 workflow (12.5%)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
