// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 9: UNIFIED CUSTOMER SELF-SERVICE COMMERCIAL PORTAL
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import React, { useEffect, useState } from 'react';
import {
  LayoutGrid,
  Sparkles,
  Activity,
  ShoppingBag,
  CreditCard,
  LifeBuoy,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  KeyRound,
  FileText,
  Star,
  Trash2,
  Plus,
  Clock,
} from 'lucide-react';
import {
  COMMERCIAL_TICKET_CATEGORIES,
  COMMERCIAL_TICKET_PRIORITIES,
  CommercialTicketCategory,
  CommercialTicketPriority,
  CustomerPortalOverviewResponse,
  PAYMENT_METHOD_PROVIDERS,
  PAYMENT_METHOD_TYPES,
  PaymentMethodProvider,
  PaymentMethodType,
  TenantSlaPolicy,
  UsageQuotaBarItem,
} from '@flowreach/shared';
import { customerPortalApi } from '../api/customer-portal.api';

interface CustomerCommercialPortalPageProps {
  onNavigate: (path: string) => void;
}

type PortalTab =
  | 'overview'
  | 'plans'
  | 'usage'
  | 'addons'
  | 'payment_methods'
  | 'support';

function formatMinor(minorStr: string, currency: string): string {
  const num = Number(minorStr || '0') / 100;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(num);
  } catch {
    return `${currency} ${num.toFixed(2)}`;
  }
}

