import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  DollarSign,
  Award,
  BarChart3,
  Calendar,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

export const SalesAnalyticsPage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const [forecast, setForecast] = useState<any>(null);
  const [scorecard, setScorecard] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const fetchAnalyticsData = async () => {
    setLoading(true);
    try {
      const [forecastRes, scoreRes] = await Promise.all([
        apiClient.get<any>('/sales/forecasting'),
        apiClient.get<any>('/sales/analytics/scorecard'),
      ]);
      setForecast(forecastRes);
      setScorecard(scoreRes);
    } catch (err) {
      console.error('Failed to load sales analytics', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">Sales Forecasting & Analytics</h1>
            <Badge variant="brand">Multi-Currency Partitioned</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Probability-weighted pipeline forecasting, revenue projections, and sales rep performance rankings.
          </p>
        </div>
      </div>

      {/* Multi-Currency Pipeline Forecast Cards */}
      {forecast && forecast.byCurrency && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Multi-Currency Pipeline Forecast (Separated by Currency ISO)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(forecast.byCurrency).map(([curr, data]: [string, any]) => (
              <div key={curr} className="bg-surface-900 border border-slate-800 p-5 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                    {curr} Pipeline
                  </span>
                  <Badge variant="brand">{data.openDeals} Open Deals</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                  <div>
                    <div className="text-[11px] text-slate-400">Total Unweighted</div>
                    <div className="text-base font-bold text-white">
                      ${data.unweightedOpenValue.toLocaleString()} {curr}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-slate-400">Probability-Weighted</div>
                    <div className="text-base font-bold text-emerald-400">
                      ${data.weightedExpectedRevenue.toLocaleString()} {curr}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-400 pt-2 flex items-center justify-between">
                  <span>Won Revenue: ${data.wonRevenue.toLocaleString()}</span>
                  <span>Avg Deal: ${data.averageDealSize.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Monthly Projections & Top Reps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Projection */}
        <div className="bg-surface-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand-400" />
            Monthly Revenue Forecast Projections
          </h3>
          {(!forecast || !forecast.monthlyProjection || forecast.monthlyProjection.length === 0) ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No projected close dates logged on open opportunities.
            </div>
          ) : (
            <div className="space-y-2.5">
              {forecast.monthlyProjection.map((m: any, idx: number) => (
                <div key={idx} className="p-3 bg-surface-850 border border-slate-800 rounded-lg flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-white">{m.month}</span>
                    <span className="text-slate-500 text-[11px] ml-2">({m.dealCount} deals closing)</span>
                  </div>
                  <span className="font-bold text-emerald-400">
                    ${m.projectedExpectedValue.toLocaleString()} {m.currency} Expected
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Rep Rankings */}
        <div className="bg-surface-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            Top Performing Sales Representatives
          </h3>
          {(!scorecard || !scorecard.topPerformingReps || scorecard.topPerformingReps.length === 0) ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No closed-won deals logged yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {scorecard.topPerformingReps.map((rep: any, idx: number) => (
                <div key={rep.userId} className="p-3 bg-surface-850 border border-slate-800 rounded-lg flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 font-bold w-4">#{idx + 1}</span>
                    <span className="font-semibold text-white">{rep.userName}</span>
                    <span className="text-[11px] text-slate-400">({rep.wonDealsCount} won deals)</span>
                  </div>
                  <span className="font-bold text-emerald-400">
                    ${rep.wonRevenue.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
