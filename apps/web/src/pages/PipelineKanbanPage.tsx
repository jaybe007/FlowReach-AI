import React, { useState, useEffect } from 'react';
import {
  Kanban,
  Plus,
  RefreshCw,
  Search,
  Filter,
  DollarSign,
  User,
  Building,
  Sparkles,
  ArrowRight,
  MoreVertical,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';

interface PipelineStage {
  id: string;
  name: string;
  code: string;
  color: string;
  orderIndex: number;
  winProbability: number;
  isWon: boolean;
  isLost: boolean;
}

interface LeadCard {
  id: string;
  businessName: string;
  contactName?: string;
  stageId: string;
  priority: string;
  leadScore: number;
  scoreClassification: string;
  estimatedValue: number;
  currency: string;
  city?: string;
  countryCode: string;
  industry?: string;
  assignedUser?: { firstName: string; lastName: string };
}

interface PipelineKanbanPageProps {
  onNavigate: (path: string) => void;
  onSelectLead: (leadId: string) => void;
}

export const PipelineKanbanPage: React.FC<PipelineKanbanPageProps> = ({
  onNavigate,
  onSelectLead,
}) => {
  const [pipelines, setPipelines] = useState<any[]>([]);
  const [activePipelineId, setActivePipelineId] = useState<string>('');
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [leads, setLeads] = useState<LeadCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [movingLeadId, setMovingLeadId] = useState<string | null>(null);

  useEffect(() => {
    fetchPipelines();
  }, []);

  useEffect(() => {
    if (activePipelineId) {
      fetchPipelineData(activePipelineId);
    }
  }, [activePipelineId]);

  const fetchPipelines = async () => {
    try {
      setLoading(true);
      const res: any = await apiClient.request('/crm/pipelines');
      if (res && res.length > 0) {
        setPipelines(res);
        const def = res.find((p: any) => p.isDefault) || res[0];
        setActivePipelineId(def.id);
      }
    } catch (err) {
      console.error('Failed to load pipelines', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPipelineData = async (pipelineId: string) => {
    try {
      setLoading(true);
      const [pipeRes, leadsRes]: [any, any] = await Promise.all([
        apiClient.request(`/crm/pipelines/${pipelineId}`),
        apiClient.request(`/crm/leads?pipelineId=${pipelineId}&limit=100`),
      ]);
      if (pipeRes && pipeRes.stages) {
        setStages(pipeRes.stages.sort((a: any, b: any) => a.orderIndex - b.orderIndex));
      }
      if (leadsRes && leadsRes.data) {
        setLeads(leadsRes.data);
      }
    } catch (err) {
      console.error('Failed to load pipeline data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStageMove = async (leadId: string, toStageId: string) => {
    try {
      setMovingLeadId(leadId);
      await apiClient.request(`/crm/leads/${leadId}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ toStageId }),
      });
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, stageId: toStageId } : l)),
      );
    } catch (err) {
      console.error('Failed to move stage', err);
    } finally {
      setMovingLeadId(null);
    }
  };

  const getScoreBadgeColor = (score: number) => {
    if (score >= 80) return 'success';
    if (score >= 60) return 'info';
    if (score >= 40) return 'warning';
    return 'default';
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Kanban className="w-6 h-6 text-brand-500" />
              Sales Pipelines
            </h1>
            <span className="text-[10px] bg-brand-500/10 text-brand-400 font-bold px-2 py-0.5 rounded border border-brand-500/20">
              Active CRM
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Visual deal flow, automated stage progression, and real-time revenue pipeline.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {pipelines.length > 1 && (
            <select
              value={activePipelineId}
              onChange={(e) => setActivePipelineId(e.target.value)}
              className="bg-surface-900 border border-slate-800 text-xs text-slate-200 px-3 py-2 rounded-lg font-medium"
            >
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchPipelineData(activePipelineId)}
            className="flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>

          <Button
            size="sm"
            onClick={() => onNavigate('/crm/leads')}
            className="flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Manage Leads
          </Button>
        </div>
      </div>

      {/* Pipeline Summary Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-surface-900/60 border border-slate-800/80 rounded-xl p-3.5">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Deals</p>
          <p className="text-xl font-black text-white mt-1">{leads.length}</p>
        </div>
        <div className="bg-surface-900/60 border border-slate-800/80 rounded-xl p-3.5">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Pipeline Value</p>
          <p className="text-xl font-black text-emerald-400 mt-1">
            ${leads.reduce((acc, l) => acc + (l.estimatedValue || 0), 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-surface-900/60 border border-slate-800/80 rounded-xl p-3.5">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Avg Lead Score</p>
          <p className="text-xl font-black text-brand-400 mt-1">
            {leads.length > 0
              ? Math.round(leads.reduce((acc, l) => acc + (l.leadScore || 0), 0) / leads.length)
              : 0}
            <span className="text-xs text-slate-500 font-normal"> / 100</span>
          </p>
        </div>
        <div className="bg-surface-900/60 border border-slate-800/80 rounded-xl p-3.5">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Pipeline Stages</p>
          <p className="text-xl font-black text-purple-400 mt-1">{stages.length}</p>
        </div>
      </div>

      {/* Kanban Board Columns Container */}
      <div className="overflow-x-auto pb-6">
        <div className="flex gap-4 min-w-max">
          {stages.map((stage, stageIdx) => {
            const stageLeads = leads.filter((l) => l.stageId === stage.id);
            const stageTotalValue = stageLeads.reduce((acc, l) => acc + (l.estimatedValue || 0), 0);

            return (
              <div
                key={stage.id}
                className="w-80 bg-surface-900/40 border border-slate-800/80 rounded-xl flex flex-col max-h-[78vh]"
              >
                {/* Stage Header */}
                <div
                  className="p-3.5 border-b border-slate-800/80 flex items-center justify-between"
                  style={{ borderTop: `3px solid ${stage.color || '#3b82f6'}` }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white tracking-wide">{stage.name}</span>
                      <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded font-semibold">
                        {stageLeads.length}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      ${stageTotalValue.toLocaleString()} &bull; {stage.winProbability}% win prob
                    </p>
                  </div>
                </div>

                {/* Stage Lead Cards */}
                <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
                  {stageLeads.length === 0 ? (
                    <div className="py-8 text-center text-[11px] text-slate-500 italic">
                      No leads in this stage
                    </div>
                  ) : (
                    stageLeads.map((lead) => (
                      <div
                        key={lead.id}
                        onClick={() => onSelectLead(lead.id)}
                        className="bg-surface-950/80 hover:bg-surface-900 border border-slate-800/90 hover:border-brand-500/50 rounded-lg p-3 transition-all cursor-pointer shadow-sm group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-bold text-white group-hover:text-brand-400 transition-colors line-clamp-1">
                            {lead.businessName}
                          </h4>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                              lead.leadScore >= 75
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : lead.leadScore >= 50
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            AI {lead.leadScore}
                          </span>
                        </div>

                        {lead.contactName && (
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                            <User className="w-3 h-3 text-slate-500" />
                            <span className="truncate">{lead.contactName}</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2.5 pt-2 border-t border-slate-800/60">
                          <span className="font-semibold text-emerald-400">
                            ${lead.estimatedValue.toLocaleString()}
                          </span>
                          <span className="text-[10px] text-slate-500 capitalize">
                            {lead.city ? `${lead.city}, ${lead.countryCode}` : lead.countryCode}
                          </span>
                        </div>

                        {/* Move Stage Quick Actions */}
                        <div
                          className="mt-2.5 pt-2 border-t border-slate-800/40 flex items-center justify-between gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {stageIdx > 0 && (
                            <button
                              disabled={movingLeadId === lead.id}
                              onClick={() => handleStageMove(lead.id, stages[stageIdx - 1].id)}
                              className="text-[10px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded hover:bg-slate-800 transition-colors"
                            >
                              &larr; Prev
                            </button>
                          )}
                          <div className="flex-1" />
                          {stageIdx < stages.length - 1 && (
                            <button
                              disabled={movingLeadId === lead.id}
                              onClick={() => handleStageMove(lead.id, stages[stageIdx + 1].id)}
                              className="text-[10px] text-brand-400 hover:text-brand-300 font-semibold px-2 py-0.5 rounded bg-brand-500/10 hover:bg-brand-500/20 transition-colors flex items-center gap-1"
                            >
                              Next &rarr;
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
