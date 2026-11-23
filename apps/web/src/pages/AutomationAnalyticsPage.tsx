import React from 'react';
import { BarChart3, Zap, DollarSign, CheckCircle2, Clock, AlertTriangle, Cpu, TrendingUp } from 'lucide-react';

export const AutomationAnalyticsPage: React.FC = () => {
  const metrics = {
    totalExecutions: 842,
    successRatePercent: 99.4,
    pendingApprovals: 3,
    activeWorkflows: 8,
    totalTokens: 148200,
    estimatedCostUsd: 0.124,
    avgExecutionDurationMs: 142,
  };

  const agentBreakdown = [
    { name: 'Business Discovery Agent', runs: 340, tokens: 68000, cost: '$0.048', avgTime: '185ms' },
    { name: 'Lead Qualification Agent', runs: 280, tokens: 42000, cost: '$0.032', avgTime: '120ms' },
    { name: 'Sales Communication Agent', runs: 95, tokens: 19500, cost: '$0.024', avgTime: '140ms' },
    { name: 'Reporting & Analytics Agent', runs: 65, tokens: 11200, cost: '$0.012', avgTime: '95ms' },
    { name: 'CRM Management Agent', runs: 62, tokens: 7500, cost: '$0.008', avgTime: '80ms' },
  ];

  return (
    <div className="p-8 space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <BarChart3 className="w-7 h-7 text-brand-400" />
          Automation & AI Analytics
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Real-time metrics on workflow runs, agent task throughput, AI token consumption, and provider costs.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Executions</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{metrics.totalExecutions.toLocaleString()}</div>
          <div className="text-[11px] text-emerald-400 font-semibold mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            <span>{metrics.successRatePercent}% Success Rate</span>
          </div>
        </div>

        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>AI Token Consumption</span>
            <Cpu className="w-4 h-4 text-brand-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{(metrics.totalTokens / 1000).toFixed(1)}k</div>
          <div className="text-[11px] text-slate-400 mt-1">Prompt & Completion Tokens</div>
        </div>

        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Estimated AI Cost</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 mt-2">${metrics.estimatedCostUsd.toFixed(3)}</div>
          <div className="text-[11px] text-slate-400 mt-1">OpenAI API Incurred Cost</div>
        </div>

        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Pending Approvals</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 mt-2">{metrics.pendingApprovals}</div>
          <div className="text-[11px] text-slate-400 mt-1">Category C Gated Actions</div>
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-white">Agent Throughput & Expenditure Scorecard</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-surface-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Specialised Agent</th>
                <th className="py-3 px-4">Completed Runs</th>
                <th className="py-3 px-4">Tokens Used</th>
                <th className="py-3 px-4">Est. Cost</th>
                <th className="py-3 px-4">Avg Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {agentBreakdown.map((row, idx) => (
                <tr key={idx} className="hover:bg-surface-950/50 transition-colors">
                  <td className="py-3 px-4 font-semibold text-white">{row.name}</td>
                  <td className="py-3 px-4">{row.runs}</td>
                  <td className="py-3 px-4">{row.tokens.toLocaleString()}</td>
                  <td className="py-3 px-4 text-emerald-400 font-semibold">{row.cost}</td>
                  <td className="py-3 px-4 text-slate-400">{row.avgTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
