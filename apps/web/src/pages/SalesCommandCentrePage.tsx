import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  DollarSign,
  Award,
  Clock,
  Sparkles,
  ArrowRight,
  Send,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

interface SalesScorecard {
  winRatePercent: number;
  totalWonCount: number;
  totalLostCount: number;
  totalOpenCount: number;
  averageSalesCycleDays: number;
  salesVelocityUsd: number;
  topPerformingReps: Array<{
    userId: string;
    userName: string;
    wonRevenue: number;
    wonDealsCount: number;
  }>;
}

interface RankedDeal {
  id: string;
  name: string;
  businessName: string;
  stage: string;
  estimatedValue: number;
  currency: string;
  winProbability: number;
  expectedValue: number;
  assignedTo: string;
}

interface AssistantResponse {
  intent: string;
  summary: string;
  insights: string[];
  recommendations: string[];
}

export const SalesCommandCentrePage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const [scorecard, setScorecard] = useState<SalesScorecard | null>(null);
  const [rankedDeals, setRankedDeals] = useState<RankedDeal[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [assistantQuery, setAssistantQuery] = useState<string>('');
  const [assistantLoading, setAssistantLoading] = useState<boolean>(false);
  const [assistantResult, setAssistantResult] = useState<AssistantResponse | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [scoreRes, assistRes] = await Promise.all([
        apiClient.get<SalesScorecard>('/sales/analytics/scorecard'),
        apiClient.post<any>('/sales/ai-assistant/advise', { query: 'deal prioritization' }),
      ]);
      setScorecard(scoreRes);
      if (assistRes && assistRes.groundedData && assistRes.groundedData.rankedOpportunities) {
        setRankedDeals(assistRes.groundedData.rankedOpportunities);
      }
    } catch (err) {
      console.error('Failed to load sales command centre data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAskAssistant = async (customPrompt?: string) => {
    const q = customPrompt || assistantQuery;
    if (!q.trim()) return;
    setAssistantLoading(true);
    try {
      const res = await apiClient.post<AssistantResponse>('/sales/ai-assistant/advise', { query: q });
      setAssistantResult(res);
      setAssistantQuery('');
    } catch (err) {
      console.error('Sales assistant error', err);
    } finally {
      setAssistantLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">Sales Command Centre</h1>
            <Badge variant="brand">Phase 7</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Intelligent pipeline execution, deal strategy advisory, and revenue closing operations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('/sales/pipelines')}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-medium transition shadow-sm flex items-center gap-2"
          >
            Visual Pipeline
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-900 border border-slate-800 p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Win Rate</span>
            <Award className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">
              {scorecard ? `${scorecard.winRatePercent}%` : '--'}
            </span>
            <span className="text-xs text-slate-400">
              ({scorecard?.totalWonCount || 0} won / {(scorecard?.totalWonCount || 0) + (scorecard?.totalLostCount || 0)} closed)
            </span>
          </div>
        </div>

        <div className="bg-surface-900 border border-slate-800 p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Sales Velocity</span>
            <TrendingUp className="w-5 h-5 text-brand-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">
              ${scorecard ? scorecard.salesVelocityUsd.toLocaleString() : '--'}
            </span>
            <span className="text-xs text-slate-400">USD / day</span>
          </div>
        </div>

        <div className="bg-surface-900 border border-slate-800 p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Average Sales Cycle</span>
            <Clock className="w-5 h-5 text-amber-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">
              {scorecard ? `${scorecard.averageSalesCycleDays} Days` : '--'}
            </span>
            <span className="text-xs text-slate-400">lead-to-close</span>
          </div>
        </div>

        <div className="bg-surface-900 border border-slate-800 p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Active Deals</span>
            <DollarSign className="w-5 h-5 text-indigo-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">
              {scorecard?.totalOpenCount ?? '--'}
            </span>
            <span className="text-xs text-slate-400">open opportunities</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Deal Prioritization & Interactive AI Sales Assistant */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Deal Prioritization Ranking */}
        <div className="lg:col-span-2 bg-surface-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Top Deals by Probability-Weighted Revenue</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Calculated strictly via Expected Value = Estimated Deal Value × Stage Win Probability
              </p>
            </div>
            <button
              onClick={() => onNavigate('/sales/pipelines')}
              className="text-xs font-medium text-brand-400 hover:text-brand-300 flex items-center gap-1"
            >
              View Pipeline <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {rankedDeals.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              No active opportunities found. Create your first deal from the Visual Pipeline.
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {rankedDeals.map((deal, idx) => (
                <div
                  key={deal.id}
                  onClick={() => onNavigate(`/sales/opportunities/${deal.id}`)}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-850 px-2 rounded-lg cursor-pointer transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500 w-5">#{idx + 1}</span>
                      <span className="text-sm font-semibold text-white hover:text-brand-400 transition">
                        {deal.name}
                      </span>
                      <span className="text-xs text-slate-400">({deal.businessName})</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 pl-7">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                        {deal.stage}
                      </span>
                      <span>•</span>
                      <span>Rep: {deal.assignedTo}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 sm:text-right pl-7 sm:pl-0">
                    <div>
                      <div className="text-sm font-bold text-emerald-400">
                        ${deal.expectedValue.toLocaleString()} {deal.currency}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        ${deal.estimatedValue.toLocaleString()} ({deal.winProbability}%)
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Interactive AI Sales Assistant */}
        <div className="bg-surface-900 border border-slate-800 rounded-xl p-5 flex flex-col h-full space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">AI Sales Advisor</h3>
              <p className="text-[11px] text-slate-400">Grounded in live database records</p>
            </div>
          </div>

          {/* Quick Prompts */}
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => handleAskAssistant('deal prioritization')}
              className="text-[11px] px-2.5 py-1 bg-surface-800 hover:bg-surface-750 text-slate-300 rounded border border-slate-700 transition"
            >
              Prioritize Deals
            </button>
            <button
              onClick={() => handleAskAssistant('inactive accounts')}
              className="text-[11px] px-2.5 py-1 bg-surface-800 hover:bg-surface-750 text-slate-300 rounded border border-slate-700 transition"
            >
              Inactive Accounts
            </button>
            <button
              onClick={() => handleAskAssistant('obstacles and blockers')}
              className="text-[11px] px-2.5 py-1 bg-surface-800 hover:bg-surface-750 text-slate-300 rounded border border-slate-700 transition"
            >
              Deal Blockers
            </button>
            <button
              onClick={() => handleAskAssistant('proposal quotation preparation')}
              className="text-[11px] px-2.5 py-1 bg-surface-800 hover:bg-surface-750 text-slate-300 rounded border border-slate-700 transition"
            >
              Proposal Prep
            </button>
          </div>

          {/* Assistant Chat Output */}
          <div className="flex-1 bg-surface-950 border border-slate-800 rounded-lg p-3 overflow-y-auto text-xs space-y-3 min-h-[220px]">
            {assistantLoading ? (
              <div className="flex items-center justify-center h-full text-slate-400 gap-2">
                <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                <span>Analyzing pipeline data...</span>
              </div>
            ) : assistantResult ? (
              <div className="space-y-3">
                <div className="font-semibold text-slate-200">{assistantResult.summary}</div>
                {assistantResult.insights.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Insights</span>
                    {assistantResult.insights.map((ins, i) => (
                      <div key={i} className="text-slate-300 flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                        <span>{ins}</span>
                      </div>
                    ))}
                  </div>
                )}
                {assistantResult.recommendations.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Action Plan</span>
                    {assistantResult.recommendations.map((rec, i) => (
                      <div key={i} className="text-slate-400 flex items-start gap-1.5">
                        <ArrowRight className="w-3.5 h-3.5 text-brand-400 mt-0.5 shrink-0" />
                        <span>{rec}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-500 text-center px-4">
                <HelpCircle className="w-6 h-6 mb-2 opacity-50" />
                <p>Click a quick prompt or type a query below to ask about deal blockers, neglected accounts, or strategy.</p>
              </div>
            )}
          </div>

          {/* Input Box */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={assistantQuery}
              onChange={(e) => setAssistantQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAskAssistant()}
              placeholder="Ask about deals, obstacles, inactive accounts..."
              className="flex-1 bg-surface-800 border border-slate-700 text-white text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-brand-500"
            />
            <button
              onClick={() => handleAskAssistant()}
              disabled={assistantLoading || !assistantQuery.trim()}
              className="px-3 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg transition"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
