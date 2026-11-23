import React, { useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  Users,
  ShieldAlert,
  Percent,
  Layers,
  Tag,
  CreditCard,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Building,
  Server,
  FileText,
  Sliders,
} from 'lucide-react';
import { DEFAULT_SAAS_PLANS, ISaasRevenueMetrics } from '@flowreach/shared';

interface PlatformAdminDashboardPageProps {
  onNavigate: (path: string) => void;
}

export const PlatformAdminDashboardPage: React.FC<PlatformAdminDashboardPageProps> = ({
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'plans' | 'entitlements' | 'coupons' | 'costs' | 'transactions'
  >('overview');

  // SaaS KPIs state
  const metrics: ISaasRevenueMetrics = {
    mrr: 28450.0,
    arr: 341400.0,
    arpu: 215.53,
    activeSubscriptionsCount: 132,
    trialingSubscriptionsCount: 48,
    churnRatePercentage: 1.8,
    grossRevenueCurrentMonth: 31200.0,
    netRevenueCurrentMonth: 25584.0,
    totalOperatingCostsUsd: 5616.0,
    grossMarginPercentage: 82.0,
    planDistribution: [
      { planName: 'Free Starter', count: 320, revenue: 0 },
      { planName: 'Starter Pro', count: 54, revenue: 2646 },
      { planName: 'Professional', count: 58, revenue: 8642 },
      { planName: 'Business Scale', count: 18, revenue: 7182 },
      { planName: 'Enterprise Sovereign', count: 2, revenue: 9980 },
    ],
    gatewayDistribution: [
      { gateway: 'stripe', transactionCount: 94, volume: 21800.0 },
      { gateway: 'paystack', transactionCount: 38, volume: 9400.0 },
    ],
    recentTransactions: [],
  };

  const [plans, setPlans] = useState(DEFAULT_SAAS_PLANS);
  const [overrideOrgId, setOverrideOrgId] = useState('');
  const [overrideFeature, setOverrideFeature] = useState('executive_bi');
  const [overrideSuccess, setOverrideSuccess] = useState(false);

  // New coupon form state
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponDiscount, setNewCouponDiscount] = useState(20);
  const [coupons, setCoupons] = useState([
    { code: 'LAUNCH20', name: 'Launch Promotion', type: 'percentage', value: 20, redemptions: 42, active: true },
    { code: 'ENTERPRISE50', name: 'Annual Enterprise Deal', type: 'percentage', value: 50, redemptions: 4, active: true },
  ]);

  // Operating costs state
  const [costs, setCosts] = useState([
    { category: 'ai_tokens', provider: 'OpenAI GPT-4o', amount: 2840.5, period: '2026-11' },
    { category: 'infrastructure_aws', provider: 'AWS Cloud Hosting', amount: 1650.0, period: '2026-11' },
    { category: 'communication_meta', provider: 'WhatsApp Cloud API', amount: 725.5, period: '2026-11' },
    { category: 'email_provider', provider: 'Resend / SES', amount: 400.0, period: '2026-11' },
  ]);

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode) return;
    setCoupons([
      ...coupons,
      {
        code: newCouponCode.toUpperCase(),
        name: `${newCouponCode.toUpperCase()} Voucher`,
        type: 'percentage',
        value: newCouponDiscount,
        redemptions: 0,
        active: true,
      },
    ]);
    setNewCouponCode('');
  };

  const handleApplyOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideOrgId) return;
    setOverrideSuccess(true);
    setTimeout(() => setOverrideSuccess(false), 3000);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 text-slate-100">
      {/* Platform Owner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Platform Administration &amp; Monetisation
            </h1>
            <span className="bg-brand-500/10 text-brand-400 text-xs px-2.5 py-0.5 rounded-full border border-brand-500/20 font-bold uppercase tracking-wider">
              Cloud Current Master Console
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            SaaS subscription lifecycle control, dynamic pricing plans, entitlement overrides, revenue metrics and operating unit economics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => alert('Platform SaaS plans verified and synced with database.')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-surface-900 border border-slate-700 hover:bg-surface-800 text-slate-200 transition-colors flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Plans
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="bg-surface-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
            MRR
            <DollarSign className="w-3.5 h-3.5 text-brand-400" />
          </div>
          <div className="text-2xl font-black text-white">
            ${metrics.mrr.toLocaleString()}
          </div>
          <div className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> +14.2% vs last month
          </div>
        </div>

        <div className="bg-surface-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
            ARR
            <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-2xl font-black text-white">
            ${metrics.arr.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 font-medium">Annualized Run-Rate</div>
        </div>

        <div className="bg-surface-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
            ARPU
            <Percent className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white">
            ${metrics.arpu}
          </div>
          <div className="text-[10px] text-slate-400 font-medium">Per Active Tenant</div>
        </div>

        <div className="bg-surface-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
            Paying Orgs
            <Users className="w-3.5 h-3.5 text-brand-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {metrics.activeSubscriptionsCount}
          </div>
          <div className="text-[10px] text-brand-400 font-semibold">
            +{metrics.trialingSubscriptionsCount} in active trial
          </div>
        </div>

        <div className="bg-surface-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
            Gross Margin
            <Percent className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400">
            {metrics.grossMarginPercentage}%
          </div>
          <div className="text-[10px] text-slate-400 font-medium">Net of AI/Cloud costs</div>
        </div>

        <div className="bg-surface-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
            Monthly Churn
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-400">
            {metrics.churnRatePercentage}%
          </div>
          <div className="text-[10px] text-emerald-400 font-semibold">&lt; 2.5% Target SLA</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 space-x-6 text-xs font-semibold overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'overview'
              ? 'border-brand-500 text-brand-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Revenue Distribution
        </button>
        <button
          onClick={() => setActiveTab('plans')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'plans'
              ? 'border-brand-500 text-brand-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          Subscription Plans Manager
        </button>
        <button
          onClick={() => setActiveTab('entitlements')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'entitlements'
              ? 'border-brand-500 text-brand-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sliders className="w-4 h-4" />
          Entitlement Overrides
        </button>
        <button
          onClick={() => setActiveTab('coupons')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'coupons'
              ? 'border-brand-500 text-brand-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Tag className="w-4 h-4" />
          Promotions &amp; Coupons
        </button>
        <button
          onClick={() => setActiveTab('costs')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'costs'
              ? 'border-brand-500 text-brand-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Server className="w-4 h-4" />
          AI &amp; Cloud Operating Costs
        </button>
      </div>

      {/* Tab: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Plan Breakdown */}
          <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-white flex items-center justify-between">
              <span>Subscription Distribution &amp; MRR Contribution</span>
              <Layers className="w-4 h-4 text-brand-400" />
            </h3>

            <div className="space-y-3">
              {metrics.planDistribution.map((item) => (
                <div key={item.planName} className="p-3 bg-surface-950 rounded-xl border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-white">{item.planName}</span>
                    <span className="font-extrabold text-brand-400">${item.revenue.toLocaleString()} MRR</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>{item.count} subscriptions</span>
                    <span>{metrics.activeSubscriptionsCount > 0 ? Math.round((item.count / metrics.activeSubscriptionsCount) * 100) : 0}% share</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Gateway Distribution */}
          <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-white flex items-center justify-between">
              <span>Payment Gateway Settlement Volumes</span>
              <CreditCard className="w-4 h-4 text-emerald-400" />
            </h3>

            <div className="space-y-4">
              <div className="p-4 bg-surface-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-white">Stripe International (USD/EUR/GBP)</span>
                  <span className="font-black text-indigo-400 text-sm">$21,800.00</span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-indigo-500 h-full rounded-full" style={{ width: '70%' }} />
                </div>
                <div className="text-[11px] text-slate-400">94 transactions (70% total volume)</div>
              </div>

              <div className="p-4 bg-surface-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-white">Paystack Africa (NGN / Direct Bank Transfers)</span>
                  <span className="font-black text-emerald-400 text-sm">$9,400.00</span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full" style={{ width: '30%' }} />
                </div>
                <div className="text-[11px] text-slate-400">38 transactions (30% total volume)</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Plans Manager */}
      {activeTab === 'plans' && (
        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-bold text-base text-white">SaaS Plans Catalog</h3>
              <p className="text-xs text-slate-400">
                Configure commercial tier pricing, quotas, trials, and public visibility without code redeployments.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans.map((p) => (
              <div key={p.code} className="bg-surface-950 p-5 rounded-xl border border-slate-800 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-400">
                      Tier: {p.tier}
                    </span>
                    <h4 className="font-black text-white text-base mt-0.5">{p.name}</h4>
                  </div>
                  <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/20">
                    Active
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-surface-900 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-slate-500 text-[10px]">Monthly</div>
                    <div className="font-extrabold text-white mt-0.5">${p.monthlyPrice}</div>
                  </div>
                  <div className="bg-surface-900 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-slate-500 text-[10px]">Annual</div>
                    <div className="font-extrabold text-white mt-0.5">${p.annualPrice}</div>
                  </div>
                </div>

                <div className="border-t border-slate-800/80 pt-3 space-y-1.5 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Trial Period</span>
                    <span>{p.trialDays} Days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Searches / mo</span>
                    <span>{p.limits?.maxDiscoverySearchesMonth?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Leads / mo</span>
                    <span>{p.limits?.maxLeadsMonth?.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  onClick={() => alert(`Plan configuration edit modal opened for ${p.name}`)}
                  className="w-full py-2 text-xs font-semibold rounded-lg bg-surface-900 hover:bg-surface-800 text-slate-200 border border-slate-700 transition-colors"
                >
                  Edit Pricing &amp; Limits
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Entitlements */}
      {activeTab === 'entitlements' && (
        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div>
            <h3 className="font-bold text-base text-white">Administrative Entitlement Overrides</h3>
            <p className="text-xs text-slate-400">
              Grant custom feature access or higher resource limits to specific VIP customer organizations.
            </p>
          </div>

          <form onSubmit={handleApplyOverride} className="max-w-xl space-y-4 bg-surface-950 p-5 rounded-xl border border-slate-800">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Organization ID
              </label>
              <input
                type="text"
                required
                placeholder="UUID of customer organisation"
                value={overrideOrgId}
                onChange={(e) => setOverrideOrgId(e.target.value)}
                className="w-full bg-surface-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Feature Key to Override
              </label>
              <select
                value={overrideFeature}
                onChange={(e) => setOverrideFeature(e.target.value)}
                className="w-full bg-surface-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-500"
              >
                <option value="executive_bi">Executive BI &amp; Analytics</option>
                <option value="autonomous_agents">Autonomous AI Agents</option>
                <option value="multichannel_whatsapp">WhatsApp Outreach</option>
                <option value="api_access">REST API &amp; Webhooks</option>
                <option value="sso_saml">Enterprise SSO &amp; SAML</option>
              </select>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold rounded-lg bg-brand-600 hover:bg-brand-500 text-white shadow-md shadow-brand-600/30 transition-all"
            >
              Apply Super-Admin Override
            </button>

            {overrideSuccess && (
              <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5 mt-2">
                <CheckCircle2 className="w-4 h-4" />
                Administrative override successfully applied and activated!
              </p>
            )}
          </form>
        </div>
      )}

      {/* Tab: Coupons */}
      {activeTab === 'coupons' && (
        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-bold text-base text-white">Promotional Coupon Vouchers</h3>
              <p className="text-xs text-slate-400">
                Create and manage discount codes for marketing campaigns and enterprise deals.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateCoupon} className="flex flex-wrap gap-3 bg-surface-950 p-4 rounded-xl border border-slate-800 items-end">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">Coupon Code</label>
              <input
                type="text"
                required
                placeholder="e.g. SUMMER25"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value)}
                className="bg-surface-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white uppercase focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">Discount %</label>
              <input
                type="number"
                min="1"
                max="100"
                value={newCouponDiscount}
                onChange={(e) => setNewCouponDiscount(Number(e.target.value))}
                className="bg-surface-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-500 w-24"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold rounded-lg bg-brand-600 hover:bg-brand-500 text-white transition-all flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Coupon
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-3 px-4 font-bold">Code</th>
                  <th className="py-3 px-4 font-bold">Name</th>
                  <th className="py-3 px-4 font-bold">Discount</th>
                  <th className="py-3 px-4 font-bold text-center">Redemptions</th>
                  <th className="py-3 px-4 font-bold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {coupons.map((c) => (
                  <tr key={c.code} className="hover:bg-surface-800/40">
                    <td className="py-3 px-4 font-bold text-brand-400">{c.code}</td>
                    <td className="py-3 px-4 text-slate-200">{c.name}</td>
                    <td className="py-3 px-4 font-semibold text-emerald-400">{c.value}% Off</td>
                    <td className="py-3 px-4 text-center text-slate-300">{c.redemptions}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/20">
                        Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Costs */}
      {activeTab === 'costs' && (
        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div>
            <h3 className="font-bold text-base text-white">Platform Operating Costs Ledger</h3>
            <p className="text-xs text-slate-400">
              Direct infrastructure and AI vendor expenditures used to compute gross margins and tenant profitability.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-3 px-4 font-bold">Cost Category</th>
                  <th className="py-3 px-4 font-bold">Vendor / Provider</th>
                  <th className="py-3 px-4 font-bold">Billing Period</th>
                  <th className="py-3 px-4 font-bold text-right">Measured Cost (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {costs.map((c, i) => (
                  <tr key={i} className="hover:bg-surface-800/40">
                    <td className="py-3 px-4 font-bold text-white capitalize">{c.category.replace(/_/g, ' ')}</td>
                    <td className="py-3 px-4 text-slate-300">{c.provider}</td>
                    <td className="py-3 px-4 text-slate-400">{c.period}</td>
                    <td className="py-3 px-4 text-right font-black text-rose-400">${c.amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
