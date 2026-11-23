import React, { useState, useEffect } from 'react';
import {
  Plus,
  Filter,
  DollarSign,
  ArrowRight,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronRight,
  TrendingUp,
  User,
  Sparkles,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

interface PipelineStage {
  id: string;
  name: string;
  code: string;
  orderIndex: number;
  winProbability: number;
  color?: string;
  isWon?: boolean;
  isLost?: boolean;
}

interface OpportunityItem {
  id: string;
  name: string;
  estimatedValue: number;
  currency: string;
  winProbability: number;
  priority: string;
  status: string;
  stageId: string;
  pipelineId: string;
  nextAction?: string;
  lead: {
    id: string;
    businessName: string;
    industry?: string;
  };
  stage: PipelineStage;
  assignedUser?: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

export const SalesPipelinePage: React.FC<{
  onNavigate: (path: string) => void;
  onSelectOpportunity?: (id: string) => void;
}> = ({ onNavigate, onSelectOpportunity }) => {
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // New Deal Modal State
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [leadsList, setLeadsList] = useState<Array<{ id: string; businessName: string }>>([]);
  const [newDealLeadId, setNewDealLeadId] = useState<string>('');
  const [newDealName, setNewDealName] = useState<string>('');
  const [newDealValue, setNewDealValue] = useState<number>(10000);
  const [newDealCurrency, setNewDealCurrency] = useState<string>('USD');
  const [newDealStageId, setNewDealStageId] = useState<string>('');

  // Close Deal Modal State
  const [closingDeal, setClosingDeal] = useState<OpportunityItem | null>(null);
  const [closeStatus, setCloseStatus] = useState<'won' | 'lost'>('won');
  const [lossReason, setLossReason] = useState<string>('pricing_too_high');
  const [lossCompetitor, setLossCompetitor] = useState<string>('');
  const [lossFeedback, setLossFeedback] = useState<string>('');
  const [closeNotes, setCloseNotes] = useState<string>('');
  const [submittingClose, setSubmittingClose] = useState<boolean>(false);

  useEffect(() => {
    fetchPipelineData();
  }, []);

  const fetchPipelineData = async () => {
    setLoading(true);
    try {
      const [oppRes, pipelineRes, leadsRes] = await Promise.all([
        apiClient.get<any>('/sales/opportunities', { limit: 100 }),
        apiClient.get<any>('/crm/pipelines'),
        apiClient.get<any>('/crm/leads', { limit: 50 }),
      ]);

      const oppItems = oppRes.data || oppRes || [];
      setOpportunities(oppItems);

      const pipelines = Array.isArray(pipelineRes) ? pipelineRes : pipelineRes.data || [];
      if (pipelines.length > 0 && pipelines[0].stages) {
        setStages(pipelines[0].stages.sort((a: any, b: any) => a.orderIndex - b.orderIndex));
        if (pipelines[0].stages.length > 0) {
          setNewDealStageId(pipelines[0].stages[0].id);
        }
      }

      const leads = leadsRes.data || leadsRes || [];
      setLeadsList(leads.map((l: any) => ({ id: l.id, businessName: l.businessName })));
      if (leads.length > 0) {
        setNewDealLeadId(leads[0].id);
      }
    } catch (err) {
      console.error('Failed to load sales pipeline data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDealLeadId || !newDealName) return;

    try {
      await apiClient.post('/sales/opportunities', {
        leadId: newDealLeadId,
        name: newDealName,
        estimatedValue: Number(newDealValue),
        currency: newDealCurrency,
        stageId: newDealStageId,
      });
      setShowCreateModal(false);
      setNewDealName('');
      fetchPipelineData();
    } catch (err: any) {
      alert(`Error creating opportunity: ${err.message}`);
    }
  };

  const handleTransitionStage = async (oppId: string, toStageId: string) => {
    try {
      await apiClient.post(`/sales/opportunities/${oppId}/stage`, { toStageId });
      fetchPipelineData();
    } catch (err: any) {
      alert(`Stage transition failed: ${err.message}`);
    }
  };

  const handleExecuteCloseDeal = async () => {
    if (!closingDeal) return;
    setSubmittingClose(true);
    try {
      await apiClient.post(`/sales/opportunities/${closingDeal.id}/close`, {
        status: closeStatus,
        lossReason: closeStatus === 'lost' ? lossReason : undefined,
        lossCompetitor: closeStatus === 'lost' ? lossCompetitor : undefined,
        lossFeedback: closeStatus === 'lost' ? lossFeedback : undefined,
        notes: closeNotes,
      });
      setClosingDeal(null);
      fetchPipelineData();
    } catch (err: any) {
      alert(`Failed to close deal: ${err.message}`);
    } finally {
      setSubmittingClose(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">Visual Deal Pipeline</h1>
            <Badge variant="brand">13 Stages</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            End-to-end deal progression from initial qualification to contract execution & onboarding.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-medium transition shadow-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            New Deal
          </button>
        </div>
      </div>

      {/* 13-Stage Horizontal Kanban Board */}
      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4 min-w-max">
          {stages.map((stage) => {
            const stageDeals = opportunities.filter((o) => o.stageId === stage.id);
            const totalStageValue = stageDeals.reduce((sum, o) => sum + Number(o.estimatedValue || 0), 0);
            const expectedStageValue = Math.round((totalStageValue * stage.winProbability) / 100);

            return (
              <div
                key={stage.id}
                className="w-72 bg-surface-900 border border-slate-800 rounded-xl flex flex-col max-h-[calc(100vh-220px)]"
              >
                {/* Stage Header */}
                <div className="p-3.5 border-b border-slate-800 bg-surface-850 rounded-t-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white tracking-wide truncate">
                      {stage.name}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-brand-400">
                      {stage.winProbability}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2 text-[11px] text-slate-400">
                    <span>{stageDeals.length} deals</span>
                    <span className="font-medium text-slate-300">
                      ${totalStageValue.toLocaleString()} (EV: ${expectedStageValue.toLocaleString()})
                    </span>
                  </div>
                </div>

                {/* Stage Cards */}
                <div className="p-2 space-y-2.5 overflow-y-auto flex-1">
                  {stageDeals.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-600">No deals in stage</div>
                  ) : (
                    stageDeals.map((deal) => (
                      <div
                        key={deal.id}
                        className="bg-surface-800 hover:bg-surface-750 border border-slate-700/70 p-3 rounded-lg shadow-sm transition space-y-2.5"
                      >
                        <div
                          onClick={() => {
                            if (onSelectOpportunity) onSelectOpportunity(deal.id);
                            else onNavigate(`/sales/opportunities/${deal.id}`);
                          }}
                          className="cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-white hover:text-brand-400 transition truncate">
                            {deal.name}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {deal.lead?.businessName || 'Client'}
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-700/50">
                          <span className="font-bold text-emerald-400">
                            ${Number(deal.estimatedValue).toLocaleString()} {deal.currency}
                          </span>
                          <span className="text-[10px] text-slate-400 flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {deal.assignedUser ? `${deal.assignedUser.firstName}` : 'Unassigned'}
                          </span>
                        </div>

                        {deal.nextAction && (
                          <div className="text-[10px] text-slate-400 bg-surface-900 px-2 py-1 rounded truncate">
                            &gt; {deal.nextAction}
                          </div>
                        )}

                        {/* Stage Actions */}
                        <div className="flex items-center justify-between pt-1 text-[11px]">
                          <select
                            value={deal.stageId}
                            onChange={(e) => handleTransitionStage(deal.id, e.target.value)}
                            className="bg-surface-900 text-slate-300 text-[10px] px-2 py-1 rounded border border-slate-700 focus:outline-none"
                          >
                            {stages.map((s) => (
                              <option key={s.id} value={s.id}>
                                Move: {s.name}
                              </option>
                            ))}
                          </select>

                          {deal.status === 'open' && (
                            <button
                              onClick={() => {
                                setClosingDeal(deal);
                                setCloseStatus('won');
                              }}
                              className="text-[10px] font-semibold text-brand-400 hover:text-brand-300 px-1.5 py-0.5 rounded hover:bg-brand-500/10 transition"
                            >
                              Close Deal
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

      {/* CREATE OPPORTUNITY MODAL */}
      {showCreateModal && (
        <Modal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          title="Create New Sales Opportunity"
        >
          <form onSubmit={handleCreateOpportunity} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Target Lead / Company</label>
              <select
                value={newDealLeadId}
                onChange={(e) => setNewDealLeadId(e.target.value)}
                className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                required
              >
                {leadsList.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.businessName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Opportunity Name</label>
              <input
                type="text"
                value={newDealName}
                onChange={(e) => setNewDealName(e.target.value)}
                placeholder="e.g. Enterprise Automation Platform License"
                className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Estimated Value</label>
                <input
                  type="number"
                  min="0"
                  value={newDealValue}
                  onChange={(e) => setNewDealValue(Number(e.target.value))}
                  className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Currency</label>
                <select
                  value={newDealCurrency}
                  onChange={(e) => setNewDealCurrency(e.target.value)}
                  className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="AUD">AUD ($)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Initial Pipeline Stage</label>
              <select
                value={newDealStageId}
                onChange={(e) => setNewDealStageId(e.target.value)}
                className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              >
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.orderIndex}. {s.name} ({s.winProbability}%)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 bg-surface-800 hover:bg-surface-750 text-slate-300 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-medium"
              >
                Create Opportunity
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* CLOSE DEAL MODAL */}
      {closingDeal && (
        <Modal
          isOpen={!!closingDeal}
          onClose={() => setClosingDeal(null)}
          title={`Close Opportunity: ${closingDeal.name}`}
        >
          <div className="space-y-4">
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCloseStatus('won')}
                className={`flex-1 py-3 px-4 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition ${
                  closeStatus === 'won'
                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                    : 'bg-surface-800 border-slate-700 text-slate-400'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                Close as WON
              </button>

              <button
                type="button"
                onClick={() => setCloseStatus('lost')}
                className={`flex-1 py-3 px-4 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition ${
                  closeStatus === 'lost'
                    ? 'bg-rose-500/10 border-rose-500 text-rose-400'
                    : 'bg-surface-800 border-slate-700 text-slate-400'
                }`}
              >
                <XCircle className="w-4 h-4" />
                Close as LOST
              </button>
            </div>

            {closeStatus === 'won' ? (
              <div className="p-3.5 bg-emerald-950/20 border border-emerald-500/30 rounded-lg text-xs text-emerald-300 space-y-1.5">
                <div className="font-semibold flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  Closing Deal as Won Triggers Customer Onboarding:
                </div>
                <ul className="list-disc pl-5 space-y-1 text-slate-300">
                  <li>Pipeline stage transitions to closed Won (100% win probability)</li>
                  <li>Lead status is automatically elevated from Prospect to Active Customer</li>
                  <li>Customer onboarding handover record initialized with deliverables and milestones</li>
                </ul>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Loss Reason <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={lossReason}
                    onChange={(e) => setLossReason(e.target.value)}
                    className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                    required
                  >
                    <option value="pricing_too_high">Pricing Pushback / Budget Too High</option>
                    <option value="competitor_chosen">Competitor Chosen</option>
                    <option value="budget_frozen">Customer Budget Cancelled / Frozen</option>
                    <option value="missing_features">Technical Requirement / Feature Gap</option>
                    <option value="unresponsive_stalled">Unresponsive / Lost Urgency</option>
                    <option value="timing_not_right">Timing Incompatible</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Competitor (if applicable)</label>
                  <input
                    type="text"
                    value={lossCompetitor}
                    onChange={(e) => setLossCompetitor(e.target.value)}
                    placeholder="e.g. Legacy CRM / Alternative Vendor"
                    className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Customer Retrospective Feedback</label>
                  <textarea
                    rows={2}
                    value={lossFeedback}
                    onChange={(e) => setLossFeedback(e.target.value)}
                    placeholder="Specific feedback shared by prospect..."
                    className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Closing Audit Notes</label>
              <textarea
                rows={2}
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
                placeholder="Internal audit notes regarding this deal closing..."
                className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setClosingDeal(null)}
                className="px-4 py-2 bg-surface-800 hover:bg-surface-750 text-slate-300 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingClose}
                onClick={handleExecuteCloseDeal}
                className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition ${
                  closeStatus === 'won' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                {submittingClose ? 'Recording...' : closeStatus === 'won' ? 'Confirm WON & Launch Onboarding' : 'Record Deal LOST'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