export const CustomerCommercialPortalPage: React.FC<CustomerCommercialPortalPageProps> = ({
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [overview, setOverview] = useState<CustomerPortalOverviewResponse | null>(null);
  const [usageBars, setUsageBars] = useState<UsageQuotaBarItem[]>([]);
  const [planCatalog, setPlanCatalog] = useState<{ currentPlanId: string | null; plans: any[] }>({
    currentPlanId: null,
    plans: [],
  });
  const [addons, setAddons] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [slaPolicy, setSlaPolicy] = useState<TenantSlaPolicy | null>(null);
  const [tickets, setTickets] = useState<any[]>([]);

  // Payment method form
  const [pmProvider, setPmProvider] = useState<PaymentMethodProvider>('STRIPE');
  const [pmMethodType, setPmMethodType] = useState<PaymentMethodType>('CARD');
  const [pmToken, setPmToken] = useState('');
  const [pmLabel, setPmLabel] = useState('');
  const [pmBrand, setPmBrand] = useState('Visa');
  const [pmLast4, setPmLast4] = useState('');
  const [pmDefault, setPmDefault] = useState(true);

  // Ticket form
  const [ticketCategory, setTicketCategory] =
    useState<CommercialTicketCategory>('BILLING_ENQUIRY');
  const [ticketPriority, setTicketPriority] = useState<CommercialTicketPriority>('MEDIUM');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ov, usage, plans, addonList, pms, support] = await Promise.all([
        customerPortalApi.getOverview(),
        customerPortalApi.getUsageQuotas(),
        customerPortalApi.getPlanCatalog(),
        customerPortalApi.getAddonMarketplace(),
        customerPortalApi.listPaymentMethods(),
        customerPortalApi.getSupportAndSla(),
      ]);
      setOverview(ov);
      setUsageBars(usage || []);
      setPlanCatalog(plans || { currentPlanId: null, plans: [] });
      setAddons(addonList || []);
      setPaymentMethods(pms || []);
      setSlaPolicy(support?.policy || null);
      setTickets(support?.tickets || []);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Unable to load portal data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handlePlanTransition = async (planId: string, type: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      if (type === 'UPGRADE' || type === 'AVAILABLE') {
        await customerPortalApi.upgradePlan(planId);
        setStatusMsg('Subscription plan upgrade applied cleanly.');
      } else if (type === 'DOWNGRADE') {
        await customerPortalApi.downgradePlan(planId);
        setStatusMsg('Subscription plan downgrade scheduled.');
      }
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Plan update failed.');
    }
  };

  const handleAddonAction = async (addon: any) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      if (addon.activeAssignment) {
        await customerPortalApi.cancelAddon(addon.activeAssignment.id);
        setStatusMsg(`Cancelled add-on '${addon.name}'.`);
      } else {
        await customerPortalApi.purchaseAddon(addon.id, 1);
        setStatusMsg(`Activated add-on '${addon.name}'.`);
      }
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Add-on update failed.');
    }
  };

  const handleAddPaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await customerPortalApi.addPaymentMethod({
        provider: pmProvider,
        methodType: pmMethodType,
        providerMethodToken: pmToken.trim(),
        label: pmLabel.trim() || undefined,
        brand: pmBrand.trim() || undefined,
        last4: pmLast4.trim() || undefined,
        isDefault: pmDefault,
      });
      setPmToken('');
      setPmLabel('');
      setPmLast4('');
      setStatusMsg('Tokenized payment method registered cleanly.');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to add payment method.');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const created = await customerPortalApi.createTicket({
        category: ticketCategory,
        priority: ticketPriority,
        subject: ticketSubject.trim(),
        description: ticketDescription.trim(),
      });
      setTicketSubject('');
      setTicketDescription('');
      setStatusMsg(`Submitted support ticket ${created.ticketNumber} (${created.slaTier} SLA).`);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to submit ticket.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <LayoutGrid className="w-5 h-5 text-brand-400" />
            Customer Self-Service Commercial Portal
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage subscriptions, plan upgrades, real-time quotas, add-ons, tokenized payment methods, licensing &amp; SLA support.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('/billing')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-200 hover:border-brand-500"
          >
            <FileText className="w-3.5 h-3.5" />
            Invoices &amp; Tax Profile
            <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => onNavigate('/licensing')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-200 hover:border-brand-500"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Enterprise Licences
            <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={loadAll}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-medium text-white"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'overview', label: 'Overview', icon: LayoutGrid },
            { id: 'plans', label: `Plans & Upgrades (${planCatalog.plans.length})`, icon: Sparkles },
            { id: 'usage', label: `Usage & Quotas (${usageBars.length})`, icon: Activity },
            { id: 'addons', label: `Add-on Marketplace (${addons.length})`, icon: ShoppingBag },
            { id: 'payment_methods', label: `Payment Methods (${paymentMethods.length})`, icon: CreditCard },
            { id: 'support', label: `Support & SLA (${tickets.length})`, icon: LifeBuoy },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                active
                  ? 'bg-brand-600/20 text-brand-300 border-brand-500/40'
                  : 'bg-surface-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && overview && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400">Active Subscription</div>
            <div className="text-lg font-bold text-white">
              {overview.subscription?.plan?.name || 'Free / Trial Tier'}
            </div>
            <div className="text-[11px] text-slate-400">
              Status: {overview.subscription?.status || 'NONE'} &middot;{' '}
              {overview.subscription?.activeAddonsCount ?? 0} active add-ons
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400">Enterprise Licence</div>
            <div className="text-lg font-bold text-brand-300 font-mono truncate">
              {overview.enterpriseLicence?.licenceKey || 'Standard SaaS'}
            </div>
            <div className="text-[11px] text-slate-400">
              {overview.enterpriseLicence
                ? `${overview.enterpriseLicence.activeDeploymentsCount}/${overview.enterpriseLicence.maxDeployments} nodes bound`
                : 'Upgrade to Enterprise for private nodes'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400">Open Balance &amp; Billing</div>
            <div className="text-lg font-bold text-emerald-400">
              {formatMinor(
                overview.billingSummary.openBalanceMinorUnits,
                overview.billingSummary.currency,
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              {overview.billingSummary.openInvoicesCount} open &middot;{' '}
              {overview.paymentMethodSummary.activeCount} saved methods
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400">Support &amp; SLA Tier</div>
            <div className="text-lg font-bold text-sky-400">
              {overview.supportSlaSummary.policy.tier}
            </div>
            <div className="text-[11px] text-slate-400">
              {overview.supportSlaSummary.policy.firstResponseHours}h first response &middot;{' '}
              {overview.supportSlaSummary.openTicketsCount} open tickets
            </div>
          </div>
        </div>
      )}

      {activeTab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {planCatalog.plans.map((p) => (
            <div key={p.id} className="p-4 rounded-xl bg-surface-900 border border-slate-800 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">{p.name}</h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-300">
                    {p.transitionType}
                  </span>
                </div>
                <div className="text-2xl font-black text-brand-300 mt-2">
                  {p.currency} {Number(p.monthlyPrice).toLocaleString()}
                  <span className="text-xs font-normal text-slate-400"> / mo</span>
                </div>
                <p className="text-xs text-slate-400 mt-2">{p.description || 'Enterprise workflow tier'}</p>
              </div>
              {p.transitionType !== 'CURRENT' && (
                <button
                  onClick={() => handlePlanTransition(p.id, p.transitionType)}
                  className="w-full py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
                >
                  {p.transitionType === 'DOWNGRADE' ? 'Schedule Downgrade' : 'Upgrade to Plan'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'usage' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {usageBars.map((bar) => (
            <div key={bar.metric} className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">{bar.label}</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {bar.status} &middot; {bar.source}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-surface-950 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    bar.status === 'CRITICAL'
                      ? 'bg-rose-500'
                      : bar.status === 'WARNING'
                        ? 'bg-amber-500'
                        : 'bg-brand-500'
                  }`}
                  style={{ width: `${Math.min(100, bar.percentage)}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>
                  {bar.used.toLocaleString()} {bar.unit} used
                </span>
                <span>
                  {bar.limit < 0 ? 'Unlimited' : `${bar.limit.toLocaleString()} ${bar.unit} limit`}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'addons' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {addons.map((addon) => (
            <div key={addon.id} className="p-4 rounded-xl bg-surface-900 border border-slate-800 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">{addon.name}</h3>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {addon.category}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{addon.description || addon.unitName}</p>
              </div>
              <button
                onClick={() => handleAddonAction(addon)}
                className={`py-2 rounded-lg text-xs font-semibold ${
                  addon.activeAssignment
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    : 'bg-brand-600 text-white hover:bg-brand-500'
                }`}
              >
                {addon.activeAssignment ? 'Cancel Add-on' : 'Attach Add-on'}
              </button>
            </div>
          ))}
          {addons.length === 0 && (
            <div className="p-6 rounded-xl bg-surface-900 border border-slate-800 text-xs text-slate-400 col-span-full">
              No public add-ons configured in the commercial catalogue yet.
            </div>
          )}
        </div>
      )}

      {activeTab === 'payment_methods' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddPaymentMethod}
            className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-3"
          >
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-brand-400" />
              Register Tokenized Payment Method (PCI-Safe)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select
                value={pmProvider}
                onChange={(e) => setPmProvider(e.target.value as PaymentMethodProvider)}
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              >
                {PAYMENT_METHOD_PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                value={pmMethodType}
                onChange={(e) => setPmMethodType(e.target.value as PaymentMethodType)}
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              >
                {PAYMENT_METHOD_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={pmToken}
                onChange={(e) => setPmToken(e.target.value)}
                placeholder="Gateway Token (e.g. pm_1N..., AUTH_...)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                value={pmLabel}
                onChange={(e) => setPmLabel(e.target.value)}
                placeholder="Label (e.g. Corporate Treasury)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                value={pmBrand}
                onChange={(e) => setPmBrand(e.target.value)}
                placeholder="Brand (Visa, Mastercard, Verve)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                maxLength={4}
                value={pmLast4}
                onChange={(e) => setPmLast4(e.target.value)}
                placeholder="Last 4 digits (e.g. 4242)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={pmDefault}
                  onChange={(e) => setPmDefault(e.target.checked)}
                />
                Set as default payment method
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
              >
                Save Tokenized Method
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {paymentMethods.map((pm) => (
              <div key={pm.id} className="p-4 rounded-xl bg-surface-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white flex items-center gap-2">
                    {pm.label || `${pm.brand || pm.provider} ${pm.methodType}`}
                    {pm.isDefault && (
                      <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                        DEFAULT
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {pm.provider} &middot; {pm.last4 ? `•••• ${pm.last4}` : pm.providerMethodToken.slice(0, 14)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {!pm.isDefault && (
                    <button
                      onClick={() => customerPortalApi.setDefaultPaymentMethod(pm.id).then(loadAll)}
                      title="Make Default"
                      className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300"
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => customerPortalApi.removePaymentMethod(pm.id).then(loadAll)}
                    title="Remove"
                    className="p-1.5 rounded bg-slate-800 hover:bg-rose-900/40 text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'support' && (
        <div className="space-y-4">
          {slaPolicy && (
            <div className="p-4 rounded-xl bg-surface-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-brand-300">{slaPolicy.label}</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Channels: {slaPolicy.channels.join(', ')} &middot; Dedicated Account Manager:{' '}
                  {slaPolicy.dedicatedAccountManager ? 'Yes' : 'Standard Pool'}
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-white">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-sky-400" />
                  First Response: {slaPolicy.firstResponseHours}h
                </span>
                <span>Resolution Target: {slaPolicy.resolutionTargetHours}h</span>
              </div>
            </div>
          )}

          <form
            onSubmit={handleCreateTicket}
            className="p-4 rounded-xl bg-surface-900 border border-slate-800 space-y-3"
          >
            <h2 className="text-sm font-semibold text-white">Submit Commercial / SLA Ticket</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value as CommercialTicketCategory)}
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              >
                {COMMERCIAL_TICKET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={ticketPriority}
                onChange={(e) => setTicketPriority(e.target.value as CommercialTicketPriority)}
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              >
                {COMMERCIAL_TICKET_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              minLength={4}
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder="Ticket Subject"
              className="w-full px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
            <textarea
              required
              minLength={10}
              rows={3}
              value={ticketDescription}
              onChange={(e) => setTicketDescription(e.target.value)}
              placeholder="Describe your billing, subscription, quota, tax, or enterprise licensing request..."
              className="w-full px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
            >
              Submit Support Ticket
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Ticket #</th>
                  <th className="p-3">Subject</th>
                  <th className="p-3">Category / Priority</th>
                  <th className="p-3">SLA Target</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td className="p-3 font-mono text-brand-300">{t.ticketNumber}</td>
                    <td className="p-3 text-white">{t.subject}</td>
                    <td className="p-3 text-slate-300">
                      {t.category} &middot; {t.priority}
                    </td>
                    <td className="p-3 text-slate-400">{t.slaTier} ({t.slaResponseHours}h)</td>
                    <td className="p-3 text-slate-200">{t.status}</td>
                    <td className="p-3">
                      {t.status !== 'CLOSED' && (
                        <button
                          onClick={() => customerPortalApi.closeTicket(t.id).then(loadAll)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200"
                        >
                          Close
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {tickets.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-500">
                      No commercial support tickets submitted yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
