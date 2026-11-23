import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Sparkles,
  DollarSign,
  FileText,
  FileCheck,
  MessageSquare,
  Shield,
  Clock,
  User,
  Plus,
  CheckCircle,
  AlertTriangle,
  Download,
  Calendar,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

interface OpportunityDetail {
  id: string;
  name: string;
  description?: string;
  estimatedValue: number;
  currency: string;
  winProbability: number;
  priority: string;
  status: string;
  opportunityScore: number;
  scoreConfidence: number;
  requirements: string[];
  budget?: number;
  competitors: string[];
  nextAction?: string;
  expectedCloseDate?: string;
  onboardingStatus: string;
  lead: {
    id: string;
    businessName: string;
    industry?: string;
    city?: string;
    countryCode?: string;
    businessEmail?: string;
    businessPhone?: string;
    contacts?: Array<{ id: string; fullName: string; jobTitle?: string; email?: string }>;
  };
  stage: {
    id: string;
    name: string;
    winProbability: number;
  };
  quotations: any[];
  proposals: any[];
  negotiations: any[];
  contracts: any[];
  onboardingRecord?: any;
}

export const OpportunityDetailPage: React.FC<{
  opportunityId: string;
  onNavigate: (path: string) => void;
}> = ({ opportunityId, onNavigate }) => {
  const [opportunity, setOpportunity] = useState<OpportunityDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'strategy' | 'quotations' | 'proposals' | 'negotiations' | 'contracts'>('strategy');

  // AI Strategy Agent State
  const [assessingStrategy, setAssessingStrategy] = useState<boolean>(false);
  const [strategyAssessment, setStrategyAssessment] = useState<any>(null);

  // New Quotation Modal State
  const [showQuoteModal, setShowQuoteModal] = useState<boolean>(false);
  const [quoteItems, setQuoteItems] = useState([
    { description: 'FlowReach Enterprise Core Platform', quantity: 1, unitPrice: 8500, discountPercent: 0, taxRate: 0 },
  ]);
  const [quoteDiscount, setQuoteDiscount] = useState<number>(0);
  const [quoteNotes, setQuoteNotes] = useState<string>('');
  const [creatingQuote, setCreatingQuote] = useState<boolean>(false);

  // New Proposal Modal State
  const [showProposalModal, setShowProposalModal] = useState<boolean>(false);
  const [proposalTitle, setProposalTitle] = useState<string>('');
  const [proposalAiGen, setProposalAiGen] = useState<boolean>(true);
  const [creatingProposal, setCreatingProposal] = useState<boolean>(false);

  // New Negotiation Log Modal State
  const [showNegModal, setShowNegModal] = useState<boolean>(false);
  const [negType, setNegType] = useState<string>('objection');
  const [negSummary, setNegSummary] = useState<string>('');
  const [negObjection, setNegObjection] = useState<string>('');
  const [creatingNeg, setCreatingNeg] = useState<boolean>(false);

  // PDF Preview Modal
  const [previewPdfHtml, setPreviewPdfHtml] = useState<string | null>(null);

  useEffect(() => {
    fetchOpportunity();
  }, [opportunityId]);

  const fetchOpportunity = async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<OpportunityDetail>(`/sales/opportunities/${opportunityId}`);
      setOpportunity(data);
      setProposalTitle(`Enterprise Solution Architecture: ${data.name}`);
    } catch (err) {
      console.error('Failed to load opportunity', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRunAiStrategy = async () => {
    setAssessingStrategy(true);
    try {
      const res = await apiClient.post<any>(`/sales/opportunities/${opportunityId}/ai-strategy`, {});
      setStrategyAssessment(res);
      fetchOpportunity();
    } catch (err: any) {
      alert(`AI Assessment failed: ${err.message}`);
    } finally {
      setAssessingStrategy(false);
    }
  };

  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingQuote(true);
    try {
      await apiClient.post('/sales/quotations', {
        opportunityId,
        items: quoteItems,
        discountPercent: Number(quoteDiscount),
        notes: quoteNotes,
      });
      setShowQuoteModal(false);
      fetchOpportunity();
    } catch (err: any) {
      alert(`Quotation creation failed: ${err.message}`);
    } finally {
      setCreatingQuote(false);
    }
  };

  const handleApproveQuotation = async (quoteId: string) => {
    try {
      await apiClient.post(`/sales/quotations/${quoteId}/approve`, {});
      fetchOpportunity();
    } catch (err: any) {
      alert(`Approval error: ${err.message}`);
    }
  };

  const handleAcceptQuotation = async (quoteId: string) => {
    try {
      await apiClient.post(`/sales/quotations/${quoteId}/accept`, {});
      fetchOpportunity();
    } catch (err: any) {
      alert(`Acceptance error: ${err.message}`);
    }
  };

  const handleCreateProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingProposal(true);
    try {
      await apiClient.post('/sales/proposals', {
        opportunityId,
        title: proposalTitle,
        generateWithAi: proposalAiGen,
      });
      setShowProposalModal(false);
      fetchOpportunity();
    } catch (err: any) {
      alert(`Proposal generation failed: ${err.message}`);
    } finally {
      setCreatingProposal(false);
    }
  };

  const handleExportProposalPdf = async (propId: string) => {
    try {
      const res: any = await apiClient.get(`/sales/proposals/${propId}/export-pdf`);
      setPreviewPdfHtml(res.htmlContent);
    } catch (err: any) {
      alert(`Export error: ${err.message}`);
    }
  };

  const handleLogNegotiation = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingNeg(true);
    try {
      await apiClient.post('/sales/negotiations', {
        opportunityId,
        activityType: negType,
        summary: negSummary,
        customerObjections: negObjection ? [negObjection] : [],
      });
      setShowNegModal(false);
      setNegSummary('');
      setNegObjection('');
      fetchOpportunity();
    } catch (err: any) {
      alert(`Failed to log negotiation: ${err.message}`);
    } finally {
      setCreatingNeg(false);
    }
  };

  if (loading || !opportunity) {
    return (
      <div className="py-20 text-center text-slate-400">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p>Loading opportunity intelligence...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back and Breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => onNavigate('/sales/pipelines')}
          className="p-1.5 rounded-lg bg-surface-900 hover:bg-surface-850 text-slate-400 hover:text-white border border-slate-800 transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="text-xs text-slate-500">Sales Opportunities</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
        <span className="text-xs text-white font-medium">{opportunity.name}</span>
      </div>

      {/* Top Banner Card */}
      <div className="bg-surface-900 border border-slate-800 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-white">{opportunity.name}</h1>
              <Badge variant={opportunity.status === 'won' ? 'success' : opportunity.status === 'lost' ? 'danger' : 'brand'}>
                {opportunity.status.toUpperCase()}
              </Badge>
              <Badge variant="neutral">Priority: {opportunity.priority.toUpperCase()}</Badge>
            </div>
            <div className="text-sm text-slate-400 flex items-center gap-2">
              <span className="font-semibold text-slate-200">{opportunity.lead.businessName}</span>
              <span>•</span>
              <span>{opportunity.lead.industry || 'Commercial Enterprise'}</span>
              <span>•</span>
              <span>Stage: <strong className="text-brand-400">{opportunity.stage.name}</strong> ({opportunity.winProbability}%)</span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-xs text-slate-400 uppercase font-bold tracking-wider">Estimated Value</div>
              <div className="text-2xl font-black text-emerald-400">
                ${Number(opportunity.estimatedValue).toLocaleString()} {opportunity.currency}
              </div>
            </div>

            <button
              onClick={handleRunAiStrategy}
              disabled={assessingStrategy}
              className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-brand-600 hover:from-indigo-500 hover:to-brand-500 text-white rounded-lg text-sm font-semibold shadow-md flex items-center gap-2 transition disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {assessingStrategy ? 'Analyzing Strategy...' : 'Assess Deal Strategy'}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 gap-2">
        <button
          onClick={() => setActiveTab('strategy')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition flex items-center gap-1.5 ${
            activeTab === 'strategy'
              ? 'bg-surface-900 text-white border-t border-x border-slate-800'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          AI Deal Strategy Agent
        </button>

        <button
          onClick={() => setActiveTab('quotations')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition flex items-center gap-1.5 ${
            activeTab === 'quotations'
              ? 'bg-surface-900 text-white border-t border-x border-slate-800'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
          Quotations & Exact Pricing ({opportunity.quotations.length})
        </button>

        <button
          onClick={() => setActiveTab('proposals')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition flex items-center gap-1.5 ${
            activeTab === 'proposals'
              ? 'bg-surface-900 text-white border-t border-x border-slate-800'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-brand-400" />
          14-Section Proposals ({opportunity.proposals.length})
        </button>

        <button
          onClick={() => setActiveTab('negotiations')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition flex items-center gap-1.5 ${
            activeTab === 'negotiations'
              ? 'bg-surface-900 text-white border-t border-x border-slate-800'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
          Negotiations & Objections ({opportunity.negotiations.length})
        </button>

        <button
          onClick={() => setActiveTab('contracts')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition flex items-center gap-1.5 ${
            activeTab === 'contracts'
              ? 'bg-surface-900 text-white border-t border-x border-slate-800'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FileCheck className="w-3.5 h-3.5 text-cyan-400" />
          Contracts & Onboarding Handover
        </button>
      </div>

      {/* TAB CONTENT 1: AI STRATEGY AGENT */}
      {activeTab === 'strategy' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-surface-900 border border-slate-800 p-5 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase">Opportunity Viability Score</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-brand-400">
                  {strategyAssessment ? strategyAssessment.score : opportunity.opportunityScore}/100
                </span>
                <span className="text-xs text-slate-400 font-semibold">
                  ({strategyAssessment ? strategyAssessment.viabilityStatus : 'Grounded Assessment'})
                </span>
              </div>
            </div>

            <div className="bg-surface-900 border border-slate-800 p-5 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase">Analysis Confidence</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-indigo-400">
                  {strategyAssessment ? strategyAssessment.confidence : opportunity.scoreConfidence}%
                </span>
                <span className="text-xs text-slate-400">Grounded in DB records</span>
              </div>
            </div>

            <div className="bg-surface-900 border border-slate-800 p-5 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase">Recommended Probability</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-emerald-400">
                  {strategyAssessment ? strategyAssessment.recommendedWinProbability : opportunity.winProbability}%
                </span>
                <span className="text-xs text-slate-400">Current: {opportunity.winProbability}%</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                Key Deal Strengths
              </h3>
              <div className="space-y-2 text-xs text-slate-300">
                {(strategyAssessment?.keyStrengths || [
                  'Decision maker presence and role confirmed in lead profile.',
                  `Estimated deal value ($${Number(opportunity.estimatedValue).toLocaleString()}) mapped to customer size.`,
                ]).map((str: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 bg-surface-850 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>{str}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-surface-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Objection Risks & Vulnerabilities
              </h3>
              <div className="space-y-2 text-xs text-slate-300">
                {(strategyAssessment?.objectionRisks || [
                  opportunity.budget ? `Budget recorded at $${Number(opportunity.budget).toLocaleString()}` : 'No formal budget ceiling confirmed.',
                  opportunity.competitors.length > 0 ? `Competitors evaluating: ${opportunity.competitors.join(', ')}` : 'Standard alternative vendor friction.',
                ]).map((risk: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 bg-surface-850 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-amber-400 font-bold">•</span>
                    <span>{risk}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recommended Win Strategies */}
          <div className="bg-surface-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              Recommended Win Strategies & Next Steps
            </h3>
            <div className="space-y-2 text-xs text-slate-300">
              {(strategyAssessment?.recommendedWinStrategies || [
                'Prepare tailored 14-section proposal highlighting rapid implementation timeline.',
                'Structure quotation with milestone payment terms to alleviate upfront cash flow friction.',
                'Engage primary executive sponsor for architectural validation demo.',
              ]).map((strat: string, i: number) => (
                <div key={i} className="flex items-center gap-2 bg-indigo-950/20 border border-indigo-500/20 p-3 rounded-lg text-indigo-200">
                  <span className="text-indigo-400 font-bold">#{i + 1}</span>
                  <span>{strat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: QUOTATIONS */}
      {activeTab === 'quotations' && (
        <div className="bg-surface-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Commercial Quotations (Precise Decimal Arithmetic)</h3>
              <p className="text-xs text-slate-400">Strictly computed using exact Decimal arithmetic without rounding errors.</p>
            </div>
            <button
              onClick={() => setShowQuoteModal(true)}
              className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              New Quotation
            </button>
          </div>

          {opportunity.quotations.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              No quotations created yet for this opportunity. Click "New Quotation" to calculate exact pricing.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-850 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Quote #</th>
                    <th className="py-3 px-4">Version</th>
                    <th className="py-3 px-4">Subtotal</th>
                    <th className="py-3 px-4">Discount</th>
                    <th className="py-3 px-4">Tax</th>
                    <th className="py-3 px-4">Grand Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {opportunity.quotations.map((q: any) => (
                    <tr key={q.id} className="hover:bg-surface-850">
                      <td className="py-3 px-4 font-semibold text-white">{q.quotationNumber}</td>
                      <td className="py-3 px-4 text-slate-300">v{q.versionNumber}</td>
                      <td className="py-3 px-4 text-slate-300">${Number(q.subtotal).toLocaleString()}</td>
                      <td className="py-3 px-4 text-amber-400">
                        -${Number(q.discountAmount).toLocaleString()} ({Number(q.discountPercent)}%)
                      </td>
                      <td className="py-3 px-4 text-slate-400">${Number(q.taxAmount).toLocaleString()}</td>
                      <td className="py-3 px-4 font-bold text-emerald-400">
                        ${Number(q.grandTotal).toLocaleString()} {q.currency}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            q.status === 'accepted'
                              ? 'success'
                              : q.status === 'approved'
                              ? 'brand'
                              : q.status === 'pending_approval'
                              ? 'warning'
                              : 'neutral'
                          }
                        >
                          {q.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        {q.status === 'pending_approval' && (
                          <button
                            onClick={() => handleApproveQuotation(q.id)}
                            className="px-2 py-1 bg-brand-600 hover:bg-brand-500 text-white text-[11px] font-semibold rounded"
                          >
                            Approve
                          </button>
                        )}
                        {(q.status === 'approved' || q.status === 'sent') && (
                          <button
                            onClick={() => handleAcceptQuotation(q.id)}
                            className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold rounded"
                          >
                            Mark Accepted
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 3: PROPOSALS */}
      {activeTab === 'proposals' && (
        <div className="bg-surface-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Enterprise Proposals (14 Standard Sections)</h3>
              <p className="text-xs text-slate-400">Comprehensive enterprise proposals covering Scope, Tech Approach, Timeline, & Terms.</p>
            </div>
            <button
              onClick={() => setShowProposalModal(true)}
              className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Generate 14-Section Proposal
            </button>
          </div>

          {opportunity.proposals.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              No proposal generated yet. Click "Generate 14-Section Proposal" to create one.
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {opportunity.proposals.map((prop: any) => (
                <div key={prop.id} className="py-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-sm">{prop.title}</span>
                      <Badge variant="brand">{prop.proposalNumber}</Badge>
                      <Badge variant="neutral">v{prop.versionNumber}</Badge>
                    </div>
                    <div className="text-xs text-slate-400">
                      Value: ${Number(prop.totalValue).toLocaleString()} {prop.currency} • Status: {prop.status.toUpperCase()}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleExportProposalPdf(prop.id)}
                      className="px-3 py-1.5 bg-surface-800 hover:bg-surface-750 text-slate-200 text-xs font-medium rounded border border-slate-700 flex items-center gap-1.5 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Print / PDF Payload
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 4: NEGOTIATIONS */}
      {activeTab === 'negotiations' && (
        <div className="bg-surface-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Negotiations & Objection Talking Points</h3>
              <p className="text-xs text-slate-400">Track client pushback, concessions, and AI-recommended rebuttal points.</p>
            </div>
            <button
              onClick={() => setShowNegModal(true)}
              className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Activity / Objection
            </button>
          </div>

          {opportunity.negotiations.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              No negotiation activities recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {opportunity.negotiations.map((neg: any) => (
                <div key={neg.id} className="p-4 bg-surface-850 border border-slate-800 rounded-lg space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white uppercase tracking-wider text-[11px] px-2 py-0.5 rounded bg-surface-800 text-brand-400">
                      {neg.activityType}
                    </span>
                    <span className="text-slate-500">{new Date(neg.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs text-slate-200">{neg.summary}</p>

                  {Array.isArray(neg.customerObjections) && neg.customerObjections.length > 0 && (
                    <div className="text-xs text-amber-300 bg-amber-950/20 border border-amber-500/20 p-2 rounded">
                      <strong>Customer Objection:</strong> {neg.customerObjections.join(', ')}
                    </div>
                  )}

                  {Array.isArray(neg.talkingPoints) && neg.talkingPoints.length > 0 && (
                    <div className="text-xs text-indigo-300 bg-indigo-950/20 border border-indigo-500/20 p-2 rounded space-y-1">
                      <strong>AI Counter Talking Points:</strong>
                      {neg.talkingPoints.map((pt: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-1.5">
                          <span>•</span>
                          <span>{pt}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 5: CONTRACTS & HANDOVER */}
      {activeTab === 'contracts' && (
        <div className="space-y-6">
          {/* Contracts Section */}
          <div className="bg-surface-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Sales Agreements & E-Signatures</h3>
            {opportunity.contracts.length === 0 ? (
              <div className="py-6 text-center text-slate-500 text-xs">
                No contract attached to this opportunity yet. Contracts are generated upon quotation acceptance.
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {opportunity.contracts.map((ctr: any) => (
                  <div key={ctr.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-white">{ctr.contractNumber} ({ctr.contractType})</div>
                      <div className="text-slate-400">
                        Value: ${Number(ctr.contractValue).toLocaleString()} {ctr.currency} • Terms: {ctr.paymentTerms}
                      </div>
                    </div>
                    <Badge variant={ctr.status === 'signed' ? 'success' : 'neutral'}>
                      {ctr.status.toUpperCase()}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Closed-Won Customer Onboarding Handover Record */}
          {opportunity.onboardingRecord ? (
            <div className="bg-surface-900 border border-emerald-500/30 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Customer Handover & Onboarding Record
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Automatically triggered upon closing deal as WON.
                  </p>
                </div>
                <Badge variant="success">{opportunity.onboardingRecord.status.toUpperCase()}</Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-surface-850 p-3 rounded-lg border border-slate-800 space-y-1.5">
                  <span className="font-semibold text-slate-300">Deliverables Checklist</span>
                  {(opportunity.onboardingRecord.deliverables || []).map((d: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-slate-400">
                      <span>• {d.item}</span>
                      <span className="text-[10px] text-slate-500">{d.timeline}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-surface-850 p-3 rounded-lg border border-slate-800 space-y-1.5">
                  <span className="font-semibold text-slate-300">Payment Milestones</span>
                  {(opportunity.onboardingRecord.paymentMilestones || []).map((m: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-slate-400">
                      <span>• {m.milestone}</span>
                      <span className="text-emerald-400 font-bold">${Number(m.amount).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-surface-900 border border-slate-800 rounded-xl text-xs text-slate-500 text-center">
              Customer Onboarding Handover Record will be automatically initialized when this deal is closed as WON.
            </div>
          )}
        </div>
      )}

      {/* CREATE QUOTATION MODAL */}
      {showQuoteModal && (
        <Modal
          isOpen={showQuoteModal}
          onClose={() => setShowQuoteModal(false)}
          title="Create Exact Decimal Quotation"
        >
          <form onSubmit={handleCreateQuotation} className="space-y-4">
            <div className="p-3 bg-surface-800 rounded-lg text-xs space-y-2">
              <span className="font-bold text-white">Line Item:</span>
              <input
                type="text"
                value={quoteItems[0].description}
                onChange={(e) => {
                  const items = [...quoteItems];
                  items[0].description = e.target.value;
                  setQuoteItems(items);
                }}
                className="w-full bg-surface-900 border border-slate-700 rounded px-2.5 py-1.5 text-white text-xs"
                placeholder="Product description"
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400">Unit Price ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={quoteItems[0].unitPrice}
                    onChange={(e) => {
                      const items = [...quoteItems];
                      items[0].unitPrice = Number(e.target.value);
                      setQuoteItems(items);
                    }}
                    className="w-full bg-surface-900 border border-slate-700 rounded px-2.5 py-1.5 text-white text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={quoteItems[0].quantity}
                    onChange={(e) => {
                      const items = [...quoteItems];
                      items[0].quantity = Number(e.target.value);
                      setQuoteItems(items);
                    }}
                    className="w-full bg-surface-900 border border-slate-700 rounded px-2.5 py-1.5 text-white text-xs"
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Overall Discount (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={quoteDiscount}
                onChange={(e) => setQuoteDiscount(Number(e.target.value))}
                className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
              {quoteDiscount > 15 && (
                <p className="text-[11px] text-amber-400 mt-1">
                  Note: Discount &gt;15% exceeds standard sales representative authority and will require manager governance approval.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowQuoteModal(false)}
                className="px-4 py-2 bg-surface-800 text-slate-300 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingQuote}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-semibold"
              >
                {creatingQuote ? 'Calculating...' : 'Create Quotation'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* CREATE PROPOSAL MODAL */}
      {showProposalModal && (
        <Modal
          isOpen={showProposalModal}
          onClose={() => setShowProposalModal(false)}
          title="Generate Enterprise 14-Section Proposal"
        >
          <form onSubmit={handleCreateProposal} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Proposal Title</label>
              <input
                type="text"
                value={proposalTitle}
                onChange={(e) => setProposalTitle(e.target.value)}
                className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                required
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="aiGenCheck"
                checked={proposalAiGen}
                onChange={(e) => setProposalAiGen(e.target.checked)}
                className="rounded border-slate-700 bg-surface-800 text-brand-600 focus:ring-brand-500"
              />
              <label htmlFor="aiGenCheck" className="text-xs text-slate-300 font-medium cursor-pointer">
                Generate tailored architectural copy using AI Strategy Engine
              </label>
            </div>

            <div className="p-3 bg-surface-800/80 rounded-lg text-xs text-slate-400 space-y-1">
              <div className="font-semibold text-slate-300">Includes all 14 standard enterprise sections:</div>
              <p>Cover page, Executive summary, Customer requirements, Proposed solution, Scope of work, Technical approach, Deliverables, Implementation methodology, Project timeline, Pricing summary, Payment milestones, Support & SLA, Terms & conditions, and Acceptance section.</p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowProposalModal(false)}
                className="px-4 py-2 bg-surface-800 text-slate-300 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingProposal}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-semibold"
              >
                {creatingProposal ? 'Synthesizing 14 Sections...' : 'Generate Proposal'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* LOG NEGOTIATION MODAL */}
      {showNegModal && (
        <Modal
          isOpen={showNegModal}
          onClose={() => setShowNegModal(false)}
          title="Log Negotiation Activity & Objection"
        >
          <form onSubmit={handleLogNegotiation} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Activity Type</label>
              <select
                value={negType}
                onChange={(e) => setNegType(e.target.value)}
                className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              >
                <option value="objection">Customer Objection</option>
                <option value="pricing_counter">Pricing Counter-Proposal</option>
                <option value="concession">Concession Granted</option>
                <option value="meeting">Negotiation Meeting</option>
                <option value="call">Commercial Call</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Summary of Discussion</label>
              <textarea
                rows={2}
                value={negSummary}
                onChange={(e) => setNegSummary(e.target.value)}
                placeholder="e.g. Discussed pricing concerns and proposed 3-milestone structure..."
                className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Specific Customer Objection</label>
              <input
                type="text"
                value={negObjection}
                onChange={(e) => setNegObjection(e.target.value)}
                placeholder="e.g. Budget ceiling limits upfront capital expenditure..."
                className="w-full bg-surface-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNegModal(false)}
                className="px-4 py-2 bg-surface-800 text-slate-300 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingNeg}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-semibold"
              >
                {creatingNeg ? 'Logging...' : 'Log Activity & Generate Talking Points'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* PDF PREVIEW MODAL */}
      {previewPdfHtml && (
        <Modal
          isOpen={!!previewPdfHtml}
          onClose={() => setPreviewPdfHtml(null)}
          title="Printable Proposal Preview"
        >
          <div className="space-y-4">
            <div className="h-[480px] overflow-y-auto bg-white rounded-lg p-4 text-black border border-slate-300">
              <iframe
                title="Proposal Document Preview"
                srcDoc={previewPdfHtml}
                className="w-full h-full border-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  const printWin = window.open('', '_blank');
                  if (printWin) {
                    printWin.document.write(previewPdfHtml);
                    printWin.document.close();
                    printWin.print();
                  }
                }}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-semibold"
              >
                Open in New Tab / Print
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
