import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Award,
  Sparkles,
  BarChart3,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Brain,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import {
  ExecutiveIntelligenceSummary,
  AnalyticsKpiCard,
} from '@flowreach/shared';

export const ExecutiveIntelligenceDashboardPage: React.FC = () => {
  const [data, setData] = useState<ExecutiveIntelligenceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('monthly');
  const [refreshing, setRefreshing] = useState(false);

  const fetchExecutiveData = async () => {
    try {
      setRefreshing(true);
      const res = await apiClient.get<ExecutiveIntelligenceSummary>('/analytics/executive', {
        periodType: period,
      });
      setData(res);
    } catch (err) {
      console.error('Failed to load executive intelligence', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchExecutiveData();
  }, [period]);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
          <p className="text-sm text-slate-400">Loading Executive Decision Intelligence...</p>
        </div>
      </div>
    );
  }

  const kpis = data?.kpiCards ?? [];
  const insight = data?.aiExecutiveInsight;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white tracking-tight">Executive Intelligence Dashboard</h1>
            <Badge variant="brand">Phase 9 Enterprise BI</Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Audited cross-functional performance, period-over-period delta analysis, and grounded AI decision intelligence.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
            {['monthly', 'quarterly', 'yearly'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 rounded-md capitalize font-medium transition-all ${
                  period === p ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            onClick={fetchExecutiveData}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi) => {
          const isUp = kpi.trend === 'up';
          return (
            <div
              key={kpi.key}
              className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col justify-between hover:border-slate-700 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {kpi.name}
                </span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-medium flex items-center gap-0.5 ${
                    isUp ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                  }`}
                >
                  {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {kpi.changePercentage != null ? `${kpi.changePercentage}%` : ''}
                </span>
              </div>

              <div className="mt-3">
                <div className="text-xl font-bold text-white">
                  {kpi.unit === 'usd'
                    ? `$${kpi.currentValue.toLocaleString()}`
                    : kpi.unit === 'percentage'
                    ? `${kpi.currentValue}%`
                    : kpi.currentValue.toLocaleString()}
                </div>
                <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">{kpi.explanation}</p>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                <span>Status:</span>
                <Badge
                  variant={
                    kpi.status === 'healthy'
                      ? 'success'
                      : kpi.status === 'warning'
                      ? 'warning'
                      : kpi.status === 'critical'
                      ? 'danger'
                      : 'neutral'
                  }
                >
                  {kpi.status}
                </Badge>
              </div>
            </div>
          );
        })}
      </div>

      {/* Grounded AI Decision Intelligence Insight */}
      {insight && (
        <div className="bg-gradient-to-r from-brand-950/40 via-slate-900 to-indigo-950/40 border border-brand-500/30 rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-brand-500/20 text-brand-400 flex items-center justify-center">
                <Brain className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                Executive Decision Intelligence
                <Badge variant="brand">Grounded Evidence (Confidence: {insight.confidence}%)</Badge>
              </h2>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Zero-Hallucination Semantic Audit</span>
            </div>
          </div>

          <p className="text-xs font-semibold text-brand-300">{insight.headline}</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Key Observations */}
            <div className="bg-slate-950/50 border border-slate-800/80 rounded-lg p-3 space-y-2">
              <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Key Observations
              </div>
              <ul className="space-y-1.5 text-slate-400 text-[11px]">
                {insight.keyObservations.map((obs, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-emerald-400">•</span>
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Risk Factors */}
            <div className="bg-slate-950/50 border border-slate-800/80 rounded-lg p-3 space-y-2">
              <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Risk Factors
              </div>
              <ul className="space-y-1.5 text-slate-400 text-[11px]">
                {insight.riskFactors.map((rf, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-amber-400">•</span>
                    <span>{rf}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Strategic Recommendations */}
            <div className="bg-slate-950/50 border border-slate-800/80 rounded-lg p-3 space-y-2">
              <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-indigo-400" /> Strategic Recommendations
              </div>
              <ul className="space-y-1.5 text-slate-400 text-[11px]">
                {insight.strategicRecommendations.map((rec, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-indigo-400">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Historical Revenue Trend & Funnel Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Trajectory */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-400" /> Confirmed Revenue Trajectory (6 Months)
            </h3>
            <span className="text-xs text-slate-400">Audited USD</span>
          </div>

          <div className="space-y-3 pt-2">
            {data?.revenueTrend.map((pt) => {
              const maxVal = Math.max(...(data?.revenueTrend.map((p) => p.value) || [1]));
              const pct = Math.round((pt.value / maxVal) * 100);
              return (
                <div key={pt.date} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-medium">{pt.label || pt.date}</span>
                    <span className="font-bold text-white">${pt.value.toLocaleString()}</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Funnel & CS Retention Summary */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-brand-400" /> Operational Funnel & Retention Ratios
            </h3>
            <span className="text-xs text-slate-400">Period Metrics</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-950/60 p-3.5 rounded-lg border border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium">Sales Funnel Conversion</span>
              <div className="text-lg font-bold text-white mt-1">
                {data?.salesFunnelSummary.overallConversionRate}%
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                {data?.salesFunnelSummary.totalDealsWon} won from {data?.salesFunnelSummary.totalLeads} total leads
              </p>
            </div>

            <div className="bg-slate-950/60 p-3.5 rounded-lg border border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium">Avg Sales Cycle</span>
              <div className="text-lg font-bold text-white mt-1">
                {data?.salesFunnelSummary.averageSalesCycleDays} Days
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Elapsed lead to deal close</p>
            </div>

            <div className="bg-slate-950/60 p-3.5 rounded-lg border border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium">Net Revenue Retention (NRR)</span>
              <div className="text-lg font-bold text-emerald-400 mt-1">
                {data?.csRetentionSummary.netRetentionRate}%
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Expansion vs Gross Churn</p>
            </div>

            <div className="bg-slate-950/60 p-3.5 rounded-lg border border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium">At-Risk Accounts</span>
              <div className="text-lg font-bold text-rose-400 mt-1">
                {data?.csRetentionSummary.atRiskAccountsCount}
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Requiring proactive intervention</p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Data Freshness:</span>
            <span className="font-mono text-slate-300">
              {data?.freshnessTimestamp ? new Date(data.freshnessTimestamp).toLocaleTimeString() : 'Live'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
