import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Target,
  Clock,
  Award,
  RefreshCw,
  PieChart,
  BarChart,
  Layers,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { SalesCrmAnalyticsResult } from '@flowreach/shared';

export const SalesCrmAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<SalesCrmAnalyticsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      setRefreshing(true);
      const res = await apiClient.get<SalesCrmAnalyticsResult>('/analytics/sales');
      setData(res);
    } catch (err) {
      console.error('Failed to load Sales & CRM analytics', err);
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
          <p className="text-sm text-slate-400">Loading Sales & CRM Analytics...</p>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis ?? [];
  const funnel = data?.funnelStages ?? [];
  const reps = data?.repPerformance ?? [];
  const velocity = data?.salesVelocity;
  const winLoss = data?.winLossBreakdown;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white tracking-tight">Sales & CRM Analytics</h1>
            <Badge variant="brand">Pipeline Intelligence</Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Conversion funnel progression, sales velocity equation modeling, and rep productivity leaderboard.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={refreshing}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.key} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{kpi.name}</span>
              <Badge variant={kpi.status === 'healthy' ? 'success' : kpi.status === 'warning' ? 'warning' : 'neutral'}>
                {kpi.status}
              </Badge>
            </div>
            <div className="text-2xl font-bold text-white">
              {kpi.unit === 'usd'
                ? `$${kpi.currentValue.toLocaleString()}`
                : kpi.unit === 'percentage'
                ? `${kpi.currentValue}%`
                : kpi.unit === 'days'
                ? `${kpi.currentValue} Days`
                : kpi.currentValue.toLocaleString()}
            </div>
            <p className="text-[10px] text-slate-400">{kpi.explanation}</p>
          </div>
        ))}
      </div>

      {/* Funnel & Sales Velocity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Visual Pipeline Funnel (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand-400" /> Pipeline Stage Progression & Conversion Funnel
            </h3>
            <span className="text-xs text-slate-400">Total Stages: {funnel.length}</span>
          </div>

          <div className="space-y-3 pt-2">
            {funnel.map((stg) => {
              const maxCount = Math.max(...funnel.map((s) => s.count), 1);
              const pct = Math.max(12, Math.round((stg.count / maxCount) * 100));

              return (
                <div key={stg.stageId} className="bg-slate-950/60 p-3 rounded-lg border border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-brand-500/20 text-brand-400 text-[10px] flex items-center justify-center font-bold">
                        {stg.order + 1}
                      </span>
                      {stg.stageName}
                    </span>
                    <div className="flex items-center gap-4 text-slate-400">
                      <span>{stg.count} Deals</span>
                      <span className="font-bold text-white">${stg.totalValue.toLocaleString()}</span>
                      <span className="text-emerald-400 font-medium">{stg.conversionRate}% conv</span>
                    </div>
                  </div>

                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-600 to-indigo-500 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sales Velocity & Win/Loss (1 Col) */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-indigo-400" /> Sales Velocity Equation
            </h3>
            <p className="text-[11px] text-slate-400 mt-1">
              $V = (L \times W \times S) / T$: Daily expected deal velocity generated by pipeline.
            </p>

            <div className="mt-4 p-4 bg-slate-950/80 border border-slate-800 rounded-lg space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Active Deals (L):</span>
                <span className="font-bold text-white">{velocity?.pipelineOpportunitiesCount}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Win Rate (W):</span>
                <span className="font-bold text-emerald-400">{velocity?.winRate}%</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Avg Deal Size (S):</span>
                <span className="font-bold text-white">${velocity?.averageDealSize.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Avg Cycle Time (T):</span>
                <span className="font-bold text-amber-400">{velocity?.averageCycleDays} Days</span>
              </div>
              <div className="pt-2 border-t border-slate-800 flex justify-between text-sm">
                <span className="font-bold text-slate-200">Velocity Index:</span>
                <span className="font-bold text-brand-400">{velocity?.pipelineVelocityScore}</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-300">Win / Loss Ratio</h4>
            <div className="mt-2 grid grid-cols-2 gap-2 text-center text-xs">
              <div className="bg-emerald-950/30 border border-emerald-800/50 p-2 rounded-lg">
                <div className="text-emerald-400 font-bold">{winLoss?.wonCount} Won</div>
                <div className="text-[10px] text-slate-400">${winLoss?.wonRevenue.toLocaleString()}</div>
              </div>
              <div className="bg-rose-950/30 border border-rose-800/50 p-2 rounded-lg">
                <div className="text-rose-400 font-bold">{winLoss?.lostCount} Lost</div>
                <div className="text-[10px] text-slate-400">${winLoss?.lostRevenue.toLocaleString()}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rep Productivity Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" /> Sales Representative Productivity & SLA Compliance
          </h3>
          <span className="text-xs text-slate-400">Active Reps: {reps.length}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Representative</th>
                <th className="p-3">Deals Won</th>
                <th className="p-3">Revenue Closed</th>
                <th className="p-3">Win Rate</th>
                <th className="p-3">Avg Deal Size</th>
                <th className="p-3">Active Pipeline</th>
                <th className="p-3">Tasks Completed</th>
                <th className="p-3">Task SLA Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {reps.map((r) => (
                <tr key={r.userId} className="hover:bg-slate-800/40 transition-colors">
                  <td className="p-3">
                    <div className="font-semibold text-white">{r.userName}</div>
                    <div className="text-[10px] text-slate-400">{r.userEmail}</div>
                  </td>
                  <td className="p-3 font-medium text-slate-200">{r.dealsClosedWon}</td>
                  <td className="p-3 font-bold text-emerald-400">${r.revenueGenerated.toLocaleString()}</td>
                  <td className="p-3">
                    <Badge variant={r.winRate >= 25 ? 'success' : 'neutral'}>{r.winRate}%</Badge>
                  </td>
                  <td className="p-3 text-slate-300">${r.averageDealSize.toLocaleString()}</td>
                  <td className="p-3 text-slate-300">${r.pipelineValue.toLocaleString()}</td>
                  <td className="p-3 text-slate-300">{r.tasksCompleted}</td>
                  <td className="p-3">
                    <span className={r.taskSlaComplianceRate >= 90 ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>
                      {r.taskSlaComplianceRate}%
                    </span>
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
