import React, { useState, useEffect } from 'react';
import {
  Send,
  Mail,
  MessageSquare,
  Share2,
  RefreshCw,
  PieChart,
  BarChart3,
  CheckCircle,
  HelpCircle,
  ArrowRight,
  Sliders,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import {
  MarketingCampaignAnalyticsResult,
  AttributionModelType,
} from '@flowreach/shared';

export const MarketingCampaignAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<MarketingCampaignAnalyticsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [model, setModel] = useState<AttributionModelType>('linear');
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      setRefreshing(true);
      const res = await apiClient.get<MarketingCampaignAnalyticsResult>('/analytics/marketing', {
        model,
      });
      setData(res);
    } catch (err) {
      console.error('Failed to load Marketing & Campaign analytics', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [model]);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
          <p className="text-sm text-slate-400">Loading Marketing & Outreach Analytics...</p>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis ?? [];
  const channels = data?.channelPerformance ?? [];
  const attribution = data?.attributionModelResults.channels ?? [];
  const campaigns = data?.campaignBreakdown ?? [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white tracking-tight">Marketing & Campaign Analytics</h1>
            <Badge variant="brand">Attribution Modeling</Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Multichannel deliverability, response tracking, and multi-touch attribution (First-Touch, Last-Touch, Linear).
          </p>
        </div>

        {/* Attribution Model Switcher */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-lg text-xs">
          <span className="text-slate-400 px-2 font-medium flex items-center gap-1">
            <Sliders className="w-3.5 h-3.5" /> Attribution Model:
          </span>
          {(['first_touch', 'last_touch', 'linear'] as AttributionModelType[]).map((m) => (
            <button
              key={m}
              onClick={() => setModel(m)}
              className={`px-3 py-1 rounded font-medium capitalize transition-all ${
                model === m ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              {m.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.key} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{kpi.name}</span>
              <Badge variant={kpi.status === 'healthy' ? 'success' : 'warning'}>{kpi.status}</Badge>
            </div>
            <div className="text-2xl font-bold text-white">
              {kpi.unit === 'percentage' ? `${kpi.currentValue}%` : kpi.currentValue.toLocaleString()}
            </div>
            <p className="text-[10px] text-slate-400">{kpi.explanation}</p>
          </div>
        ))}
      </div>

      {/* Channel Performance & Multi-Touch Attribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Deliverability by Channel */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-400" /> Channel Delivery & Reply Ratios
            </h3>
            <span className="text-xs text-slate-400">Multichannel Reach</span>
          </div>

          <div className="space-y-3 pt-2">
            {channels.map((ch) => (
              <div key={ch.channel} className="bg-slate-950/60 p-3.5 rounded-lg border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white capitalize">{ch.channel}</span>
                  <div className="flex items-center gap-3 text-slate-400">
                    <span>{ch.sent} Sent</span>
                    <span className="text-emerald-400">{ch.deliveryRate}% Delivered</span>
                    <span className="text-indigo-400">{ch.replyRate}% Replied</span>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${ch.deliveryRate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Multi-Touch Attribution Results */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-brand-400" /> Revenue Attributed by Channel ({model.replace('_', ' ')})
            </h3>
            <Badge variant="brand">Selected Model</Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-2.5">Channel</th>
                  <th className="p-2.5">Attributed Touch Credit</th>
                  <th className="p-2.5">Attributed Revenue ($)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {attribution.map((ac) => {
                  const credit =
                    model === 'first_touch'
                      ? ac.firstTouchCount
                      : model === 'last_touch'
                      ? ac.lastTouchCount
                      : ac.linearTouchCredit;
                  const rev =
                    model === 'first_touch'
                      ? ac.firstTouchRevenue
                      : model === 'last_touch'
                      ? ac.lastTouchRevenue
                      : ac.linearRevenueCredit;

                  return (
                    <tr key={ac.channel} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-2.5 font-semibold text-white capitalize">{ac.channel}</td>
                      <td className="p-2.5 text-slate-300">{credit}</td>
                      <td className="p-2.5 font-bold text-emerald-400">${rev.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-white">Campaign Performance Breakdown</h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Campaign Name</th>
                <th className="p-3">Status</th>
                <th className="p-3">Messages Sent</th>
                <th className="p-3">Reply Rate</th>
                <th className="p-3">Deals Attributed</th>
                <th className="p-3">Revenue Attributed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {campaigns.map((camp) => (
                <tr key={camp.campaignId} className="hover:bg-slate-800/40 transition-colors">
                  <td className="p-3 font-semibold text-white">{camp.campaignName}</td>
                  <td className="p-3">
                    <Badge variant={camp.status === 'active' ? 'success' : 'neutral'}>{camp.status}</Badge>
                  </td>
                  <td className="p-3 text-slate-300">{camp.sentCount.toLocaleString()}</td>
                  <td className="p-3 font-medium text-emerald-400">{camp.replyRate}%</td>
                  <td className="p-3 text-slate-200">{camp.dealsAttributed}</td>
                  <td className="p-3 font-bold text-emerald-400">${camp.revenueAttributed.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
