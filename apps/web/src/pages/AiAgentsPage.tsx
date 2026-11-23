import React, { useState } from 'react';
import { Bot, Sparkles, Check, Settings2, Sliders, Shield, Zap } from 'lucide-react';
import { STANDARD_AGENTS } from '@flowreach/shared';

export const AiAgentsPage: React.FC = () => {
  const [agents, setAgents] = useState(
    STANDARD_AGENTS.map((a) => ({
      ...a,
      isEnabled: true,
      version: '1.0.0',
      model: 'gpt-4o-mini',
      temperature: 0.2,
      tokenLimit: 4000,
      totalRuns: Math.floor(Math.random() * 40) + 12,
    })),
  );

  const toggleAgent = (key: string) => {
    setAgents((prev) =>
      prev.map((a) => (a.key === key ? { ...a, isEnabled: !a.isEnabled } : a)),
    );
  };

  return (
    <div className="p-8 space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Bot className="w-7 h-7 text-brand-400" />
            Specialised AI Agents
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Central registry of 8 enterprise AI agents operating across discovery, CRM, and sales pipelines.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs bg-surface-900 border border-slate-800 px-3.5 py-2 rounded-xl text-slate-300">
          <Shield className="w-4 h-4 text-emerald-400" />
          <span>Active Agents: <b className="text-white">{agents.filter((a) => a.isEnabled).length} / 8</b></span>
        </div>
      </div>

      {/* Agents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {agents.map((agent) => (
          <div
            key={agent.key}
            className={`p-6 rounded-2xl border transition-all ${
              agent.isEnabled
                ? 'bg-surface-900 border-slate-800 shadow-lg'
                : 'bg-surface-950/60 border-slate-850 opacity-60'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-400 font-bold">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">{agent.name}</h3>
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-brand-400">
                    {agent.category} • v{agent.version}
                  </span>
                </div>
              </div>

              {/* Toggle Switch */}
              <button
                onClick={() => toggleAgent(agent.key)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  agent.isEnabled ? 'bg-brand-600' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    agent.isEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <p className="text-xs text-slate-400 mt-3 leading-relaxed">{agent.description}</p>

            {/* Supported Tasks */}
            <div className="mt-4 pt-3 border-t border-slate-800/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Supported Tasks
              </div>
              <div className="flex flex-wrap gap-1.5">
                {agent.supportedTasks.map((t, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] font-medium bg-surface-950 text-slate-300 border border-slate-800 px-2 py-0.5 rounded-md"
                  >
                    {t.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>

            {/* Model & Config Bar */}
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <b className="text-slate-200">{agent.model}</b>
                </span>
                <span>Limit: <b className="text-slate-200">{agent.tokenLimit} tokens</b></span>
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                {agent.totalRuns} total runs
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
