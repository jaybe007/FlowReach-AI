import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Activity,
  LifeBuoy,
  ShieldCheck,
  TrendingUp,
  Sparkles,
  Mail,
  Phone,
  Building,
  CheckCircle,
  AlertCircle,
  Clock,
  ChevronRight,
  X,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

interface CustomerAccount {
  id: string;
  customerNumber: string;
  companyName: string;
  industry?: string;
  customerStatus: string;
  classification: string;
  healthScore: number;
  healthClassification: string;
  mrr: number;
  arr: number;
  currency: string;
  contractRenewalDate?: string;
  contacts: CustomerContact[];
  accountManager?: { firstName: string; lastName: string; email: string };
  csm?: { firstName: string; lastName: string; email: string };
}

interface CustomerContact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  jobTitle?: string;
  isPrimary: boolean;
  portalRole: string;
}

interface Customer360Overview {
  customer: CustomerAccount;
  onboarding: any;
  health: {
    currentScore: number;
    classification: string;
    history: any[];
  };
  support: {
    recentTickets: any[];
    openTicketsCount: number;
    criticalTicketsCount: number;
  };
  renewals: any[];
  expansions: any[];
  feedback: any[];
  retention: any;
}

export const Customer360Page: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const [customers, setCustomers] = useState<CustomerAccount[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerAccount | null>(null);
  const [overview, setOverview] = useState<Customer360Overview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState<boolean>(false);
  const [aiReviewResult, setAiReviewResult] = useState<any | null>(null);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [newCompany, setNewCompany] = useState({ companyName: '', industry: 'SaaS', mrr: 1500 });

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<any>('/customer-success/customers', {
        params: { search: search || undefined },
      });
      setCustomers(res.items || []);
    } catch (err) {
      console.error('Failed to load customers', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [search]);

  const handleSelectCustomer = async (cust: CustomerAccount) => {
    setSelectedCustomer(cust);
    setAiReviewResult(null);
    try {
      setOverviewLoading(true);
      const res = await apiClient.get<Customer360Overview>(`/customer-success/customers/${cust.id}/360`);
      setOverview(res);
    } catch (err) {
      console.error('Failed to load 360 overview', err);
    } finally {
      setOverviewLoading(false);
    }
  };

  const handleRunAiReview = async (id: string) => {
    try {
      const res = await apiClient.post<any>(`/customer-success/customers/${id}/ai/review`);
      setAiReviewResult(res);
    } catch (err: any) {
      alert(`AI Review failed: ${err.message}`);
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/customer-success/customers', newCompany);
      setShowCreateModal(false);
      setNewCompany({ companyName: '', industry: 'SaaS', mrr: 1500 });
      fetchCustomers();
    } catch (err: any) {
      alert(`Create failed: ${err.message}`);
    }
  };

  const getHealthBadge = (classification: string, score: number) => {
    if (classification === 'excellent' || score >= 85) return <Badge variant="success">{score} Excellent</Badge>;
    if (classification === 'healthy' || score >= 70) return <Badge variant="info">{score} Healthy</Badge>;
    if (classification === 'needs_attention' || score >= 50) return <Badge variant="warning">{score} Attention</Badge>;
    return <Badge variant="danger">{score} At Risk</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Customer 360 Management</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Unified directory of enterprise client accounts, multi-contact governance, and health diagnostics.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>New Customer Account</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center space-x-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search accounts by company name, customer number, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-transparent py-2 pl-9 pr-4 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:outline-none dark:border-gray-700 dark:text-white"
          />
        </div>
      </div>

      {/* Layout Grid: Customer Table + 360 Side Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Customer Accounts Table */}
        <div className={`rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 ${selectedCustomer ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Company / ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Health Score
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    MRR / ARR
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    CSM
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-gray-500">
                      Loading customer accounts...
                    </td>
                  </tr>
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-gray-500">
                      No customer accounts found.
                    </td>
                  </tr>
                ) : (
                  customers.map((cust) => (
                    <tr
                      key={cust.id}
                      onClick={() => handleSelectCustomer(cust)}
                      className={`cursor-pointer transition hover:bg-gray-50 dark:hover:bg-gray-800/60 ${
                        selectedCustomer?.id === cust.id ? 'bg-indigo-50/50 dark:bg-indigo-950/20' : ''
                      }`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900 dark:text-white">{cust.companyName}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{cust.customerNumber} • {cust.industry || 'General'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getHealthBadge(cust.healthClassification, cust.healthScore)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300 capitalize">
                          {cust.customerStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        <div>${Number(cust.mrr).toLocaleString()}/mo</div>
                        <div className="text-xs text-gray-500">${Number(cust.arr).toLocaleString()}/yr</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {cust.csm ? `${cust.csm.firstName} ${cust.csm.lastName}` : 'Unassigned'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        <ChevronRight className="inline-block h-5 w-5 text-gray-400" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Customer 360 Drawer */}
        {selectedCustomer && (
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:col-span-1 space-y-6">
            <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{selectedCustomer.companyName}</h2>
                <p className="text-xs text-gray-500">{selectedCustomer.customerNumber} • 360 View</p>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* AI Account Review Card */}
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-indigo-700 dark:text-indigo-300 font-semibold text-sm">
                  <Sparkles className="h-4 w-4" />
                  <span>AI Customer Success Agent</span>
                </div>
                <button
                  onClick={() => handleRunAiReview(selectedCustomer.id)}
                  className="rounded bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  Conduct Review
                </button>
              </div>
              {aiReviewResult && (
                <div className="mt-3 text-xs space-y-2 text-gray-700 dark:text-gray-300">
                  <p className="font-medium">{aiReviewResult.executiveSummary}</p>
                  {aiReviewResult.engagementDecayDetected && (
                    <div className="text-rose-600 dark:text-rose-400 font-medium">
                      ⚠️ Decay Detected: {aiReviewResult.decayIndicators[0]}
                    </div>
                  )}
                  <div>
                    <span className="font-semibold">Recommended Playbooks:</span>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5">
                      {aiReviewResult.recommendedPlaybooks.map((p: string, idx: number) => (
                        <li key={idx}>{p}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                <span className="text-xs text-gray-500">Health Score</span>
                <div className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
                  {selectedCustomer.healthScore}/100
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                <span className="text-xs text-gray-500">Open Tickets</span>
                <div className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
                  {overview?.support?.openTicketsCount || 0}
                </div>
              </div>
            </div>

            {/* Contacts Directory */}
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400 mb-2">
                Authorized Contacts ({overview?.customer?.contacts?.length || 0})
              </h3>
              <div className="space-y-2">
                {overview?.customer?.contacts?.map((c) => (
                  <div key={c.id} className="rounded-lg border border-gray-100 p-2.5 dark:border-gray-800 text-xs">
                    <div className="flex items-center justify-between font-medium text-gray-900 dark:text-white">
                      <span>{c.firstName} {c.lastName} {c.isPrimary && '★ Primary'}</span>
                      <span className="capitalize text-gray-400">{c.portalRole}</span>
                    </div>
                    <div className="mt-1 text-gray-500 flex items-center space-x-2">
                      <Mail className="h-3 w-3" />
                      <span>{c.email}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Onboarding Record */}
            {overview?.onboarding && (
              <div className="border-t pt-4 dark:border-gray-800">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400 mb-2">
                  10-Stage Onboarding
                </h3>
                <div className="rounded-lg border border-gray-100 p-3 dark:border-gray-800 text-xs space-y-2">
                  <div className="flex justify-between font-medium">
                    <span>{overview.onboarding.title}</span>
                    <span>{overview.onboarding.progressPercent}%</span>
                  </div>
                  <div className="w-full bg-gray-200 h-2 rounded-full dark:bg-gray-700">
                    <div
                      className="bg-indigo-600 h-2 rounded-full"
                      style={{ width: `${overview.onboarding.progressPercent}%` }}
                    ></div>
                  </div>
                  <div className="text-gray-500">
                    Stage {overview.onboarding.currentStageIndex}/10 • Status: {overview.onboarding.status}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create Customer Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Create Customer Account</h2>
            <form onSubmit={handleCreateCustomer} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Company Name</label>
                <input
                  type="text"
                  required
                  value={newCompany.companyName}
                  onChange={(e) => setNewCompany({ ...newCompany, companyName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Industry</label>
                <input
                  type="text"
                  value={newCompany.industry}
                  onChange={(e) => setNewCompany({ ...newCompany, industry: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Monthly Recurring Revenue (USD)</label>
                <input
                  type="number"
                  value={newCompany.mrr}
                  onChange={(e) => setNewCompany({ ...newCompany, mrr: parseFloat(e.target.value) || 0 })}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
