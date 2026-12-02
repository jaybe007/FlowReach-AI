import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  UserCheck,
  ShieldAlert,
  ArrowRight,
  Filter,
  RefreshCw,
  Search,
  Plus,
  Send,
  FileText,
  UserPlus,
  Calendar,
} from 'lucide-react';
import { workflowApprovalApi } from '../api/workflow-approval.api';
import {
  IApprovalRequest,
  IApprovalPolicy,
  IApprovalDelegation,
  IApprovalForm,
} from '@flowreach/shared';

export const EnterpriseWorkflowApprovalsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'inbox' | 'all' | 'policies' | 'delegations' | 'forms'>('inbox');
  const [inboxItems, setInboxItems] = useState<IApprovalRequest[]>([]);
  const [allItems, setAllItems] = useState<IApprovalRequest[]>([]);
  const [policies, setPolicies] = useState<IApprovalPolicy[]>([]);
  const [delegations, setDelegations] = useState<IApprovalDelegation[]>([]);
  const [forms, setForms] = useState<IApprovalForm[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedRequest, setSelectedRequest] = useState<IApprovalRequest | null>(null);

  // Decision modal state
  const [decisionModalOpen, setDecisionModalOpen] = useState<boolean>(false);
  const [decisionType, setDecisionType] = useState<'approved' | 'rejected' | 'changes_requested' | 'delegated'>('approved');
  const [comments, setComments] = useState<string>('');
  const [delegateeUserId, setDelegateeUserId] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Delegation modal state
  const [delegationModalOpen, setDelegationModalOpen] = useState<boolean>(false);
  const [newDelegateeId, setNewDelegateeId] = useState<string>('');
  const [newDelegationReason, setNewDelegationReason] = useState<string>('');
  const [newDelegationStartDate, setNewDelegationStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [newDelegationEndDate, setNewDelegationEndDate] = useState<string>(
    new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
  );

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'inbox') {
        const data = await workflowApprovalApi.getInbox();
        setInboxItems(data || []);
      } else if (activeTab === 'all') {
        const data = await workflowApprovalApi.getRequests();
        setAllItems(data || []);
      } else if (activeTab === 'policies') {
        const data = await workflowApprovalApi.getPolicies();
        setPolicies(data || []);
      } else if (activeTab === 'delegations') {
        const data = await workflowApprovalApi.getDelegations();
        setDelegations(data || []);
      } else if (activeTab === 'forms') {
        const data = await workflowApprovalApi.getForms();
        setForms(data || []);
      }
    } catch (err) {
      console.error('Failed to load approval data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDecision = (req: IApprovalRequest, type: 'approved' | 'rejected' | 'changes_requested' | 'delegated') => {
    setSelectedRequest(req);
    setDecisionType(type);
    setComments('');
    setDelegateeUserId('');
    setDecisionModalOpen(true);
  };

  const handleSubmitDecision = async () => {
    if (!selectedRequest) return;
    setSubmitting(true);
    try {
      await workflowApprovalApi.submitDecision(selectedRequest.id, {
        decision: decisionType,
        comments,
        delegatedToUserId: decisionType === 'delegated' ? delegateeUserId : undefined,
      });
      setDecisionModalOpen(false);
      await loadData();
    } catch (err: any) {
      alert(`Decision submission failed: ${err.message || 'Unknown error'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateDelegation = async () => {
    if (!newDelegateeId) {
      alert('Please select or specify a delegatee user ID.');
      return;
    }
    setSubmitting(true);
    try {
      await workflowApprovalApi.createDelegation({
        delegateeUserId: newDelegateeId,
        startDate: newDelegationStartDate,
        endDate: newDelegationEndDate,
        reason: newDelegationReason,
      });
      setDelegationModalOpen(false);
      await loadData();
    } catch (err: any) {
      alert(`Failed to create delegation: ${err.message || 'Unknown error'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const formatPriority = (priority: string) => {
    const map: Record<string, { label: string; bg: string; text: string }> = {
      urgent: { label: 'URGENT', bg: 'bg-red-100', text: 'text-red-700' },
      high: { label: 'HIGH', bg: 'bg-orange-100', text: 'text-orange-700' },
      normal: { label: 'NORMAL', bg: 'bg-blue-100', text: 'text-blue-700' },
      low: { label: 'LOW', bg: 'bg-gray-100', text: 'text-gray-700' },
    };
    const conf = map[priority] || map.normal;
    return (
      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${conf.bg} ${conf.text}`}>
        {conf.label}
      </span>
    );
  };

  const formatSlaCountdown = (expiresAt?: Date | string | null) => {
    if (!expiresAt) return <span className="text-gray-400">No SLA</span>;
    const expiry = new Date(expiresAt).getTime();
    const now = Date.now();
    const diffMs = expiry - now;

    if (diffMs <= 0) {
      return (
        <span className="flex items-center text-red-600 font-medium text-xs">
          <ShieldAlert className="w-3.5 h-3.5 mr-1" />
          SLA Breached
        </span>
      );
    }

    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    const isWarning = hours < 2;

    return (
      <span className={`flex items-center text-xs font-medium ${isWarning ? 'text-amber-600' : 'text-gray-600'}`}>
        <Clock className="w-3.5 h-3.5 mr-1" />
        {hours}h {mins}m remaining
      </span>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Human Approvals & SLA Operations</h1>
          <p className="text-sm text-gray-500 mt-1">
            Review, decide, and escalate interactive human decisions across distributed enterprise workflows.
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => loadData()}
            className="flex items-center px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button
            onClick={() => setDelegationModalOpen(true)}
            className="flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition shadow-sm"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Delegate Authority
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {[
            { id: 'inbox', label: 'My Approval Inbox', count: inboxItems.length },
            { id: 'all', label: 'All Requests' },
            { id: 'policies', label: 'Consensus Policies' },
            { id: 'delegations', label: 'Active Delegations' },
            { id: 'forms', label: 'Interactive Forms' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className="ml-2 bg-indigo-100 text-indigo-600 py-0.5 px-2 rounded-full text-xs font-semibold">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading approval subsystem data...</div>
      ) : activeTab === 'inbox' ? (
        inboxItems.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-dashed border-gray-300">
            <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-3" />
            <h3 className="text-base font-semibold text-gray-800">Your Approval Inbox is Clear</h3>
            <p className="text-sm text-gray-500 mt-1">There are no pending approval decisions waiting for your action.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 divide-y divide-gray-200">
            {inboxItems.map((item) => (
              <div key={item.id} className="p-5 hover:bg-gray-50 transition flex items-center justify-between">
                <div className="space-y-1.5 flex-1 pr-6">
                  <div className="flex items-center space-x-3">
                    <h3 className="text-base font-semibold text-gray-900">{item.approvalTitle}</h3>
                    {formatPriority(item.priority)}
                    {item.chainLevel > 1 && (
                      <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-purple-100 text-purple-700">
                        Chain Level {item.chainLevel}/{item.maxChainLevels}
                      </span>
                    )}
                  </div>
                  {item.approvalDescription && (
                    <p className="text-sm text-gray-600">{item.approvalDescription}</p>
                  )}
                  <div className="flex items-center space-x-4 text-xs text-gray-500 pt-1">
                    <span>Node: <code className="bg-gray-100 px-1 py-0.5 rounded">{item.nodeKey}</code></span>
                    <span>Required Role: <strong>{item.requiredRole}</strong></span>
                    {formatSlaCountdown(item.expiresAt)}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleOpenDecision(item, 'approved')}
                    className="flex items-center px-3.5 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition"
                  >
                    <CheckCircle className="w-4 h-4 mr-1.5" />
                    Approve
                  </button>
                  <button
                    onClick={() => handleOpenDecision(item, 'rejected')}
                    className="flex items-center px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition"
                  >
                    <XCircle className="w-4 h-4 mr-1.5" />
                    Reject
                  </button>
                  <button
                    onClick={() => handleOpenDecision(item, 'changes_requested')}
                    className="flex items-center px-3 py-1.5 border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-lg text-sm font-medium transition"
                  >
                    Changes
                  </button>
                  <button
                    onClick={() => handleOpenDecision(item, 'delegated')}
                    className="flex items-center px-3 py-1.5 border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-lg text-sm font-medium transition"
                  >
                    Delegate
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'all' ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title & Details</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Priority</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Chain Level</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {allItems.map((req) => (
                <tr key={req.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-900">{req.approvalTitle}</div>
                    <div className="text-xs text-gray-500">Exec: {req.executionId}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="capitalize text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-800">
                      {req.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">{formatPriority(req.priority)}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {req.chainLevel} of {req.maxChainLevels}
                  </td>
                  <td className="px-6 py-4 text-xs text-gray-500">
                    {new Date(req.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'policies' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {policies.map((p) => (
            <div key={p.id} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-3">
              <div className="flex justify-between items-start">
                <h3 className="font-bold text-gray-900">{p.name}</h3>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                  {p.outcomeRule}
                </span>
              </div>
              <p className="text-sm text-gray-600">{p.description || 'Enterprise consensus policy'}</p>
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 pt-2 border-t">
                <div>Min Approvals: <strong>{p.minimumApprovalCount}</strong></div>
                <div>Majority Threshold: <strong>{p.majorityThresholdPct}%</strong></div>
                <div>Self-Approval: <strong>{p.allowSelfApproval ? 'Permitted' : 'Prohibited'}</strong></div>
                <div>Delegation: <strong>{p.allowDelegation ? 'Allowed' : 'Disallowed'}</strong></div>
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === 'delegations' ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Delegator</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Delegatee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Validity Period</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Scope</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {delegations.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{d.delegatorUserId}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{d.delegateeUserId || d.delegateeRole}</td>
                  <td className="px-6 py-4 text-xs text-gray-500">
                    {new Date(d.startDate).toLocaleDateString()} &rarr; {new Date(d.endDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-gray-700">{d.scope}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{d.reason || 'None provided'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {forms.map((f) => (
            <div key={f.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-2">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-gray-900">{f.title || f.name}</h3>
              </div>
              <p className="text-sm text-gray-600">{f.description || 'Interactive human input form'}</p>
              <div className="text-xs text-gray-500 pt-2 border-t">
                Version {f.version} &bull; {f.schema?.length || 0} configured fields
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Decision Modal */}
      {decisionModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">
              Confirm Decision: <span className="capitalize">{decisionType.replace('_', ' ')}</span>
            </h3>
            <p className="text-sm text-gray-600">
              You are resolving request <strong>"{selectedRequest.approvalTitle}"</strong> for execution{' '}
              <code className="text-xs bg-gray-100 px-1 py-0.5 rounded">{selectedRequest.executionId}</code>.
            </p>

            {decisionType === 'delegated' ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Delegate To User ID:
                </label>
                <input
                  type="text"
                  value={delegateeUserId}
                  onChange={(e) => setDelegateeUserId(e.target.value)}
                  placeholder="e.g. user_manager_42"
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            ) : null}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Decision Notes / Comments:
              </label>
              <textarea
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Optional explanation or compliance reasoning..."
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-3 border-t">
              <button
                onClick={() => setDecisionModalOpen(false)}
                className="px-4 py-2 border rounded-lg text-sm text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitDecision}
                disabled={submitting}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Confirm Decision'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delegation Modal */}
      {delegationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">Delegate Approval Authority</h3>
            <p className="text-sm text-gray-600">
              Grant proxy approval rights to another user during scheduled absence.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Delegatee User ID:</label>
                <input
                  type="text"
                  value={newDelegateeId}
                  onChange={(e) => setNewDelegateeId(e.target.value)}
                  placeholder="e.g. usr_deputy_director_01"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date:</label>
                  <input
                    type="date"
                    value={newDelegationStartDate}
                    onChange={(e) => setNewDelegationStartDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date:</label>
                  <input
                    type="date"
                    value={newDelegationEndDate}
                    onChange={(e) => setNewDelegationEndDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason / Notes:</label>
                <textarea
                  rows={2}
                  value={newDelegationReason}
                  onChange={(e) => setNewDelegationReason(e.target.value)}
                  placeholder="e.g. Annual leave coverage"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-3 border-t">
              <button
                onClick={() => setDelegationModalOpen(false)}
                className="px-4 py-2 border rounded-lg text-sm text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateDelegation}
                disabled={submitting}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Grant Delegation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
