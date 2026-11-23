import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Users,
  Target,
  RefreshCw,
  Award,
  AlertTriangle,
  Briefcase,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Button } from '../components/common/Button';

interface AnalyticsData {
  totalLeads: number;
  newLeads: number;
  qualifiedLeads: number;
  wonOpportunities: number;
  lostOpportunities: number;
  totalPipelineValue: number;
  closedRevenue: number;
  averageLeadScore: number;
  conversionRatePercent: number;
  overdueTasksCount: number;
  leadsByStage: { stageId: string; stageName: string; color: string; count: number; value: number }[];
  leadsByIndustry: { industry: string; count: number }[];
  leadsBySource: { source: string; count: number }[];
  leadsByRep: { repId: string; repName: string; count: number; wonCount: number; pipelineValue: number }[];
}

interface CrmAnalyticsPageProps {
  onNavigate: (path: string) => void;
}

export const CrmAnalyticsPage: React.FC<CrmAnalyticsPageProps> = ({ onNavigate }) => {
  const [metrics, setMetrics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res: any = await apiClient.request('/crm/analytics/metrics');
      setMetrics(res);
    } catch (err) {
      console.error('Failed to load CRM analytics', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !metrics) {
    return (
      <div className="py-24 text-center text-slate-400">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-3 text-brand-500" />
        Aggregating CRM analytics and revenue projections...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-brand-500" />
              CRM Performance & Revenue Analytics
            </h1>
            <span className="text-[10px] bg-brand-500/10 text-brand-400 font-bold px-2 py-0.5 rounded border border-brand-500/20">
              Live Intelligence
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time pipeline metrics, conversion velocity, deal value forecasting, and team quotas.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchMetrics} className="flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </Button>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-surface-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Leads</span>
            <Users className="w-4 h-4 text-brand-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">{metrics.totalLeads}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.qualifiedLeads} qualified ({Math.round((metrics.qualifiedLeads / (metrics.totalLeads || 1)) * 100)}%)
          </p>
        </div>

        <div className="bg-surface-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Pipeline Value</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-2">
            ${metrics.totalPipelineValue.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Active prospective deals</p>
        </div>

        <div className="bg-surface-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Closed Revenue</span>
            <Award className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400 mt-2">
            ${metrics.closedRevenue.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">{metrics.wonOpportunities} won deals</p>
        </div>

        <div className="bg-surface-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Win Rate</span>
            <Target className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-black text-purple-400 mt-2">
            {metrics.conversionRatePercent}%
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Won / Closed opportunities</p>
        </div>
      </div>

      {/* Stage Breakdown & Distribution */}
      <div className="bg-surface-900/40 border border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-white">
          Pipeline Stage Funnel & Value Breakdown
        </h3>

        <div className="space-y-3">
          {metrics.leadsByStage.map((s) => {
            const pct = metrics.totalLeads > 0 ? (s.count / metrics.totalLeads) * 100 : 0;

            return (
              <div key={s.stageId} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: s.color || '#3b82f6' }}
                    />
                    <span className="font-bold text-white">{s.stageName}</span>
                    <span className="text-slate-400">({s.count} leads)</span>
                  </div>
                  <span className="font-semibold text-emerald-400">
                    ${s.value.toLocaleString()}
                  </span>
                </div>

                <div className="w-full bg-surface-950 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: s.color || '#3b82f6',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2-Column Split: Industry & Rep Performance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top Industries */}
        <div className="bg-surface-900/40 border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-brand-400" />
            Top Lead Industries
          </h3>

          <div className="space-y-2">
            {metrics.leadsByIndustry.map((ind) => (
              <div
                key={ind.industry}
                className="p-2.5 bg-surface-950 rounded-lg border border-slate-800/80 flex items-center justify-between text-xs"
              >
                <span className="font-medium text-slate-300">{ind.industry}</span>
                <span className="font-bold text-brand-400">{ind.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sales Rep Leaderboard */}
        <div className="bg-surface-900/40 border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            Sales Rep Performance
          </h3>

          <div className="space-y-2">
            {metrics.leadsByRep.map((rep) => (
              <div
                key={rep.repId}
                className="p-2.5 bg-surface-950 rounded-lg border border-slate-800/80 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-white">{rep.repName}</span>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {rep.count} assigned &bull; {rep.wonCount} won
                  </p>
                </div>
                <span className="font-black text-emerald-400">
                  ${rep.pipelineValue.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
