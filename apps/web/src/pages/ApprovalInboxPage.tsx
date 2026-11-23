import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, Clock, AlertTriangle, FileText, Check, ChevronRight } from 'lucide-react';

interface IApprovalItem {
  id: string;
  actionType: string;
  initiatingAgent: string;
  targetEntity: string;
  riskCategory: string;
  proposedContent: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export const ApprovalInboxPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [approvals, setApprovals] = useState<IApprovalItem[]>([
    {
      id: 'app-001',
      actionType: 'send_email',
      initiatingAgent: 'Sales Communication Agent',
      targetEntity: 'Acme Global Corp (Lead #8841)',
      riskCategory: 'category_c_high_impact',
      proposedContent:
        'Subject: Tailored B2B Automation Solutions for Acme Global\n\nDear Director of Operations,\n\nWe noticed your recent expansion in California and would love to introduce FlowReach AI...',
      requestedAt: '10 mins ago',
      status: 'pending',
    },
    {
      id: 'app-002',
      actionType: 'publish_telegram',
      initiatingAgent: 'Sales Communication Agent',
      targetEntity: 'Executive Leadership Channel',
      riskCategory: 'category_c_high_impact',
      proposedContent:
        '📢 High-Value Deal Alert: NovaTech has moved to Proposal stage ($45,000 ARR).',
      requestedAt: '35 mins ago',
      status: 'pending',
    },
    {
      id: 'app-003',
      actionType: 'update_major_deal',
      initiatingAgent: 'CRM Management Agent',
      targetEntity: 'Apex Solar (Deal Value: $80,000)',
      riskCategory: 'category_c_high_impact',
      proposedContent: 'Increase estimated deal value from $50,000 to $80,000 based on enterprise tier request.',
      requestedAt: '2 hours ago',
      status: 'pending',
    },
  ]);

  const handleResolve = (id: string, status: 'approved' | 'rejected') => {
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a)),
    );
  };

  const pendingItems = approvals.filter((a) => a.status === 'pending');
  const historyItems = approvals.filter((a) => a.status !== 'pending');

  return (
    <div className="p-8 space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-emerald-400" />
            Human Approval Inbox
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Supervise and authorize consequential, external, and high-impact actions proposed by AI Agents.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-surface-900 border border-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === 'pending'
                ? 'bg-brand-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Pending Review ({pendingItems.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === 'history'
                ? 'bg-brand-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Resolution History ({historyItems.length})
          </button>
        </div>
      </div>

      {/* Pending Items View */}
      {activeTab === 'pending' && (
        <div className="space-y-4">
          {pendingItems.length === 0 ? (
            <div className="bg-surface-900 border border-slate-800 rounded-2xl p-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-white">Inbox Zero!</h3>
              <p className="text-sm text-slate-400 mt-1">
                All proposed AI operations have been reviewed and approved.
              </p>
            </div>
          ) : (
            pendingItems.map((item) => (
              <div
                key={item.id}
                className="bg-surface-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4 transition-all"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-wider">
                      {item.actionType.replace(/_/g, ' ')}
                    </span>
                    <span className="text-sm font-bold text-white">{item.targetEntity}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span>Agent: <b className="text-slate-200">{item.initiatingAgent}</b></span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {item.requestedAt}
                    </span>
                  </div>
                </div>

                {/* Proposed Payload Content */}
                <div className="bg-surface-950 border border-slate-800/80 rounded-xl p-4 font-mono text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {item.proposedContent}
                </div>

                {/* Action Bar */}
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2 text-xs text-amber-400">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="font-medium">Category C: Will execute immediately upon approval</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleResolve(item.id, 'rejected')}
                      className="px-4 py-2 bg-surface-950 hover:bg-rose-500/10 border border-slate-700 hover:border-rose-500/30 text-rose-400 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject</span>
                    </button>
                    <button
                      onClick={() => handleResolve(item.id, 'approved')}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 transition-all"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve & Execute</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* History Items View */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {historyItems.length === 0 ? (
            <div className="bg-surface-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 text-sm">
              No historical approvals recorded yet.
            </div>
          ) : (
            historyItems.map((item) => (
              <div
                key={item.id}
                className="bg-surface-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-200">{item.actionType.toUpperCase()}</span>
                    <span className="text-xs text-slate-400">on {item.targetEntity}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Initiator: {item.initiatingAgent}</p>
                </div>
                <div>
                  <span
                    className={`text-xs px-3 py-1 rounded-full font-semibold border ${
                      item.status === 'approved'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}
                  >
                    {item.status.toUpperCase()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
