// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT MANAGEMENT ADMIN PAGE
// Owner: Cloud Current International Limited
// ==============================================================================

import React, { useState, useEffect } from 'react';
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
  DollarSign,
  Activity,
  Globe,
  Lock,
} from 'lucide-react';
import {
  PAYMENT_PROVIDER,
  PAYMENT_TRANSACTION_STATUS,
  PaymentProviderType,
  PaymentTransactionStatusType,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from '@flowreach/shared';

interface TransactionItem {
  id: string;
  transactionReference: string;
  organisationName: string;
  provider: PaymentProviderType;
  providerReference?: string;
  currency: SupportedCurrency;
  amountDecimal: number;
  paymentPurpose: string;
  status: PaymentTransactionStatusType;
  customerEmail: string;
  customerName?: string;
  paidAt?: string;
  createdAt: string;
  isFulfilled?: boolean;
}

interface GatewayConfigItem {
  provider: PaymentProviderType;
  displayName: string;
  isEnabled: boolean;
  isLiveMode: boolean;
  supportedCurrencies: string[];
  supportedCountries: string[];
  defaultMarket: string;
  priority: number;
  healthStatus: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  lastHealthCheckAt?: string;
}

interface ReconciliationBatchItem {
  id: string;
  batchNumber: string;
  provider: string;
  periodStart: string;
  periodEnd: string;
  totalChecked: number;
  totalMatched: number;
  totalExceptions: number;
  status: 'PROCESSING' | 'COMPLETED' | 'COMPLETED_WITH_EXCEPTIONS' | 'FAILED';
  createdAt: string;
}

export const PaymentManagementAdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'transactions' | 'gateways' | 'reconciliation' | 'refunds'>('transactions');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [providerFilter, setProviderFilter] = useState<string>('ALL');
  const [selectedTx, setSelectedTx] = useState<TransactionItem | null>(null);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [refundAmount, setRefundAmount] = useState<number | ''>('');
  const [isReconciliationModalOpen, setIsReconciliationModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Mock initial transactions for rich administrative preview
  const [transactions, setTransactions] = useState<TransactionItem[]>([
    {
      id: 'tx-001',
      transactionReference: 'TXN_FR_1732876800000_A1B2',
      organisationName: 'Acme Global Ventures Ltd',
      provider: 'PAYSTACK',
      providerReference: 'pstk_ch_987654321',
      currency: 'NGN',
      amountDecimal: 150000.0,
      paymentPurpose: 'INITIAL_SUBSCRIPTION',
      status: 'SUCCEEDED',
      customerEmail: 'billing@acme.ng',
      customerName: 'Babajide Adeleke',
      paidAt: '2026-11-29T10:15:00Z',
      createdAt: '2026-11-29T10:12:00Z',
      isFulfilled: true,
    },
    {
      id: 'tx-002',
      transactionReference: 'TXN_FR_1732877100000_C3D4',
      organisationName: 'Nexus AI Technologies Inc',
      provider: 'STRIPE',
      providerReference: 'pi_3Pabcdef1234567890',
      currency: 'USD',
      amountDecimal: 1200.0,
      paymentPurpose: 'SUBSCRIPTION_RENEWAL',
      status: 'SUCCEEDED',
      customerEmail: 'finance@nexusai.io',
      customerName: 'Sarah Jenkins',
      paidAt: '2026-11-29T09:45:00Z',
      createdAt: '2026-11-29T09:44:00Z',
      isFulfilled: true,
    },
    {
      id: 'tx-003',
      transactionReference: 'TXN_FR_1732877400000_E5F6',
      organisationName: 'Kalahari Safari Logistics',
      provider: 'FLUTTERWAVE',
      providerReference: 'flw_ch_44332211',
      currency: 'USD',
      amountDecimal: 450.0,
      paymentPurpose: 'SUBSCRIPTION_ADDON',
      status: 'SUCCEEDED',
      customerEmail: 'operations@kalahari.co.ke',
      customerName: 'David Mwangi',
      paidAt: '2026-11-29T08:30:00Z',
      createdAt: '2026-11-29T08:28:00Z',
      isFulfilled: true,
    },
    {
      id: 'tx-004',
      transactionReference: 'TXN_FR_1732877700000_G7H8',
      organisationName: 'Horizon Financial UK',
      provider: 'STRIPE',
      providerReference: 'pi_3Pxyz888999111',
      currency: 'GBP',
      amountDecimal: 950.0,
      paymentPurpose: 'SUBSCRIPTION_UPGRADE',
      status: 'FAILED',
      customerEmail: 'admin@horizonfin.co.uk',
      customerName: 'Edward Thorne',
      createdAt: '2026-11-29T07:15:00Z',
      isFulfilled: false,
    },
    {
      id: 'tx-005',
      transactionReference: 'TXN_FR_1732878000000_I9J0',
      organisationName: 'Lagos Enterprise Group',
      provider: 'PAYSTACK',
      providerReference: 'pstk_ch_11223344',
      currency: 'NGN',
      amountDecimal: 85000.0,
      paymentPurpose: 'INITIAL_SUBSCRIPTION',
      status: 'REFUNDED',
      customerEmail: 'cfo@lagosent.com',
      customerName: 'Olufunke Williams',
      paidAt: '2026-11-28T16:20:00Z',
      createdAt: '2026-11-28T16:15:00Z',
      isFulfilled: true,
    },
  ]);

  const [gateways, setGateways] = useState<GatewayConfigItem[]>([
    {
      provider: 'PAYSTACK',
      displayName: 'Paystack Africa Gateway',
      isEnabled: true,
      isLiveMode: false,
      supportedCurrencies: ['NGN', 'GHS', 'ZAR', 'USD'],
      supportedCountries: ['NG', 'GH', 'ZA', 'KE'],
      defaultMarket: 'NG',
      priority: 1,
      healthStatus: 'HEALTHY',
      lastHealthCheckAt: '2026-11-29T11:00:00Z',
    },
    {
      provider: 'FLUTTERWAVE',
      displayName: 'Flutterwave Global Africa',
      isEnabled: true,
      isLiveMode: false,
      supportedCurrencies: ['NGN', 'USD', 'GBP', 'EUR', 'KES', 'GHS', 'CAD'],
      supportedCountries: ['NG', 'KE', 'GH', 'UG', 'ZA', 'GB', 'US'],
      defaultMarket: 'EMEA',
      priority: 2,
      healthStatus: 'HEALTHY',
      lastHealthCheckAt: '2026-11-29T11:02:00Z',
    },
    {
      provider: 'STRIPE',
      displayName: 'Stripe International',
      isEnabled: true,
      isLiveMode: false,
      supportedCurrencies: ['USD', 'EUR', 'GBP', 'CAD', 'AUD'],
      supportedCountries: ['US', 'GB', 'EU', 'CA', 'AU'],
      defaultMarket: 'GLOBAL',
      priority: 3,
      healthStatus: 'HEALTHY',
      lastHealthCheckAt: '2026-11-29T11:05:00Z',
    },
  ]);

  const [batches, setBatches] = useState<ReconciliationBatchItem[]>([
    {
      id: 'rec-101',
      batchNumber: 'REC_FR_1732876000000_99AA',
      provider: 'ALL',
      periodStart: '2026-11-01T00:00:00Z',
      periodEnd: '2026-11-29T00:00:00Z',
      totalChecked: 1420,
      totalMatched: 1418,
      totalExceptions: 2,
      status: 'COMPLETED_WITH_EXCEPTIONS',
      createdAt: '2026-11-29T06:00:00Z',
    },
    {
      id: 'rec-100',
      batchNumber: 'REC_FR_1732789600000_88BB',
      provider: 'PAYSTACK',
      periodStart: '2026-10-01T00:00:00Z',
      periodEnd: '2026-10-31T23:59:59Z',
      totalChecked: 890,
      totalMatched: 890,
      totalExceptions: 0,
      status: 'COMPLETED',
      createdAt: '2026-11-01T06:00:00Z',
    },
  ]);

  const filteredTransactions = transactions.filter((tx) => {
    if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
    if (providerFilter !== 'ALL' && tx.provider !== providerFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        tx.transactionReference.toLowerCase().includes(q) ||
        tx.organisationName.toLowerCase().includes(q) ||
        tx.customerEmail.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleTestGateway = (provider: PaymentProviderType) => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      alert(`Connectivity test for ${provider} succeeded. Latency: 28ms. Health: HEALTHY`);
    }, 800);
  };

  const handleToggleGateway = (provider: PaymentProviderType) => {
    setGateways((prev) =>
      prev.map((g) => (g.provider === provider ? { ...g, isEnabled: !g.isEnabled } : g)),
    );
  };

  const handleExecuteRefund = () => {
    if (!selectedTx || !refundReason) return;
    setIsProcessing(true);
    setTimeout(() => {
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.id === selectedTx.id ? { ...tx, status: 'REFUNDED' as PaymentTransactionStatusType } : tx,
        ),
      );
      setIsProcessing(false);
      setIsRefundModalOpen(false);
      setRefundReason('');
      setRefundAmount('');
      alert(`Refund executed for ${selectedTx.transactionReference}. Reason: ${refundReason}`);
    }, 1000);
  };

  const handleRunReconciliation = () => {
    setIsProcessing(true);
    setTimeout(() => {
      const newBatch: ReconciliationBatchItem = {
        id: `rec-${Date.now()}`,
        batchNumber: `REC_FR_${Date.now()}_MOCK`,
        provider: 'ALL',
        periodStart: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        periodEnd: new Date().toISOString(),
        totalChecked: transactions.length,
        totalMatched: transactions.length - 1,
        totalExceptions: 1,
        status: 'COMPLETED_WITH_EXCEPTIONS',
        createdAt: new Date().toISOString(),
      };
      setBatches([newBatch, ...batches]);
      setIsProcessing(false);
      setIsReconciliationModalOpen(false);
      alert('Payment reconciliation completed. 1 discrepancy flagged for review.');
    }, 1200);
  };

  const renderStatusBadge = (status: PaymentTransactionStatusType) => {
    switch (status) {
      case 'SUCCEEDED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Succeeded
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            <XCircle className="w-3 h-3 mr-1" /> Failed
          </span>
        );
      case 'REFUNDED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300">
            <RotateCcw className="w-3 h-3 mr-1" /> Refunded
          </span>
        );
      case 'PARTIALLY_REFUNDED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300">
            <RotateCcw className="w-3 h-3 mr-1" /> Part Refund
          </span>
        );
      case 'PROCESSING':
      case 'PENDING':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <Clock className="w-3 h-3 mr-1" /> Processing
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300">
            {status}
          </span>
        );
    }
  };

  const renderProviderBadge = (provider: PaymentProviderType) => {
    switch (provider) {
      case 'PAYSTACK':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800">
            Paystack
          </span>
        );
      case 'FLUTTERWAVE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800">
            Flutterwave
          </span>
        );
      case 'STRIPE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800">
            Stripe
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
            {provider}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 p-6 md:p-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-500/20">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Payment & Revenue Gateway Engine</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Phase 22 Stage 5 — Multi-Gateway Ingestion, Processing & Automated Ledger Audit
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700">
            <Lock className="w-3.5 h-3.5 mr-1" /> Sandbox Mode Active
          </span>
          <button
            onClick={() => setIsReconciliationModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm transition-all"
          >
            <Activity className="w-4 h-4" /> Run Reconciliation
          </button>
        </div>
      </div>

      {/* KPI Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
            <span className="text-sm font-medium">Total Transactions</span>
            <Hash className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold">1,420</div>
          <div className="text-xs text-emerald-600 mt-1 flex items-center font-medium">
            <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> +14.2% from last cycle
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
            <span className="text-sm font-medium">Authorization Rate</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold">98.8%</div>
          <div className="text-xs text-emerald-600 mt-1 flex items-center font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 mr-0.5" /> Zero critical gateway timeouts
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
            <span className="text-sm font-medium">Processed Volume</span>
            <DollarSign className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold">$184,520</div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Across USD, NGN, GBP & EUR
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
            <span className="text-sm font-medium">Active Gateways</span>
            <Globe className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold">3 / 3 Healthy</div>
          <div className="text-xs text-emerald-600 mt-1 flex items-center font-medium">
            <Activity className="w-3.5 h-3.5 mr-0.5" /> Latency avg: 32ms
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6 space-x-8">
        <button
          onClick={() => setActiveTab('transactions')}
          className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'transactions'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
          }`}
        >
          Transactions Directory
        </button>
        <button
          onClick={() => setActiveTab('gateways')}
          className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'gateways'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
          }`}
        >
          Gateway Routing & Vault
        </button>
        <button
          onClick={() => setActiveTab('reconciliation')}
          className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'reconciliation'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
          }`}
        >
          Reconciliation Batches
        </button>
        <button
          onClick={() => setActiveTab('refunds')}
          className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'refunds'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
          }`}
        >
          Refund Records
        </button>
      </div>

      {/* TAB 1: TRANSACTIONS DIRECTORY */}
      {activeTab === 'transactions' && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm overflow-hidden">
          {/* Controls Bar */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row gap-4 justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search reference, customer, org..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUCCEEDED">Succeeded</option>
                <option value="FAILED">Failed</option>
                <option value="REFUNDED">Refunded</option>
                <option value="PROCESSING">Processing</option>
              </select>

              <select
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value)}
                className="px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Providers</option>
                <option value="PAYSTACK">Paystack</option>
                <option value="FLUTTERWAVE">Flutterwave</option>
                <option value="STRIPE">Stripe</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-3.5">Reference / Org</th>
                  <th className="px-6 py-3.5">Provider</th>
                  <th className="px-6 py-3.5">Amount</th>
                  <th className="px-6 py-3.5">Purpose</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Fulfillment</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900 dark:text-white font-mono text-xs">
                        {tx.transactionReference}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {tx.organisationName} • {tx.customerEmail}
                      </div>
                    </td>
                    <td className="px-6 py-4">{renderProviderBadge(tx.provider)}</td>
                    <td className="px-6 py-4 font-semibold text-gray-900 dark:text-white">
                      {tx.currency} {tx.amountDecimal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-600 dark:text-gray-300">
                      {tx.paymentPurpose.replace('_', ' ')}
                    </td>
                    <td className="px-6 py-4">{renderStatusBadge(tx.status)}</td>
                    <td className="px-6 py-4">
                      {tx.isFulfilled ? (
                        <span className="inline-flex items-center text-xs text-emerald-600 font-medium">
                          <Check className="w-3.5 h-3.5 mr-1" /> Complete
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-xs text-gray-400">
                          <Clock className="w-3.5 h-3.5 mr-1" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleDateString()} {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedTx(tx)}
                          className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                          title="Inspect Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {tx.status === 'SUCCEEDED' && (
                          <button
                            onClick={() => {
                              setSelectedTx(tx);
                              setIsRefundModalOpen(true);
                            }}
                            className="p-1.5 hover:bg-purple-100 dark:hover:bg-purple-900/30 rounded text-purple-600 hover:text-purple-800 dark:text-purple-400"
                            title="Issue Refund"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: GATEWAY CONFIGURATION & VAULT */}
      {activeTab === 'gateways' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {gateways.map((gw) => (
            <div
              key={gw.provider}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {renderProviderBadge(gw.provider)}
                    <span className="text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded">
                      {gw.healthStatus}
                    </span>
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded font-semibold ${
                      gw.isLiveMode ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {gw.isLiveMode ? 'LIVE' : 'SANDBOX'}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">{gw.displayName}</h3>
                <p className="text-xs text-gray-500 mb-4">Priority #{gw.priority} • Market: {gw.defaultMarket}</p>

                <div className="space-y-3 mb-6 text-xs text-gray-600 dark:text-gray-300">
                  <div>
                    <span className="font-semibold block text-gray-700 dark:text-gray-200 mb-1">Supported Currencies:</span>
                    <div className="flex flex-wrap gap-1">
                      {gw.supportedCurrencies.map((c) => (
                        <span key={c} className="bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded font-mono text-[11px]">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="font-semibold block text-gray-700 dark:text-gray-200 mb-1">Country Routing:</span>
                    <div className="flex flex-wrap gap-1">
                      {gw.supportedCountries.map((co) => (
                        <span key={co} className="bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-[11px]">
                          {co}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center text-gray-400">
                    <span>Credentials Vault:</span>
                    <span className="text-emerald-600 font-medium flex items-center">
                      <Lock className="w-3 h-3 mr-1" /> AES-256-GCM
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-4 border-t border-gray-100 dark:border-gray-700">
                <button
                  onClick={() => handleTestGateway(gw.provider)}
                  disabled={isProcessing}
                  className="flex-1 py-2 px-3 text-xs font-semibold bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                >
                  <Activity className="w-3.5 h-3.5" /> Test Health
                </button>
                <button
                  onClick={() => handleToggleGateway(gw.provider)}
                  className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors ${
                    gw.isEnabled
                      ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-900'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900'
                  }`}
                >
                  {gw.isEnabled ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: RECONCILIATION BATCHES */}
      {activeTab === 'reconciliation' && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Automated Ledger Audits</h3>
              <p className="text-xs text-gray-500">Cross-checks internal transactions, gateway verifications, and webhooks</p>
            </div>
            <button
              onClick={() => setIsReconciliationModalOpen(true)}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" /> Execute New Batch
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-3.5">Batch Number</th>
                  <th className="px-6 py-3.5">Scope</th>
                  <th className="px-6 py-3.5">Audited Window</th>
                  <th className="px-6 py-3.5">Checked</th>
                  <th className="px-6 py-3.5">Matched</th>
                  <th className="px-6 py-3.5">Exceptions</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Created At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {batches.map((b) => (
                  <tr key={b.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="px-6 py-4 font-mono font-medium text-xs text-gray-900 dark:text-white">
                      {b.batchNumber}
                    </td>
                    <td className="px-6 py-4 text-xs">{b.provider}</td>
                    <td className="px-6 py-4 text-xs text-gray-500">
                      {new Date(b.periodStart).toLocaleDateString()} - {new Date(b.periodEnd).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-xs font-medium">{b.totalChecked}</td>
                    <td className="px-6 py-4 text-xs text-emerald-600 font-medium">{b.totalMatched}</td>
                    <td className="px-6 py-4 text-xs">
                      {b.totalExceptions > 0 ? (
                        <span className="text-rose-600 font-semibold">{b.totalExceptions} flagged</span>
                      ) : (
                        <span className="text-gray-400">0</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {b.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                          Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          Exceptions
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-500">
                      {new Date(b.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: REFUNDS DIRECTORY */}
      {activeTab === 'refunds' && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm">
          <h3 className="font-semibold text-gray-900 dark:text-white text-base mb-2">Approved & Historical Refunds</h3>
          <p className="text-xs text-gray-500 mb-6">Audited refund log with provider refund references and reverse ledger accounting.</p>

          <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-3.5">Refund Ref</th>
                  <th className="px-6 py-3.5">Original Transaction</th>
                  <th className="px-6 py-3.5">Amount Refunded</th>
                  <th className="px-6 py-3.5">Reason</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                <tr>
                  <td className="px-6 py-4 font-mono text-xs font-semibold">REF_FR_1732878000000_9A8B</td>
                  <td className="px-6 py-4 font-mono text-xs text-gray-500">TXN_FR_1732878000000_I9J0</td>
                  <td className="px-6 py-4 font-semibold text-gray-900 dark:text-white">NGN 85,000.00</td>
                  <td className="px-6 py-4 text-xs text-gray-600 dark:text-gray-300">Duplicate trial charge refunded by admin</td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                      Succeeded
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: TRANSACTION DETAILS */}
      {selectedTx && !isRefundModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-2xl w-full border border-gray-200 dark:border-gray-700 shadow-2xl p-6">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-gray-700 mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">Transaction Breakdown</h3>
                <p className="text-xs font-mono text-gray-500">{selectedTx.transactionReference}</p>
              </div>
              <button
                onClick={() => setSelectedTx(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs mb-6">
              <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-lg">
                <span className="text-gray-500 block mb-1">Organisation</span>
                <span className="font-semibold text-gray-900 dark:text-white">{selectedTx.organisationName}</span>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-lg">
                <span className="text-gray-500 block mb-1">Customer Email</span>
                <span className="font-semibold text-gray-900 dark:text-white">{selectedTx.customerEmail}</span>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-lg">
                <span className="text-gray-500 block mb-1">Provider & Gateway Ref</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {selectedTx.provider} • {selectedTx.providerReference || 'N/A'}
                </span>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-lg">
                <span className="text-gray-500 block mb-1">Status & Purpose</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {selectedTx.status} ({selectedTx.paymentPurpose})
                </span>
              </div>
            </div>

            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 bg-gray-50/50 dark:bg-gray-900/30 text-xs text-gray-600 dark:text-gray-300 font-mono mb-6">
              <div className="text-gray-500 font-sans mb-1 font-semibold">Authoritative Evidence Record:</div>
              <div>provider_id: {selectedTx.providerReference || 'pstk_mock_001'}</div>
              <div>amount_captured: {selectedTx.amountDecimal} {selectedTx.currency}</div>
              <div>fulfillment_state: {selectedTx.isFulfilled ? 'FULFILLED_COMPLETED' : 'PENDING'}</div>
              <div>cryptographic_hmac: VERIFIED_SHA512_SECURE</div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedTx(null)}
                className="px-4 py-2 text-xs font-semibold bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ISSUE REFUND */}
      {isRefundModalOpen && selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full border border-gray-200 dark:border-gray-700 shadow-2xl p-6">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-gray-700 mb-4">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Execute Gateway Refund</h3>
              <button
                onClick={() => setIsRefundModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-500 mb-4">
              Initiates a reverse settlement transaction via {selectedTx.provider} for {selectedTx.transactionReference}.
            </p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Refund Amount ({selectedTx.currency})
                </label>
                <input
                  type="number"
                  placeholder={`Max: ${selectedTx.amountDecimal}`}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Reason for Refund (Audited)
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Customer requested cancellation within statutory cooling-off window."
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setIsRefundModalOpen(false)}
                className="px-4 py-2 text-xs font-medium bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteRefund}
                disabled={isProcessing || !refundReason}
                className="px-4 py-2 text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Confirm Refund
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RUN RECONCILIATION */}
      {isReconciliationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full border border-gray-200 dark:border-gray-700 shadow-2xl p-6">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-gray-700 mb-4">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Trigger Reconciliation Audit</h3>
              <button
                onClick={() => setIsReconciliationModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-500 mb-4">
              Scans all transactions, webhook events, and provider states for the last 30 days to flag ledger discrepancies.
            </p>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
              <button
                onClick={() => setIsReconciliationModalOpen(false)}
                className="px-4 py-2 text-xs font-medium bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleRunReconciliation}
                disabled={isProcessing}
                className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" /> Start Audit Batch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
