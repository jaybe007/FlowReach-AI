import React, { useState } from 'react';
import { Workflow, Plus, Play, CheckCircle2, Clock, Sparkles, ChevronRight, Copy, Zap, ArrowRight } from 'lucide-react';
import { WORKFLOW_TEMPLATES } from '@flowreach/shared';

interface IWorkflowRow {
  id: string;
  name: string;
  description: string;
  triggerType: string;
  version: number;
  isActive: boolean;
  totalRuns: number;
  lastRunAt: string;
}

export const WorkflowListPage: React.FC = () => {
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [workflows, setWorkflows] = useState<IWorkflowRow[]>([
    {
      id: 'wf-001',
      name: 'High-Quality Lead Fast-Track',
      description: 'Scores incoming leads and triggers Telegram director alerts when score >= 85.',
      triggerType: 'lead_score_threshold',
      version: 2,
      isActive: true,
      totalRuns: 142,
      lastRunAt: '25 mins ago',
    },
    {
      id: 'wf-002',
      name: 'Automated Sales Proposal Drafting',
      description: 'Drafts tailored proposal outlines and routes to Approval Inbox upon Qualified stage move.',
      triggerType: 'lead_stage_changed',
      version: 1,
      isActive: true,
      totalRuns: 68,
      lastRunAt: '1 hour ago',
    },
    {
      id: 'wf-003',
      name: 'Daily Executive Sales Briefing',
      description: 'Fires scheduled morning summary of pipeline value, closed revenue, and rep tasks.',
      triggerType: 'scheduled_cron',
      version: 3,
      isActive: true,
      totalRuns: 310,
      lastRunAt: 'Today at 08:00 AM',
    },
  ]);

  const toggleStatus = (id: string) => {
    setWorkflows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isActive: !w.isActive } : w)),
    );
  };

  const handleInstantiate = (template: any) => {
    const newWf: IWorkflowRow = {
      id: 'wf-' + Math.random().toString(36).substring(2, 8),
      name: template.name,
      description: template.description,
      triggerType: template.triggerType,
      version: 1,
      isActive: true,
      totalRuns: 0,
      lastRunAt: 'Never',
    };
    setWorkflows([newWf, ...workflows]);
    setShowTemplateModal(false);
  };

  return (
    <div className="p-8 space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Workflow className="w-7 h-7 text-brand-400" />
            Workflow Automation Engine
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Build, deploy, and monitor event-driven Directed Acyclic Graph (DAG) pipelines across sales and CRM.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowTemplateModal(true)}
            className="px-4 py-2.5 bg-surface-900 hover:bg-surface-850 border border-slate-700 text-slate-200 text-xs font-semibold rounded-xl flex items-center gap-2 transition-all shadow-sm"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Templates Library</span>
          </button>
          <a
            href="#/workflows/builder/new"
            className="px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-lg shadow-brand-600/30 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Workflow</span>
          </a>
        </div>
      </div>

      {/* Workflows List */}
      <div className="space-y-4">
        {workflows.map((wf) => (
          <div
            key={wf.id}
            className={`p-6 rounded-2xl border transition-all ${
              wf.isActive
                ? 'bg-surface-900 border-slate-800 shadow-lg'
                : 'bg-surface-950/60 border-slate-850 opacity-60'
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-base font-bold text-white">{wf.name}</h3>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-brand-500/10 text-brand-400 border border-brand-500/20">
                    {wf.triggerType.replace(/_/g, ' ')}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">v{wf.version}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{wf.description}</p>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-4">
                <div className="text-right text-xs text-slate-400 hidden sm:block">
                  <div>Runs: <b className="text-slate-200">{wf.totalRuns}</b></div>
                  <div className="text-[11px] text-slate-400">{wf.lastRunAt}</div>
                </div>

                <button
                  onClick={() => toggleStatus(wf.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                    wf.isActive
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {wf.isActive ? 'Active' : 'Paused'}
                </button>

                <a
                  href={`#/workflows/builder/${wf.id}`}
                  className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-surface-950 transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Templates Modal */}
      {showTemplateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-surface-900 border border-slate-800 rounded-3xl max-w-4xl w-full max-h-[85vh] overflow-y-auto p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-400" />
                  Pre-built Workflow Templates
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  1-Click deployment for proven B2B sales automation sequences.
                </p>
              </div>
              <button
                onClick={() => setShowTemplateModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕ Close
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {WORKFLOW_TEMPLATES.map((tmpl) => (
                <div
                  key={tmpl.key}
                  className="bg-surface-950 border border-slate-800/80 rounded-2xl p-5 hover:border-brand-500/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brand-400">
                        {tmpl.category}
                      </span>
                      {tmpl.isRecommended && (
                        <span className="text-[9px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full font-bold">
                          Recommended
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-white mt-1.5">{tmpl.name}</h4>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{tmpl.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      Trigger: <b>{tmpl.triggerType.replace(/_/g, ' ')}</b>
                    </span>
                    <button
                      onClick={() => handleInstantiate(tmpl)}
                      className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Use Template</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
