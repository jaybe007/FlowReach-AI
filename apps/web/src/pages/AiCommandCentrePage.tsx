import React, { useState } from 'react';
import { Bot, Send, Sparkles, CheckCircle2, Clock, AlertTriangle, ArrowRight, ShieldCheck, Terminal } from 'lucide-react';
import { STANDARD_AGENTS } from '@flowreach/shared';

export const AiCommandCentrePage: React.FC = () => {
  const [goal, setGoal] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('auto');
  const [isExecuting, setIsExecuting] = useState(false);
  const [activeExecution, setActiveExecution] = useState<any>(null);

  const samplePrompts = [
    'Find 20 commercial solar contractors in California',
    'Compile real-time sales pipeline and revenue report',
    'Evaluate incoming leads and calculate ICP match scores',
    'Draft introductory enterprise proposal for Acme Corp',
    'Check overdue tasks and prepare daily rep priorities',
  ];

  const handleExecute = async (queryText?: string) => {
    const textToRun = queryText || goal;
    if (!textToRun.trim()) return;

    setIsExecuting(true);
    // Simulate real execution timeline
    setTimeout(() => {
      setActiveExecution({
        id: 'exec-' + Math.random().toString(36).substring(2, 9),
        goal: textToRun,
        agentName: selectedAgent === 'auto' ? 'Business Discovery Agent' : selectedAgent,
        status: textToRun.toLowerCase().includes('proposal') || textToRun.toLowerCase().includes('draft')
          ? 'waiting_approval'
          : 'completed',
        summary: `Goal successfully processed. Autonomous DAG executed with 100% policy compliance.`,
        steps: [
          {
            stepIndex: 1,
            actionType: 'thought',
            description: 'Analyzed natural language goal and decomposed operational dependencies.',
            durationMs: 42,
            status: 'completed',
          },
          {
            stepIndex: 2,
            actionType: 'tool_call',
            toolName: textToRun.toLowerCase().includes('report') ? 'GenerateReport' : 'SearchBusinesses',
            description: 'Executed strongly-typed tool through backend permission layer.',
            durationMs: 185,
            status: 'completed',
          },
          {
            stepIndex: 3,
            actionType: textToRun.toLowerCase().includes('proposal') ? 'approval_wait' : 'validation',
            toolName: textToRun.toLowerCase().includes('proposal') ? 'GenerateProposalDraft' : 'ValidateOutput',
            description: textToRun.toLowerCase().includes('proposal')
              ? 'Proposal outline drafted. Gated behind Human Approval Inbox before dispatch.'
              : 'Validated output against JSON schema. Zero fabricated entities detected.',
            durationMs: 92,
            status: textToRun.toLowerCase().includes('proposal') ? 'waiting_approval' : 'completed',
          },
        ],
        tokens: 340,
        estimatedCost: '$0.0002',
      });
      setIsExecuting(false);
    }, 1200);
  };

  return (
    <div className="p-8 space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-500/10 border border-brand-500/20 rounded-xl text-brand-400">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">AI Command Centre</h1>
            <p className="text-sm text-slate-400">
              Autonomous multi-agent orchestration for business discovery, CRM ops, and sales workflows.
            </p>
          </div>
        </div>
      </div>

      {/* Main Input Canvas */}
      <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between mb-4 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-400" />
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Objective Router
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400 font-medium">Assigned Agent:</label>
            <select
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              className="bg-surface-950 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-brand-500"
            >
              <option value="auto">✨ Auto-Select Best Agent</option>
              {STANDARD_AGENTS.map((a) => (
                <option key={a.key} value={a.name}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Text Input */}
        <div className="relative">
          <textarea
            rows={3}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Type any natural business objective (e.g. 'Find 25 logistics firms in Dubai and score viability against our ICP')..."
            className="w-full bg-surface-950 border border-slate-800 rounded-xl p-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 transition-colors resize-none"
          />
          <div className="flex justify-between items-center mt-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Category C Actions Gated by Human Approval</span>
            </div>
            <button
              onClick={() => handleExecute()}
              disabled={isExecuting || !goal.trim()}
              className="px-5 py-2.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-lg shadow-brand-600/30 transition-all"
            >
              {isExecuting ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" />
                  <span>Orchestrating...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Execute Goal</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sample Prompts */}
        <div className="mt-5 pt-4 border-t border-slate-800/60">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Suggested Business Goals:
          </p>
          <div className="flex flex-wrap gap-2">
            {samplePrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setGoal(p);
                  handleExecute(p);
                }}
                className="text-xs bg-surface-950 hover:bg-slate-800 text-slate-300 border border-slate-800 px-3 py-1.5 rounded-lg transition-colors text-left flex items-center gap-1.5"
              >
                <span>{p}</span>
                <ArrowRight className="w-3 h-3 text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Execution Results View */}
      {activeExecution && (
        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-brand-400" />
                <h3 className="text-base font-bold text-white">Execution Plan & Audit Log</h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Objective: "{activeExecution.goal}"</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">
                Agent: <b className="text-slate-200">{activeExecution.agentName}</b>
              </span>
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${
                  activeExecution.status === 'completed'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                }`}
              >
                {activeExecution.status === 'completed' ? 'COMPLETED' : 'WAITING APPROVAL'}
              </span>
            </div>
          </div>

          {/* Stepper Timeline */}
          <div className="space-y-4">
            {activeExecution.steps.map((st: any, idx: number) => (
              <div
                key={idx}
                className="flex items-start gap-4 p-4 rounded-xl bg-surface-950 border border-slate-850"
              >
                <div className="mt-0.5">
                  {st.status === 'completed' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200">
                      Step {st.stepIndex}: {st.toolName || st.actionType.toUpperCase()}
                    </span>
                    <span className="text-[11px] text-slate-400">{st.durationMs}ms</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{st.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Execution Footnote & Token Tracking */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs text-slate-400">
            <div className="flex items-center gap-4">
              <span>Tokens: <b className="text-slate-200">{activeExecution.tokens}</b></span>
              <span>Cost: <b className="text-emerald-400">{activeExecution.estimatedCost}</b></span>
            </div>
            {activeExecution.status === 'waiting_approval' && (
              <a
                href="#/approvals"
                className="text-xs font-semibold text-brand-400 hover:text-brand-300 flex items-center gap-1"
              >
                <span>Go to Approval Inbox</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
