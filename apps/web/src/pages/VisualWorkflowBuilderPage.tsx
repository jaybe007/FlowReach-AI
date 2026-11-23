import React, { useState } from 'react';
import { Workflow, Plus, Play, Save, ArrowDown, ShieldAlert, Sparkles, AlertCircle, Clock, Trash2, CheckCircle2 } from 'lucide-react';

interface IBuilderStep {
  id: string;
  name: string;
  actionType: string;
  params: Record<string, any>;
  hasCondition?: boolean;
  conditionField?: string;
  conditionOperator?: string;
  conditionValue?: any;
}

export const VisualWorkflowBuilderPage: React.FC = () => {
  const [workflowName, setWorkflowName] = useState('High-Value Lead Fast-Track');
  const [triggerType, setTriggerType] = useState('lead_score_threshold');
  const [triggerThreshold, setTriggerThreshold] = useState('80');
  const [isSaved, setIsSaved] = useState(false);

  const [steps, setSteps] = useState<IBuilderStep[]>([
    {
      id: 'step-1',
      name: 'Verify ICP Fit',
      actionType: 'score_lead',
      params: { minScore: 80 },
      hasCondition: true,
      conditionField: 'leadScore',
      conditionOperator: 'greater_than',
      conditionValue: 80,
    },
    {
      id: 'step-2',
      name: 'Draft Tailored Intro Email',
      actionType: 'generate_draft',
      params: { template: 'intro_enterprise' },
    },
    {
      id: 'step-3',
      name: 'Request Human Approval Before Sending',
      actionType: 'request_approval',
      params: { actionType: 'send_email', riskCategory: 'category_c_high_impact' },
    },
    {
      id: 'step-4',
      name: 'Dispatch Urgent Telegram Alert to Manager',
      actionType: 'send_telegram_alert',
      params: { message: '🔥 High-value prospect identified (Score > 80)!' },
    },
  ]);

  const addStep = () => {
    const newStep: IBuilderStep = {
      id: `step-${Date.now()}`,
      name: 'New Automated Action',
      actionType: 'create_task',
      params: { title: 'Follow-up with contact', dueInHours: 24 },
    };
    setSteps([...steps, newStep]);
  };

  const removeStep = (id: string) => {
    setSteps(steps.filter((s) => s.id !== id));
  };

  const handleSave = () => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  return (
    <div className="p-8 space-y-8 max-w-4xl mx-auto">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-bold text-brand-400 tracking-wider">Visual Flow Canvas</span>
            <span className="text-xs text-slate-400">• v1 (Draft)</span>
          </div>
          <input
            type="text"
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            className="text-2xl font-bold bg-transparent text-white border-b border-dashed border-slate-700 focus:outline-none focus:border-brand-500 w-full"
          />
        </div>

        <div className="flex items-center gap-3">
          <a
            href="#/workflows"
            className="px-4 py-2 bg-surface-900 hover:bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl border border-slate-700 transition-colors"
          >
            Back
          </a>
          <button
            onClick={handleSave}
            className="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-lg shadow-brand-600/30 transition-all"
          >
            {isSaved ? <CheckCircle2 className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
            <span>{isSaved ? 'Published v2!' : 'Save & Publish'}</span>
          </button>
        </div>
      </div>

      {/* Trigger Node */}
      <div className="bg-surface-900 border-2 border-brand-500/50 rounded-2xl p-6 shadow-xl relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/30 flex items-center justify-center text-brand-400 font-bold">
              ⚡
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-400">1. Trigger Event</span>
              <h3 className="text-base font-bold text-white">Event: Lead Score Threshold</h3>
            </div>
          </div>
          <select
            value={triggerType}
            onChange={(e) => setTriggerType(e.target.value)}
            className="bg-surface-950 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-brand-500"
          >
            <option value="lead_score_threshold">Lead Score Threshold</option>
            <option value="lead_created">New Lead Created</option>
            <option value="lead_stage_changed">Stage Moved</option>
            <option value="scheduled_cron">Scheduled Cron</option>
          </select>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-3 text-xs text-slate-300">
          <span>Score threshold:</span>
          <input
            type="number"
            value={triggerThreshold}
            onChange={(e) => setTriggerThreshold(e.target.value)}
            className="w-16 bg-surface-950 border border-slate-700 rounded px-2 py-1 text-center font-bold text-white"
          />
          <span className="text-slate-400">(triggers when lead score &gt;= {triggerThreshold})</span>
        </div>
      </div>

      {/* DAG Flow Connection Line */}
      <div className="flex justify-center -my-3">
        <div className="w-0.5 h-8 bg-slate-700" />
      </div>

      {/* Steps Pipeline */}
      <div className="space-y-4">
        {steps.map((st, idx) => (
          <React.Fragment key={st.id}>
            <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 shadow-lg relative group hover:border-slate-700 transition-all">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 font-bold text-sm">
                    {idx + 2}
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Action Node • {st.actionType.replace(/_/g, ' ')}
                    </span>
                    <h4 className="text-sm font-bold text-white">{st.name}</h4>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {st.actionType === 'request_approval' && (
                    <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded font-bold">
                      Category C Gate
                    </span>
                  )}
                  <button
                    onClick={() => removeStep(st.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-surface-950 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Step Parameters */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400 flex items-center justify-between">
                <span>Config: <code className="text-slate-300">{JSON.stringify(st.params)}</code></span>
                {st.hasCondition && (
                  <span className="text-emerald-400 font-semibold">
                    Condition: {st.conditionField} {st.conditionOperator} {st.conditionValue}
                  </span>
                )}
              </div>
            </div>

            {/* Connecting Arrow */}
            {idx < steps.length - 1 && (
              <div className="flex justify-center -my-1">
                <div className="w-0.5 h-6 bg-slate-700" />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Add Step Button */}
      <div className="flex justify-center pt-2">
        <button
          onClick={addStep}
          className="px-6 py-2.5 bg-surface-900 hover:bg-slate-800 border border-dashed border-slate-700 hover:border-brand-500 text-slate-300 hover:text-white text-xs font-semibold rounded-2xl flex items-center gap-2 transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Add DAG Pipeline Step</span>
        </button>
      </div>
    </div>
  );
};
