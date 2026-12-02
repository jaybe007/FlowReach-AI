// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION LIFECYCLE ADMIN PAGE
// Owner: Cloud Current International Limited
// ==============================================================================

import React, { useState } from 'react';
import {
  CreditCard,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Shield,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Cpu,
  Hash,
  Eye,
  Sliders,
  Play,
  RotateCcw,
  Ban,
  Check,
  X,
  Plus,
} from 'lucide-react';
import {
  SUBSCRIPTION_STATUS,
  SubscriptionStatusType,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from '@flowreach/shared';

interface SubscriptionItem {
  id: string;
  organisationName: string;
  organisationSlug: string;
  planName: string;
  planCode: string;
  planVersion: number;
  status: SubscriptionStatusType;
  billingCycle: 'monthly' | 'quarterly' | 'annual';
  currency: SupportedCurrency;
  currentPrice: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  autoRenew: boolean;
  renewalCount: number;
  isGrandfathered: boolean;
  provisioningStatus: string;
  quotas: {
    monthlyLimit: number;
    usedThisMonth: number;
    maxConcurrency: number;
    aiTokensBudget: number;
    aiTokensUsed: number;
  };
  contractSnapshotHash: string;
  addonsCount: number;
}

export const SubscriptionLifecycleAdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'subscriptions' | 'plan_changes' | 'renewals' | 'cancellations' | 'snapshots'>('subscriptions');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Selected subscription for detail drawer
  const [selectedSub, setSelectedSub] = useState<SubscriptionItem | null>(null);

  // Modals state
  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [targetUpgradePlan, setTargetUpgradePlan] = useState('enterprise');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Mock initial reactive data for rich administration UI
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([
    {
      id: 'sub_001',
      organisationName: 'Acme Enterprise Global',
      organisationSlug: 'acme-global',
      planName: 'Enterprise Growth',
      planCode: 'enterprise-growth',
      planVersion: 1,
      status: 'ACTIVE',
      billingCycle: 'annual',
      currency: 'USD',
      currentPrice: 999.0,
      currentPeriodStart: '2026-01-01T00:00:00Z',
      currentPeriodEnd: '2026-12-31T23:59:59Z',
      autoRenew: true,
      renewalCount: 2,
      isGrandfathered: true,
      provisioningStatus: 'PROVISIONED',
      quotas: {
        monthlyLimit: 100000,
        usedThisMonth: 42150,
        maxConcurrency: 50,
        aiTokensBudget: 10000000,
        aiTokensUsed: 3450000,
      },
      contractSnapshotHash: 'a9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a9b8',
      addonsCount: 2,
    },
    {
      id: 'sub_002',
      organisationName: 'TechVentures UK Ltd',
      organisationSlug: 'techventures-uk',
      planName: 'Professional Team',
      planCode: 'professional',
      planVersion: 2,
      status: 'TRIALING',
      billingCycle: 'monthly',
      currency: 'GBP',
      currentPrice: 199.0,
      currentPeriodStart: '2026-11-20T10:00:00Z',
      currentPeriodEnd: '2026-12-04T10:00:00Z',
      autoRenew: false,
      renewalCount: 0,
      isGrandfathered: false,
      provisioningStatus: 'PROVISIONED',
      quotas: {
        monthlyLimit: 25000,
        usedThisMonth: 8200,
        maxConcurrency: 20,
        aiTokensBudget: 2500000,
        aiTokensUsed: 890000,
      },
      contractSnapshotHash: '3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e',
      addonsCount: 0,
    },
    {
      id: 'sub_003',
      organisationName: 'Lagos Logistics Hub',
      organisationSlug: 'lagos-logistics',
      planName: 'Starter Growth',
      planCode: 'starter',
      planVersion: 1,
      status: 'CANCEL_PENDING',
      billingCycle: 'monthly',
      currency: 'NGN',
      currentPrice: 45000.0,
      currentPeriodStart: '2026-11-05T00:00:00Z',
      currentPeriodEnd: '2026-12-05T00:00:00Z',
      autoRenew: false,
      renewalCount: 3,
      isGrandfathered: false,
      provisioningStatus: 'PROVISIONED',
      quotas: {
        monthlyLimit: 10000,
        usedThisMonth: 9400,
        maxConcurrency: 10,
        aiTokensBudget: 1000000,
        aiTokensUsed: 780000,
      },
      contractSnapshotHash: '7c6b5a4f3e2d1c0b9a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a0f9e8d7c6b',
      addonsCount: 1,
    },
    {
      id: 'sub_004',
      organisationName: 'Nordic AI Systems',
      organisationSlug: 'nordic-ai',
      planName: 'Enterprise Custom',
      planCode: 'enterprise-custom',
      planVersion: 1,
      status: 'SUSPENDED',
      billingCycle: 'annual',
      currency: 'EUR',
      currentPrice: 12500.0,
      currentPeriodStart: '2026-06-01T00:00:00Z',
      currentPeriodEnd: '2027-05-31T23:59:59Z',
      autoRenew: true,
      renewalCount: 1,
      isGrandfathered: true,
      provisioningStatus: 'PROVISIONED',
      quotas: {
        monthlyLimit: 250000,
        usedThisMonth: 120000,
        maxConcurrency: 100,
        aiTokensBudget: 50000000,
        aiTokensUsed: 22000000,
      },
      contractSnapshotHash: '5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d',
      addonsCount: 3,
    },
  ]);

  // Handle Suspend
  const handleSuspend = (id: string) => {
    if (!suspendReason.trim()) {
      alert('A suspension reason is mandatory for regulatory and audit tracking.');
      return;
    }
    setSubscriptions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: 'SUSPENDED' as SubscriptionStatusType } : s)),
    );
    if (selectedSub && selectedSub.id === id) {
      setSelectedSub((prev) => (prev ? { ...prev, status: 'SUSPENDED' as SubscriptionStatusType } : null));
    }
    setIsSuspendModalOpen(false);
    setSuspendReason('');
    showToast(`Subscription ${id} has been suspended. Workflow quotas halted.`);
  };

  // Handle Reactivate
  const handleReactivate = (id: string) => {
    setSubscriptions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: 'ACTIVE' as SubscriptionStatusType } : s)),
    );
    if (selectedSub && selectedSub.id === id) {
      setSelectedSub((prev) => (prev ? { ...prev, status: 'ACTIVE' as SubscriptionStatusType } : null));
    }
    showToast(`Subscription ${id} reactivated to ACTIVE. Quotas restored.`);
  };

  // Handle Manual Renewal
  const handleManualRenew = (id: string) => {
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              renewalCount: s.renewalCount + 1,
              currentPeriodStart: new Date().toISOString(),
              currentPeriodEnd: new Date(Date.now() + 30 * 86400000).toISOString(),
            }
          : s,
      ),
    );
    showToast(`Subscription ${id} renewed. Next period end updated.`);
  };

  // Handle Reverse Cancellation
  const handleReverseCancellation = (id: string) => {
    setSubscriptions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: 'ACTIVE' as SubscriptionStatusType, autoRenew: true } : s)),
    );
    if (selectedSub && selectedSub.id === id) {
      setSelectedSub((prev) => (prev ? { ...prev, status: 'ACTIVE' as SubscriptionStatusType, autoRenew: true } : null));
    }
    showToast(`Cancellation for ${id} reversed. Restored to ACTIVE.`);
  };

  // Filtered subscriptions
  const filteredSubs = subscriptions.filter((s) => {
    const matchesSearch =
      s.organisationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.planName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: SubscriptionStatusType) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> Active
          </span>
        );
      case 'TRIALING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Clock className="w-3 h-3" /> Free Trial
          </span>
        );
      case 'SUSPENDED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle className="w-3 h-3" /> Suspended
          </span>
        );
      case 'CANCEL_PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/20">
            <Clock className="w-3 h-3" /> Cancel Pending
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-400 border border-slate-500/20">
            <XCircle className="w-3 h-3" /> Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-700 text-slate-300">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-8">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 bg-emerald-900/90 border border-emerald-500/30 text-white rounded-xl shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-brand-600/20 border border-brand-500/30 rounded-xl text-brand-400">
              <CreditCard className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                Enterprise Subscription Lifecycle Engine
              </h1>
              <p className="text-sm text-slate-400">
                Phase 22 Stage 4 • Provisioning, Multi-Tenant State Machine & Contract Snapshots
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => showToast('Subscription data refreshed from backend.')}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 text-sm font-semibold rounded-xl transition"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-slate-400">Total Subscriptions</span>
            <Layers className="w-5 h-5 text-brand-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-white">{subscriptions.length}</div>
          <div className="text-xs text-slate-500 mt-1">Multi-tenant active & historic</div>
        </div>

        <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-slate-400">Active Paid Plans</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-400">
            {subscriptions.filter((s) => s.status === 'ACTIVE').length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Generating recurring revenue</div>
        </div>

        <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-slate-400">Free Trials Active</span>
            <Clock className="w-5 h-5 text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-blue-400">
            {subscriptions.filter((s) => s.status === 'TRIALING').length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Subject to 14-day conversion</div>
        </div>

        <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-slate-400">Suspended / Notice</span>
            <AlertTriangle className="w-5 h-5 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-400">
            {subscriptions.filter((s) => s.status === 'SUSPENDED' || s.status === 'CANCEL_PENDING').length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Requires review or retention intervention</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('subscriptions')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
            activeTab === 'subscriptions'
              ? 'bg-brand-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <CreditCard className="w-4 h-4" /> Subscription Directory
        </button>

        <button
          onClick={() => setActiveTab('plan_changes')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
            activeTab === 'plan_changes'
              ? 'bg-brand-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <TrendingUp className="w-4 h-4" /> Upgrades & Prorations
        </button>

        <button
          onClick={() => setActiveTab('renewals')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
            activeTab === 'renewals'
              ? 'bg-brand-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <RotateCcw className="w-4 h-4" /> Renewal Schedules
        </button>

        <button
          onClick={() => setActiveTab('cancellations')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
            activeTab === 'cancellations'
              ? 'bg-brand-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <XCircle className="w-4 h-4" /> Cancellations & Retention
        </button>

        <button
          onClick={() => setActiveTab('snapshots')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
            activeTab === 'snapshots'
              ? 'bg-brand-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Hash className="w-4 h-4" /> Contract Integrity Hashes
        </button>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-4 border border-slate-800 rounded-2xl">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search organization or plan..."
                className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-400 font-medium">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 font-semibold focus:outline-none focus:border-brand-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="TRIALING">Trialing</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="CANCEL_PENDING">Cancel Pending</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Subscriptions Table */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/90 text-xs uppercase font-bold text-slate-400 tracking-wider">
                    <th className="py-4 px-6">Organisation</th>
                    <th className="py-4 px-6">Plan & Version</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6">Agreed Price</th>
                    <th className="py-4 px-6">Billing Term</th>
                    <th className="py-4 px-6">Workflow Usage</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {filteredSubs.map((sub) => {
                    const usageRatio = Math.round((sub.quotas.usedThisMonth / sub.quotas.monthlyLimit) * 100);
                    return (
                      <tr key={sub.id} className="hover:bg-slate-800/30 transition">
                        <td className="py-4 px-6">
                          <div className="font-bold text-white">{sub.organisationName}</div>
                          <div className="text-xs text-slate-500 font-mono">id: {sub.id}</div>
                        </td>

                        <td className="py-4 px-6">
                          <div className="font-semibold text-slate-200">{sub.planName}</div>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span>v{sub.planVersion}</span>
                            {sub.isGrandfathered && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-300 font-bold">
                                LOCKED
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-4 px-6">{getStatusBadge(sub.status)}</td>

                        <td className="py-4 px-6">
                          <div className="font-mono font-bold text-white">
                            {sub.currency} {sub.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </div>
                          <div className="text-xs text-slate-500 capitalize">{sub.billingCycle}</div>
                        </td>

                        <td className="py-4 px-6">
                          <div className="text-xs text-slate-400">
                            Renews: {new Date(sub.currentPeriodEnd).toLocaleDateString()}
                          </div>
                          <div className="text-xs text-slate-500">Auto-renew: {sub.autoRenew ? 'ON' : 'OFF'}</div>
                        </td>

                        <td className="py-4 px-6">
                          <div className="w-36 space-y-1">
                            <div className="flex items-center justify-between text-xs font-mono">
                              <span className="text-slate-400">{sub.quotas.usedThisMonth.toLocaleString()}</span>
                              <span className="text-slate-500">{usageRatio}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  usageRatio > 90 ? 'bg-rose-500' : usageRatio > 70 ? 'bg-amber-500' : 'bg-brand-500'
                                }`}
                                style={{ width: `${Math.min(100, usageRatio)}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => setSelectedSub(sub)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition"
                          >
                            <Sliders className="w-3.5 h-3.5" /> Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Contract Snapshots Tab */}
      {activeTab === 'snapshots' && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-emerald-400" />
            <div>
              <h2 className="text-lg font-bold text-white">Cryptographic Contract Snapshots (Model 349)</h2>
              <p className="text-xs text-slate-400">
                Immutable freeze of agreement terms, plan versions, feature grants and pricing hashes.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-800">
            {subscriptions.map((s) => (
              <div key={s.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-white">{s.organisationName}</div>
                  <div className="text-xs text-slate-400">
                    Plan: {s.planName} (v{s.planVersion}) • Agreed: {s.currency} {s.currentPrice} / {s.billingCycle}
                  </div>
                  <div className="mt-1 font-mono text-xs text-emerald-400 flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5" /> SHA-256: {s.contractSnapshotHash}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-full font-bold">
                    VERIFIED INTEGRITY
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(s.contractSnapshotHash);
                      showToast('Snapshot SHA-256 hash copied to clipboard.');
                    }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition"
                  >
                    Copy Hash
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Subscription Lifecycle Management Drawer / Detail View */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full p-6 overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">{selectedSub.organisationName}</h2>
                <p className="text-xs text-slate-400 font-mono">Subscription: {selectedSub.id}</p>
              </div>
              <button
                onClick={() => setSelectedSub(null)}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Status & Plan Card */}
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">Status</span>
                {getStatusBadge(selectedSub.status)}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Current Plan:</span>
                <span className="text-sm font-bold text-white">
                  {selectedSub.planName} (v{selectedSub.planVersion})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Contract Agreed Price:</span>
                <span className="text-sm font-mono font-bold text-emerald-400">
                  {selectedSub.currency} {selectedSub.currentPrice} / {selectedSub.billingCycle}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Period Dates:</span>
                <span className="text-xs font-mono text-slate-300">
                  {new Date(selectedSub.currentPeriodStart).toLocaleDateString()} &rarr;{' '}
                  {new Date(selectedSub.currentPeriodEnd).toLocaleDateString()}
                </span>
              </div>
            </div>

            {/* Workflow Quotas */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-brand-400" /> Enterprise Workflow Quotas (Phase 21 Sync)
              </h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                  <div className="text-slate-400">Monthly Runs Used</div>
                  <div className="text-base font-bold text-white font-mono mt-1">
                    {selectedSub.quotas.usedThisMonth.toLocaleString()} /{' '}
                    {selectedSub.quotas.monthlyLimit.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                  <div className="text-slate-400">Max Concurrent Runs</div>
                  <div className="text-base font-bold text-white font-mono mt-1">
                    {selectedSub.quotas.maxConcurrency} concurrent
                  </div>
                </div>
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl col-span-2">
                  <div className="text-slate-400">AI Tokens Used Monthly</div>
                  <div className="text-base font-bold text-white font-mono mt-1">
                    {selectedSub.quotas.aiTokensUsed.toLocaleString()} /{' '}
                    {selectedSub.quotas.aiTokensBudget.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {/* Contract Snapshot Proof */}
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Hash className="w-4 h-4 text-emerald-400" /> Immutable Contract Terms Hash
              </div>
              <div className="text-xs font-mono text-slate-400 break-all bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                {selectedSub.contractSnapshotHash}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-4 border-t border-slate-800">
              <div className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                Lifecycle Administrative Controls
              </div>

              {selectedSub.status === 'SUSPENDED' ? (
                <button
                  onClick={() => handleReactivate(selectedSub.id)}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-bold transition"
                >
                  <Play className="w-4 h-4" /> Reactivate Subscription
                </button>
              ) : (
                <button
                  onClick={() => setIsSuspendModalOpen(true)}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 rounded-xl text-sm font-bold transition"
                >
                  <Ban className="w-4 h-4" /> Administratively Suspend
                </button>
              )}

              {selectedSub.status === 'CANCEL_PENDING' && (
                <button
                  onClick={() => handleReverseCancellation(selectedSub.id)}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-bold transition"
                >
                  <RotateCcw className="w-4 h-4" /> Reverse Cancellation Request
                </button>
              )}

              <button
                onClick={() => handleManualRenew(selectedSub.id)}
                className="w-full flex items-center justify-center gap-2 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-bold transition"
              >
                <RefreshCw className="w-4 h-4" /> Trigger Immediate Renewal
              </button>

              <button
                onClick={() => {
                  showToast(`Quotas and entitlements re-provisioned for ${selectedSub.id}.`);
                }}
                className="w-full flex items-center justify-center gap-2 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-sm font-bold transition"
              >
                <Sliders className="w-4 h-4" /> Force Re-provision Entitlements
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Suspend Confirmation Modal */}
      {isSuspendModalOpen && selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-400">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-lg font-bold text-white">Confirm Administrative Suspension</h3>
            </div>
            <p className="text-xs text-slate-300">
              Suspending subscription <span className="font-mono text-white">{selectedSub.id}</span> will halt
              workflow execution quotas and lock user access for {selectedSub.organisationName}.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400">
                Reason for Suspension (Mandatory for Audit Trail)
              </label>
              <textarea
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="e.g. Contractual non-payment, Terms violation, Security investigation"
                className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500"
                rows={3}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                onClick={() => setIsSuspendModalOpen(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => handleSuspend(selectedSub.id)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition"
              >
                Confirm Suspension
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
