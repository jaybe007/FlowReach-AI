import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  AlertTriangle,
  RefreshCw,
  Sliders,
  HelpCircle,
  ShieldAlert,
  Sparkles,
  BarChart2,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { PredictiveForecastingResult } from '@flowreach/shared';

export const PredictiveForecastingPage: React.FC = () => {
  const [metricKey, setMetricKey] = useState('TOTAL_REVENUE');
  const [periodsAhead, setPeriodsAhead] = useState(3);
  const [data, setData] = useState<PredictiveForecastingResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchForecast = async () => {
    try {
      setRefreshing(true);
      const res = await apiClient.get<PredictiveForecastingResult>('/analytics/forecasting', {
        metricKey,
        periodsAhead,
      });
      setData(res);
    } catch (err) {
      console.error('Failed to load predictive forecast', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchForecast();
  }, [metricKey, periodsAhead]);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
          <p className="text-sm text-slate-400">Computing Linear Regression Forecasting Models...</p>
        </div>
      </div>
    );
  }

  const historical = data?.historicalPoints ?? [];
  const forecast = data?.forecastPoints ?? [];
  const allPoints = [...historical, ...forecast];
  const maxVal = Math.max(...allPoints.map((p) => p.confidenceUpper || p.value), 1);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white tracking-tight">Predictive Forecasting & Modeling</h1>
            <Badge variant="brand">Statistical Extrapolation</Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Ordinary Least Squares (OLS) regression modeling, data sufficiency validation, and uncertainty bounds.
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={metricKey}
            onChange={(e) => setMetricKey(e.target.value)}
            className="bg-slate-900 border border-slate-800 text-white text-xs rounded-lg px-3 py-1.5 focus:border-brand-500 outline-none"
          >
            <option value="TOTAL_REVENUE">Confirmed Revenue ($)</option>
            <option value="ARR">Annual Recurring Revenue ($)</option>
            <option value="WIN_RATE">Sales Win Rate (%)</option>
            <option value="DEALS_WON">Closed-Won Deals</option>
            <option value="NEW_LEADS">New Leads Discovered</option>
          </select>

          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300">
            <span>Forecast Horizon:</span>
            <select
              value={periodsAhead}
              onChange={(e) => setPeriodsAhead(Number(e.target.value))}
              className="bg-transparent text-brand-400 font-bold outline-none cursor-pointer"
            >
              <option value={3}>3 Months</option>
              <option value={6}>6 Months</option>
              <option value={12}>12 Months</option>
            </select>
          </div>

          <button
            onClick={fetchForecast}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Recalculate
          </button>
        </div>
      </div>

      {/* Model Parameters & Sufficiency Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-brand-400" /> Model Fit & Statistical Transparency
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{data?.methodologyNote}</p>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={data?.isDataSufficient ? 'success' : 'warning'}>
              {data?.isDataSufficient ? 'Data Sufficient (N ≥ 3)' : 'Data Insufficient'}
            </Badge>
            <Badge variant={data?.trend === 'increasing' ? 'brand' : 'neutral'}>
              Trend: {data?.trend}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
          <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 text-[11px]">Historical Periods Sample (N)</span>
            <div className="text-base font-bold text-white mt-1">{data?.historicalPeriodCount} Months</div>
          </div>
          <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 text-[11px]">Linear Trend Slope (m)</span>
            <div className="text-base font-bold text-brand-400 mt-1">{data?.slope} / period</div>
          </div>
          <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 text-[11px]">Goodness-of-Fit (R²)</span>
            <div className="text-base font-bold text-emerald-400 mt-1">
              {data?.rSquared != null ? `${(data.rSquared * 100).toFixed(1)}%` : 'N/A'}
            </div>
          </div>
          <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 text-[11px]">Confidence Interval (CI)</span>
            <div className="text-base font-bold text-indigo-400 mt-1">95% (±1.96 stdErr)</div>
          </div>
        </div>
      </div>

      {/* Visual Timeline (Historical vs Forecast) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Projected Horizon Timeline ({data?.metricName})</h3>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Historical Actuals
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-500" /> Projected Regression
            </span>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          {allPoints.map((pt, idx) => {
            const isForecast = idx >= historical.length;
            const pct = Math.round((pt.value / maxVal) * 100);

            return (
              <div
                key={pt.date}
                className={`p-3 rounded-lg border space-y-1.5 transition-all ${
                  isForecast
                    ? 'bg-brand-950/20 border-brand-800/40'
                    : 'bg-slate-950/60 border-slate-800/80'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{pt.date}</span>
                    <Badge variant={isForecast ? 'brand' : 'neutral'}>
                      {isForecast ? pt.label : 'Historical Actual'}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-3">
                    {isForecast && pt.confidenceLower != null && pt.confidenceUpper != null && (
                      <span className="text-[10px] text-slate-400">
                        95% Band: [${pt.confidenceLower.toLocaleString()} – ${pt.confidenceUpper.toLocaleString()}]
                      </span>
                    )}
                    <span className="font-bold text-white text-sm">${pt.value.toLocaleString()}</span>
                  </div>
                </div>

                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isForecast
                        ? 'bg-gradient-to-r from-brand-600 to-indigo-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mandatory Disclaimer Box */}
      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl flex items-start gap-3 text-xs text-slate-400">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-300">Methodology & Regulatory Transparency: </span>
          {data?.disclaimer}
        </div>
      </div>
    </div>
  );
};
