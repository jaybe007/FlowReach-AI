import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Download,
  Calendar,
  Layers,
  ChevronRight,
  Shield,
  FileText,
  Clock,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { DEFAULT_SAAS_PLANS, ISaasUsageSummary } from '@flowreach/shared';

interface CustomerBillingPortalPageProps {
  onNavigate: (path: string) => void;
}

export const CustomerBillingPortalPage: React.FC<CustomerBillingPortalPageProps> = ({
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'invoices' | 'usage'>('overview');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedPlanCode, setSelectedPlanCode] = useState('PRO');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [gateway, setGateway] = useState<'stripe' | 'paystack'>('stripe');
  const [isProcessing, setIsProcessing] = useState(false);

  // Mock initial subscription state
  const currentPlan = DEFAULT_SAAS_PLANS.find((p) => p.code === 'PRO') || DEFAULT_SAAS_PLANS[2];
  const subscription = {
    planName: currentPlan.name,
    tier: currentPlan.tier,
    status: 'active',
    billingCycle: 'monthly',
    price: 149,
    currency: 'USD',
    nextRenewalDate: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000).toLocaleDateString(),
    paymentMethod: 'Mastercard ending in 4242',
    gateway: 'Stripe',
  };

  const usageMetrics: ISaasUsageSummary[] = [
    {
      metric: 'discovery_searches',
      allowedLimit: 2500,
      consumed: 1420,
      remaining: 1080,
      percentageUsed: 57,
      overageQuantity: 0,
      overageUnitCost: 0.05,
      overageTotalCost: 0,
      isExceeded: false,
    },
    {
      metric: 'leads_generated',
      allowedLimit: 1500,
      consumed: 890,
      remaining: 610,
      percentageUsed: 59,
      overageQuantity: 0,
      overageUnitCost: 0.10,
      overageTotalCost: 0,
      isExceeded: false,
    },
    {
      metric: 'ai_tokens',
      allowedLimit: 1500000,
      consumed: 1280000,
      remaining: 220000,
      percentageUsed: 85,
      overageQuantity: 0,
      overageUnitCost: 0.004,
      overageTotalCost: 0,
      isExceeded: false,
    },
    {
      metric: 'ai_agent_executions',
      allowedLimit: 500,
      consumed: 210,
      remaining: 290,
      percentageUsed: 42,
      overageQuantity: 0,
      overageUnitCost: 0.15,
      overageTotalCost: 0,
      isExceeded: false,
    },
    {
      metric: 'emails_sent',
      allowedLimit: 10000,
      consumed: 4320,
      remaining: 5680,
      percentageUsed: 43,
      overageQuantity: 0,
      overageUnitCost: 0.005,
      overageTotalCost: 0,
      isExceeded: false,
    },
    {
      metric: 'whatsapp_sent',
      allowedLimit: 2000,
      consumed: 1650,
      remaining: 350,
      percentageUsed: 82,
      overageQuantity: 0,
      overageUnitCost: 0.03,
      overageTotalCost: 0,
      isExceeded: false,
    },
  ];

  const invoices = [
    {
      id: 'inv-001',
      number: 'INV-202611-8491',
      date: '2026-11-01',
      description: 'Professional Plan (Monthly Cycle)',
      amount: '$149.00',
      status: 'paid',
    },
    {
      id: 'inv-002',
      number: 'INV-202610-3819',
      date: '2026-10-01',
      description: 'Professional Plan (Monthly Cycle) + AI Tokens Overage',
      amount: '$153.20',
      status: 'paid',
    },
    {
      id: 'inv-003',
      number: 'INV-202609-1920',
      date: '2026-09-01',
      description: 'Starter to Professional Upgrade (Prorated)',
      amount: '$94.50',
      status: 'paid',
    },
  ];

  const handleApplyCoupon = () => {
    if (couponCode.toUpperCase() === 'LAUNCH20') {
      setCouponApplied(true);
    } else {
      alert('Invalid voucher code. Try "LAUNCH20" for 20% off.');
    }
  };

  const handleCheckout = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setShowUpgradeModal(false);
      alert(`Payment session initialized successfully via ${gateway.toUpperCase()}. Subscription updated!`);
    }, 1200);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 text-slate-100">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Billing &amp; Subscription Management
            </h1>
            <span className="bg-emerald-500/10 text-emerald-400 text-xs px-2.5 py-0.5 rounded-full border border-emerald-500/20 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Active Plan
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Manage your organization's subscription tier, billing cycles, live usage consumption, and tax invoices.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('/pricing')}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-surface-900 border border-slate-700 hover:bg-surface-800 text-slate-200 transition-colors flex items-center gap-1.5"
          >
            <Layers className="w-4 h-4 text-brand-400" />
            Compare Plans
          </button>
          <button
            onClick={() => setShowUpgradeModal(true)}
            className="px-4 py-2 text-xs font-bold rounded-lg bg-brand-600 hover:bg-brand-500 text-white shadow-md shadow-brand-600/30 transition-all flex items-center gap-1.5"
          >
            <Zap className="w-4 h-4" />
            Upgrade Plan
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 space-x-6 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'overview'
              ? 'border-brand-500 text-brand-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          Subscription Overview
        </button>
        <button
          onClick={() => setActiveTab('usage')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'usage'
              ? 'border-brand-500 text-brand-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Zap className="w-4 h-4" />
          Live Metered Consumption
        </button>
        <button
          onClick={() => setActiveTab('invoices')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'invoices'
              ? 'border-brand-500 text-brand-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          Invoices &amp; Receipts
        </button>
      </div>

      {/* Tab: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Plan Card */}
          <div className="lg:col-span-2 bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs uppercase tracking-wider font-extrabold text-brand-400">
                  Current Tier
                </span>
                <h3 className="text-2xl font-black text-white mt-0.5">
                  {subscription.planName}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Full multichannel sales engagement, autonomous AI agents, and pipeline CRM.
                </p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-extrabold text-white">
                  ${subscription.price}
                </div>
                <div className="text-xs text-slate-400 font-medium">
                  billed {subscription.billingCycle}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800 text-xs">
              <div className="bg-surface-950/60 p-3 rounded-xl border border-slate-800/80">
                <div className="text-slate-500 font-medium">Status</div>
                <div className="text-emerald-400 font-bold mt-1 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active (Auto-renew)
                </div>
              </div>

              <div className="bg-surface-950/60 p-3 rounded-xl border border-slate-800/80">
                <div className="text-slate-500 font-medium">Next Renewal</div>
                <div className="text-white font-bold mt-1 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {subscription.nextRenewalDate}
                </div>
              </div>

              <div className="bg-surface-950/60 p-3 rounded-xl border border-slate-800/80">
                <div className="text-slate-500 font-medium">Payment Method</div>
                <div className="text-white font-bold mt-1 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-brand-400" />
                  {subscription.paymentMethod}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => setShowUpgradeModal(true)}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-brand-600 hover:bg-brand-500 text-white shadow-sm transition-all"
              >
                Change Subscription Plan
              </button>
              <button
                onClick={() => alert('Payment method updated successfully.')}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-surface-800 hover:bg-surface-700 text-slate-200 border border-slate-700 transition-colors"
              >
                Update Card Details
              </button>
              <button
                onClick={() => alert('Cancellation schedule logged. Subscription will remain active until end of period.')}
                className="px-4 py-2 text-xs font-semibold rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors ml-auto"
              >
                Cancel Subscription
              </button>
            </div>
          </div>

          {/* Quick Entitlement Snapshot */}
          <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-brand-400" />
              Included Entitlements
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Team Seats</span>
                <span className="font-bold text-slate-200">10 Seats</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Autonomous AI Agents</span>
                <span className="text-emerald-400 font-bold">Enabled</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Telegram Bot Integration</span>
                <span className="text-emerald-400 font-bold">Enabled</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">WhatsApp Multi-channel</span>
                <span className="text-emerald-400 font-bold">Enabled</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">REST API &amp; Webhooks</span>
                <span className="text-emerald-400 font-bold">Enabled</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Executive BI Analytics</span>
                <span className="text-amber-400 font-semibold">Business Tier</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => onNavigate('/pricing')}
                className="w-full py-2 text-xs font-semibold rounded-lg bg-surface-800 hover:bg-surface-700 text-brand-400 border border-brand-500/20 transition-all flex items-center justify-center gap-1.5"
              >
                View Complete Feature Matrix
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Usage */}
      {activeTab === 'usage' && (
        <div className="space-y-6">
          <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-bold text-base text-white">
                  Monthly Resource Consumption Ledger
                </h3>
                <p className="text-xs text-slate-400">
                  Real-time metered usage for current billing cycle (November 2026). Overages are billed at transparent unit rates.
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400 font-medium">Cycle Closes:</span>
                <div className="text-xs font-bold text-white">Nov 30, 2026 (12 Days)</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {usageMetrics.map((item) => {
                const isHigh = item.percentageUsed >= 80;
                return (
                  <div
                    key={item.metric}
                    className="bg-surface-950 p-4 rounded-xl border border-slate-800/90 space-y-3"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-semibold text-xs text-slate-200 capitalize">
                          {item.metric.replace(/_/g, ' ')}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Limit: {item.allowedLimit.toLocaleString()}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                          isHigh
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-emerald-500/10 text-emerald-400'
                        }`}
                      >
                        {item.percentageUsed}%
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isHigh ? 'bg-amber-500' : 'bg-brand-500'
                        }`}
                        style={{ width: `${item.percentageUsed}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center text-[11px] text-slate-400">
                      <span>Consumed: {item.consumed.toLocaleString()}</span>
                      <span>Remaining: {item.remaining.toLocaleString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Invoices */}
      {activeTab === 'invoices' && (
        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-bold text-base text-white">Invoices &amp; Payment Receipts</h3>
              <p className="text-xs text-slate-400">
                Official tax invoices and VAT receipts issued by Cloud Current International Limited.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-3 px-4 font-bold">Invoice Number</th>
                  <th className="py-3 px-4 font-bold">Date Issued</th>
                  <th className="py-3 px-4 font-bold">Description</th>
                  <th className="py-3 px-4 font-bold text-right">Amount</th>
                  <th className="py-3 px-4 font-bold text-center">Status</th>
                  <th className="py-3 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-surface-800/40">
                    <td className="py-3 px-4 font-bold text-brand-400 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      {inv.number}
                    </td>
                    <td className="py-3 px-4 text-slate-400">{inv.date}</td>
                    <td className="py-3 px-4 text-slate-200">{inv.description}</td>
                    <td className="py-3 px-4 text-right font-bold text-white">{inv.amount}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/20 uppercase">
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => alert(`Rendering printable HTML tax invoice for ${inv.number}`)}
                        className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-surface-700 transition-colors"
                        title="Download Invoice"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upgrade / Change Plan Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-surface-900 border border-slate-700 rounded-2xl w-full max-w-2xl p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-bold text-white">Upgrade or Change Subscription Plan</h3>
                <p className="text-xs text-slate-400">
                  Instant activation with automated unused credit proration.
                </p>
              </div>
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                &times;
              </button>
            </div>

            {/* Plan Selector */}
            <div className="grid grid-cols-3 gap-3">
              {DEFAULT_SAAS_PLANS.filter((p) => p.code !== 'FREE').map((p) => (
                <div
                  key={p.code}
                  onClick={() => setSelectedPlanCode(p.code!)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedPlanCode === p.code
                      ? 'bg-brand-950/40 border-brand-500 ring-1 ring-brand-500'
                      : 'bg-surface-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="font-bold text-xs text-white">{p.name}</div>
                  <div className="text-lg font-black text-white mt-1">
                    ${billingCycle === 'annual' ? Math.round(p.annualPrice! / 12) : p.monthlyPrice}
                    <span className="text-[10px] text-slate-400 font-normal">/mo</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon Code Input */}
            <div className="p-4 bg-surface-950 rounded-xl border border-slate-800 space-y-3">
              <label className="text-xs font-semibold text-slate-300">
                Promotional Coupon Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. LAUNCH20"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="bg-surface-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-500 flex-1 uppercase"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-surface-800 hover:bg-surface-700 text-slate-200 border border-slate-700 transition-colors"
                >
                  Apply
                </button>
              </div>
              {couponApplied && (
                <p className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Coupon applied! 20% discount reflected below.
                </p>
              )}
            </div>

            {/* Gateway Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">
                Payment Provider
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div
                  onClick={() => setGateway('stripe')}
                  className={`p-3 rounded-xl border cursor-pointer flex items-center gap-2.5 transition-all ${
                    gateway === 'stripe'
                      ? 'bg-brand-950/40 border-brand-500 ring-1 ring-brand-500 text-white'
                      : 'bg-surface-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-indigo-400" />
                  <div>
                    <div className="text-xs font-bold">Stripe International</div>
                    <div className="text-[10px] text-slate-500">Cards (USD, EUR, GBP)</div>
                  </div>
                </div>

                <div
                  onClick={() => setGateway('paystack')}
                  className={`p-3 rounded-xl border cursor-pointer flex items-center gap-2.5 transition-all ${
                    gateway === 'paystack'
                      ? 'bg-brand-950/40 border-brand-500 ring-1 ring-brand-500 text-white'
                      : 'bg-surface-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Zap className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="text-xs font-bold">Paystack Africa</div>
                    <div className="text-[10px] text-slate-500">NGN, Transfer, USSD</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Price Summary Breakdown */}
            <div className="border-t border-slate-800 pt-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>New Plan Base Fee</span>
                <span>$399.00</span>
              </div>
              <div className="flex justify-between text-emerald-400">
                <span>Unused Cycle Proration Credit</span>
                <span>-$84.50</span>
              </div>
              {couponApplied && (
                <div className="flex justify-between text-emerald-400">
                  <span>Coupon Discount (20%)</span>
                  <span>-$62.90</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>Estimated Tax (7.5%)</span>
                <span>+$18.87</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-white pt-2 border-t border-slate-800">
                <span>Total Due Today:</span>
                <span>${couponApplied ? '270.47' : '333.37'}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-surface-800 hover:bg-surface-700 text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCheckout}
                disabled={isProcessing}
                className="px-6 py-2.5 text-xs font-bold rounded-xl bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-600/30 transition-all flex items-center gap-2"
              >
                {isProcessing ? 'Redirecting to Gateway...' : 'Proceed to Checkout'}
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
