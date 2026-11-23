import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import {
  BarChart3,
  Search,
  Building,
  Bookmark,
  UserPlus,
  ShieldCheck,
  Compass,
  ArrowRight,
  RefreshCw,
  Globe,
  PieChart,
} from 'lucide-react';
import { IDiscoveryDashboardMetrics } from '@flowreach/shared';

interface DiscoveryDashboardPageProps {
  onNavigate: (path: string) => void;
}

export const DiscoveryDashboardPage: React.FC<DiscoveryDashboardPageProps> = ({
  onNavigate,
}) => {
  const [metrics, setMetrics] = useState<IDiscoveryDashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    setIsLoading(true);
    try {
      const data = await api.get<IDiscoveryDashboardMetrics>(
        '/discovery/analytics/dashboard',
      );
      setMetrics(data);
    } catch (err: any) {
      console.error('Failed to load discovery analytics:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-slate-400">
        <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-xs">Loading Discovery Analytics & Financial Quota...</p>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Searches Executed',
      value: metrics?.totalSearches ?? 0,
      sub: `${metrics?.successfulSearches ?? 0} successful`,
      icon: Search,
      color: 'text-brand-400',
    },
    {
      label: 'Businesses Discovered',
      value: metrics?.totalBusinessesDiscovered ?? 0,
      sub: 'Globally indexed',
      icon: Building,
      color: 'text-sky-400',
    },
    {
      label: 'Saved Lead Profiles',
      value: metrics?.totalSavedBusinesses ?? 0,
      sub: 'In team roster',
      icon: Bookmark,
      color: 'text-amber-400',
    },
    {
      label: 'Converted Prospects',
      value: metrics?.totalProspectsConverted ?? 0,
      sub: 'Phase 3 CRM ready',
      icon: UserPlus,
      color: 'text-emerald-400',
    },
  ];

  const quotaPercent = Math.min(
    100,
    Math.round(
      (((metrics?.monthlyQuota || 500) - (metrics?.remainingSearchAllowance || 0)) /
        (metrics?.monthlyQuota || 500)) *
        100,
    ),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-brand-500/10 text-brand-400 rounded-lg">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              Discovery Intelligence & Quota
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time telemetry, geographic spread, and data provider financial tracking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadMetrics}
            className="p-2 bg-surface-900 hover:bg-surface-800 text-slate-400 hover:text-white rounded-lg border border-slate-800 transition-all"
            title="Refresh metrics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('/discovery')}
            className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg shadow-sm shadow-brand-600/30 flex items-center gap-1.5 transition-all"
          >
            <Compass className="w-3.5 h-3.5" />
            Discovery Studio
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              className="p-5 bg-surface-950 border border-slate-800/80 rounded-xl shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {stat.label}
                </span>
                <Icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <div className="text-2xl font-black text-white">{stat.value}</div>
              <div className="text-[11px] text-slate-400 font-medium">{stat.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Quota Progress Meter */}
      <div className="p-5 bg-surface-950 border border-slate-800/80 rounded-xl shadow-sm space-y-3">
        <div className="flex items-center justify-between text-xs">
          <div>
            <span className="font-bold text-white">Monthly Discovery Allowance:</span>{' '}
            <span className="text-slate-400">
              {metrics?.remainingSearchAllowance} of {metrics?.monthlyQuota || 500} searches remaining
            </span>
          </div>
          <span className="font-bold text-brand-400">{quotaPercent}% Consumed</span>
        </div>

        <div className="w-full h-2 bg-surface-900 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-600 to-sky-500 rounded-full transition-all duration-500"
            style={{ width: `${quotaPercent}%` }}
          />
        </div>
      </div>

      {/* Geographic & Industry Distribution Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Country Breakdown */}
        <div className="p-5 bg-surface-950 border border-slate-800/80 rounded-xl shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Globe className="w-4 h-4 text-brand-400" />
            Businesses Discovered by Country
          </h2>

          {metrics?.businessesByCountry && metrics.businessesByCountry.length > 0 ? (
            <div className="space-y-3">
              {metrics.businessesByCountry.map((c) => (
                <div key={c.countryCode} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      {c.countryName} ({c.countryCode})
                    </span>
                    <span className="font-mono text-slate-400">{c.count}</span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-900 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-500 rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((c.count / (metrics.totalBusinessesDiscovered || 1)) * 100),
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">No geographic data collected yet.</p>
          )}
        </div>

        {/* Industry Breakdown */}
        <div className="p-5 bg-surface-950 border border-slate-800/80 rounded-xl shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <PieChart className="w-4 h-4 text-sky-400" />
            Top Discovered Industry Sectors
          </h2>

          {metrics?.businessesByIndustry && metrics.businessesByIndustry.length > 0 ? (
            <div className="space-y-3">
              {metrics.businessesByIndustry.map((ind) => (
                <div key={ind.categoryCode} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{ind.categoryName}</span>
                    <span className="font-mono text-slate-400">{ind.count}</span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-900 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-500 rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (ind.count / (metrics.totalBusinessesDiscovered || 1)) * 100,
                          ),
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">No industry breakdown data collected yet.</p>
          )}
        </div>
      </div>

      {/* Recent Searches Table */}
      <div className="p-5 bg-surface-950 border border-slate-800/80 rounded-xl shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Search className="w-4 h-4 text-brand-400" />
          Recent Search Operations
        </h2>

        {metrics?.recentSearches && metrics.recentSearches.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-surface-900/80 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-800">
                <tr>
                  <th className="px-4 py-2.5">Query</th>
                  <th className="px-4 py-2.5">Provider</th>
                  <th className="px-4 py-2.5">Location</th>
                  <th className="px-4 py-2.5">Found</th>
                  <th className="px-4 py-2.5">Latency</th>
                  <th className="px-4 py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {metrics.recentSearches.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-900/40">
                    <td className="px-4 py-2.5 font-semibold text-white">
                      {s.queryText}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {s.providerCode}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {s.cityOrRegion || 'Global'}, {s.countryCode || '—'}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-emerald-400">
                      {s.totalFound}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400 font-mono">
                      {s.executionTimeMs}ms
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {new Date(s.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic">No search logs yet.</p>
        )}
      </div>
    </div>
  );
};
