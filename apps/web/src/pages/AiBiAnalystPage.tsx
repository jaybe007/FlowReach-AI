import React, { useState } from 'react';
import {
  Brain,
  Send,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Clock,
  RefreshCw,
  HelpCircle,
  AlertTriangle,
  Lightbulb,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { AiBiAnalystQueryResult } from '@flowreach/shared';

export const AiBiAnalystPage: React.FC = () => {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<AiBiAnalystQueryResult[]>([]);

  const sampleQuestions = [
    'What is our total confirmed revenue and pipeline exposure?',
    'Which customer accounts are at risk of churning and what are the main risk factors?',
    'How are our multichannel outreach campaigns performing across email and Telegram?',
    'What is our autonomous AI agent success rate and monthly token cost?',
    'What is our sales win rate and average deal cycle time?',
  ];

  const handleAsk = async (queryText?: string) => {
    const q = (queryText || question).trim();
    if (!q || loading) return;

    setLoading(true);
    try {
      const res = await apiClient.post<AiBiAnalystQueryResult>('/analytics/ai-analyst/ask', {
        question: q,
      });
      setHistory((prev) => [res, ...prev]);
      setQuestion('');
    } catch (err: any) {
      console.error('Failed to query AI Analyst', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              Natural-Language AI BI Analyst
              <Badge variant="brand">Zero Raw SQL</Badge>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Strictly parameterized semantic business intelligence layer with tenant isolation and grounded evidence.
            </p>
          </div>
        </div>
      </div>

      {/* Query Input Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5 font-medium text-slate-300">
            <Sparkles className="w-4 h-4 text-brand-400" /> Ask any operational, financial, or CRM question:
          </span>
          <span className="flex items-center gap-1 text-[11px] text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" /> Prompt-Injection Defended
          </span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
            placeholder="e.g. What is our current ARR and how many deals did we win this month?"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-brand-500 outline-none transition-all"
          />
          <button
            onClick={() => handleAsk()}
            disabled={loading || !question.trim()}
            className="px-5 py-2.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 transition-all shadow-md shadow-brand-600/20"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Analyze
          </button>
        </div>

        {/* Sample Prompt Pills */}
        <div className="pt-2 flex flex-wrap items-center gap-2">
          <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider flex items-center gap-1">
            <Lightbulb className="w-3 h-3 text-amber-400" /> Suggested:
          </span>
          {sampleQuestions.map((sq, idx) => (
            <button
              key={idx}
              onClick={() => handleAsk(sq)}
              className="text-[11px] bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-md transition-all text-left"
            >
              {sq}
            </button>
          ))}
        </div>
      </div>

      {/* Query Answers Stream */}
      <div className="space-y-4">
        {history.length === 0 && (
          <div className="bg-slate-900/40 border border-slate-800/60 rounded-xl p-8 text-center text-slate-400 text-xs">
            <HelpCircle className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p>No questions submitted yet. Type an executive query above or select one of the suggested prompts.</p>
          </div>
        )}

        {history.map((ans, idx) => (
          <div
            key={idx}
            className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-sm"
          >
            {/* Question Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <span className="text-brand-400">Q:</span> {ans.question}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Badge variant={ans.isSafe ? 'success' : 'danger'}>
                  Intent: {ans.detectedIntent}
                </Badge>
                <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                  <Clock className="w-3 h-3" /> {ans.latencyMs}ms
                </span>
              </div>
            </div>

            {/* Answer Summary */}
            <div className="p-3.5 bg-slate-950/70 rounded-lg border border-slate-800 text-xs leading-relaxed text-slate-200">
              <span className="font-semibold text-brand-300">Executive Synthesis: </span>
              {ans.summary}
            </div>

            {/* Grounded Data Points Cards */}
            {ans.dataPoints.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {ans.dataPoints.map((dp, dpIdx) => (
                  <div key={dpIdx} className="bg-slate-950/50 p-2.5 rounded-lg border border-slate-800/80">
                    <span className="text-[10px] text-slate-400 font-medium block truncate">{dp.label}</span>
                    <span className="text-base font-bold text-white mt-0.5 block">{dp.value}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Grounded Facts List */}
            {ans.groundedFacts.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Grounded Evidence Links:
                </span>
                <ul className="space-y-1 text-slate-400 text-xs">
                  {ans.groundedFacts.map((fact, fIdx) => (
                    <li key={fIdx} className="flex items-start gap-1.5">
                      <span className="text-brand-400">•</span>
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
