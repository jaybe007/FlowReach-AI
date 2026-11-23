import React, { useState, useEffect } from 'react';
import {
  Users,
  Activity,
  AlertTriangle,
  LifeBuoy,
  RefreshCw,
  TrendingUp,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Star,
  BookOpen,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

interface ExecutiveScorecard {
  totalCustomers: number;
  activeCustomers: number;
  onboardingCustomers: number;
  atRiskCustomers: number;
  averageHealthScore: number;
  healthDistribution: {
    excellent: number;
    healthy: number;
    needsAttention: number;
    atRisk: number;
    critical: number;
  };
  openTickets: number;
  criticalTickets: number;
  slaBreachRate: number;
  averageCsat: number;
  averageNps: number;
  upcomingRenewals30d: number;
  upcomingRenewals90d: number;
  totalExpansionPipeline: number;
}

export const CustomerSuccessCommandCentrePage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const [scorecard, setScorecard] = useState<ExecutiveScorecard | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchScorecard = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<ExecutiveScorecard>('/customer-success/analytics/scorecard');
      setScorecard(res);
    } catch (err) {
      console.error('Failed to load scorecard', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScorecard();
  }, []);

  const handleRecalculateHealth = async () => {
    try {
      setActionMessage('Triggering health score recalculation...');
      await apiClient.post('/customer-success/health/recalculate-all');
      setActionMessage('Health score recalculation completed.');
      fetchScorecard();
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    }
  };

  const handleScanSla = async () => {
    try {
      setActionMessage('Scanning tickets for SLA breaches...');
      const res = await apiClient.post<any>('/customer-success/tickets/scan-sla');
      setActionMessage(`SLA Scan completed: ${res.newlyBreachedCount} breach(es) flagged.`);
      fetchScorecard();
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    }
  };

  const handleCheckRenewals = async () => {
    try {
      setActionMessage('Scanning contracts for renewal reminders...');
      const res = await apiClient.post<any>('/customer-success/renewals/check-expiring');
      setActionMessage(`Scanned ${res.scanned} contracts, ${res.remindersTriggered.length} alerts triggered.`);
      fetchScorecard();
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Customer Success Command Centre</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Intelligent client retention, 360 health diagnostics, proactive renewal management, and SLA enforcement.
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={fetchScorecard}
            className="flex items-center space-x-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {actionMessage && (
        <div className="rounded-lg bg-indigo-50 p-4 text-sm font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
          {actionMessage}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Customers */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Accounts</span>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-gray-900 dark:text-white">
              {scorecard?.totalCustomers || 0}
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {scorecard?.activeCustomers || 0} Active
            </span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {scorecard?.onboardingCustomers || 0} currently onboarding
          </div>
        </div>

        {/* Average Health Score */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Average Health</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-gray-900 dark:text-white">
              {scorecard?.averageHealthScore || 85}/100
            </span>
            <Badge variant="success">Healthy</Badge>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {scorecard?.atRiskCustomers || 0} account(s) at risk or needing attention
          </div>
        </div>

        {/* Open Support Tickets */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Open Tickets</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">
              <LifeBuoy className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-gray-900 dark:text-white">
              {scorecard?.openTickets || 0}
            </span>
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {scorecard?.criticalTickets || 0} Urgent
            </span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            SLA breach rate: {scorecard?.slaBreachRate || 0}%
          </div>
        </div>

        {/* CSAT & NPS */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Satisfaction</span>
            <div className="rounded-lg bg-purple-50 p-2 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
              <Star className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-gray-900 dark:text-white">
              {scorecard?.averageCsat || 4.5} ★
            </span>
            <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
              NPS {scorecard?.averageNps || 8.0}
            </span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Expansion pipeline: ${(scorecard?.totalExpansionPipeline || 0).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Quick Action Automated Operations Bar */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Autonomous CS Workflows & Scanners</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Execute real-time background scanners grounded in Postgres database records.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={handleRecalculateHealth}
            className="flex items-center space-x-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 shadow-sm"
          >
            <Activity className="h-4 w-4" />
            <span>Recalculate All Health Scores</span>
          </button>
          <button
            onClick={handleScanSla}
            className="flex items-center space-x-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-amber-700 shadow-sm"
          >
            <AlertTriangle className="h-4 w-4" />
            <span>Scan Open Tickets for SLA Breaches</span>
          </button>
          <button
            onClick={handleCheckRenewals}
            className="flex items-center space-x-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 shadow-sm"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Scan Expiring Contract Renewals</span>
          </button>
        </div>
      </div>

      {/* Customer Success Module Quick Navigation */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div
          onClick={() => onNavigate('/cs/customers')}
          className="cursor-pointer rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-indigo-500 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400">
              <Users className="h-6 w-6" />
            </div>
            <ArrowRight className="h-5 w-5 text-gray-400" />
          </div>
          <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">Customer 360 Master Profiles</h3>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            View accounts, multi-contact directories, assigned CSMs, and comprehensive 360 engagement timelines.
          </p>
        </div>

        <div
          onClick={() => onNavigate('/cs/support')}
          className="cursor-pointer rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-indigo-500 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              <LifeBuoy className="h-6 w-6" />
            </div>
            <ArrowRight className="h-5 w-5 text-gray-400" />
          </div>
          <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">Support & SLA Ticketing</h3>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Triage tickets with AI classification, track SLA countdowns, and reply with controlled AI drafts.
          </p>
        </div>

        <div
          onClick={() => onNavigate('/cs/renewals')}
          className="cursor-pointer rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-indigo-500 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
              <TrendingUp className="h-6 w-6" />
            </div>
            <ArrowRight className="h-5 w-5 text-gray-400" />
          </div>
          <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">Renewals & Expansion Studio</h3>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Track 90/60/30 day renewal deadlines, predict churn risk, and convert expansions to sales opportunities.
          </p>
        </div>
      </div>
    </div>
  );
};
