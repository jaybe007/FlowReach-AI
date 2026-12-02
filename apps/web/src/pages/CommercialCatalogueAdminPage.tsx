// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL CATALOGUE ADMIN PAGE
// Owner: Cloud Current International Limited
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  Package,
  Layers,
  CreditCard,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Archive,
  RefreshCw,
  Globe,
  Award,
  History,
  ShieldAlert,
  Edit2,
  Eye,
  Check,
  X,
  FileText,
  DollarSign,
  ChevronRight,
  TrendingUp,
  Cpu,
} from 'lucide-react';
import {
  COMMERCIAL_STATUS,
  CURRENCY_METADATA,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
  ADDON_CATEGORY,
  FEATURE_CATEGORY,
  IPlanFeatureMatrix,
} from '@flowreach/shared';

export const CommercialCatalogueAdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    'products' | 'plans' | 'price_books' | 'addons' | 'features' | 'matrix' | 'versions' | 'audits'
  >('plans');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState<SupportedCurrency>('USD');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Interactive state
  const [isNewPlanModalOpen, setIsNewPlanModalOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [selectedPlanForPublish, setSelectedPlanForPublish] = useState<any>(null);
  const [publishReason, setPublishReason] = useState('');
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Mock initial reactive data for rich administration UI
  const [products] = useState([
    {
      id: 'prod-001',
      code: 'flowreach-core',
      name: 'FlowReach AI Platform',
      category: 'platform',
      status: 'ACTIVE',
      plansCount: 5,
      addonsCount: 8,
      description: 'Core lead discovery, CRM, and Phase 21 enterprise workflow automation runtime.',
    },
    {
      id: 'prod-002',
      code: 'flowreach-enterprise',
      name: 'FlowReach AI Sovereign Enterprise Edition',
      category: 'edition',
      status: 'ACTIVE',
      plansCount: 1,
      addonsCount: 4,
      description: 'Dedicated VPC / on-premises single-tenant deployment with tailored SLA.',
    },
  ]);

  const [plans, setPlans] = useState([
    {
      id: 'plan-starter',
      code: 'starter',
      name: 'Starter',
      category: 'starter',
      version: 1,
      status: 'ACTIVE',
      isPublic: true,
      monthlyPrice: 29,
      annualPrice: 290,
      seats: 3,
      monthlyExecutions: 5000,
      currency: 'USD',
    },
    {
      id: 'plan-pro',
      code: 'professional',
      name: 'Professional',
      category: 'professional',
      version: 2,
      status: 'ACTIVE',
      isPublic: true,
      monthlyPrice: 99,
      annualPrice: 990,
      seats: 10,
      monthlyExecutions: 25000,
      currency: 'USD',
    },
    {
      id: 'plan-biz',
      code: 'business',
      name: 'Business',
      category: 'business',
      version: 1,
      status: 'ACTIVE',
      isPublic: true,
      monthlyPrice: 299,
      annualPrice: 2990,
      seats: 30,
      monthlyExecutions: 100000,
      currency: 'USD',
    },
    {
      id: 'plan-ent',
      code: 'enterprise',
      name: 'Enterprise',
      category: 'enterprise',
      version: 3,
      status: 'ACTIVE',
      isPublic: true,
      monthlyPrice: 999,
      annualPrice: 9990,
      seats: 100,
      monthlyExecutions: 1000000,
      currency: 'USD',
    },
  ]);

  const [priceBookEntries] = useState([
    { id: 'pb-01', target: 'Plan: Starter', currency: 'USD', interval: 'monthly', amount: 29.0, minor: '2900', formatted: '$29.00 / month', status: 'ACTIVE', market: 'GLOBAL' },
    { id: 'pb-02', target: 'Plan: Starter', currency: 'EUR', interval: 'monthly', amount: 27.0, minor: '2700', formatted: '€27.00 / month', status: 'ACTIVE', market: 'GLOBAL' },
    { id: 'pb-03', target: 'Plan: Starter', currency: 'GBP', interval: 'monthly', amount: 23.0, minor: '2300', formatted: '£23.00 / month', status: 'ACTIVE', market: 'GLOBAL' },
    { id: 'pb-04', target: 'Plan: Starter', currency: 'NGN', interval: 'monthly', amount: 45000.0, minor: '4500000', formatted: '₦45,000 / month', status: 'ACTIVE', market: 'GLOBAL' },
    { id: 'pb-05', target: 'Plan: Professional', currency: 'USD', interval: 'monthly', amount: 99.0, minor: '9900', formatted: '$99.00 / month', status: 'ACTIVE', market: 'GLOBAL' },
    { id: 'pb-06', target: 'Plan: Professional', currency: 'NGN', interval: 'monthly', amount: 155000.0, minor: '15500000', formatted: '₦155,000 / month', status: 'ACTIVE', market: 'GLOBAL' },
    { id: 'pb-07', target: 'Plan: Business', currency: 'USD', interval: 'monthly', amount: 299.0, minor: '29900', formatted: '$299.00 / month', status: 'ACTIVE', market: 'GLOBAL' },
    { id: 'pb-08', target: 'Plan: Business', currency: 'NGN', interval: 'monthly', amount: 465000.0, minor: '46500000', formatted: '₦465,000 / month', status: 'ACTIVE', market: 'GLOBAL' },
  ]);

  const [addons] = useState([
    { id: 'add-01', code: 'addon-wf-runs-10k', name: 'Extra 10,000 Workflow Executions', category: 'execution_capacity', pricingType: 'recurring', price: '$49.00 / mo', status: 'ACTIVE' },
    { id: 'add-02', code: 'addon-wf-seat', name: 'Additional Enterprise Seat', category: 'seats', pricingType: 'recurring', price: '$15.00 / mo', status: 'ACTIVE' },
    { id: 'add-03', code: 'addon-ai-tokens-5m', name: '5,000,000 AI Tokens Pack', category: 'ai_capacity', pricingType: 'recurring', price: '$39.00 / mo', status: 'ACTIVE' },
    { id: 'add-04', code: 'addon-dedicated-runner', name: 'Dedicated Workflow Runner Node', category: 'infrastructure', pricingType: 'recurring', price: '$199.00 / mo', status: 'ACTIVE' },
    { id: 'add-05', code: 'addon-premium-support', name: '24/7 Priority SLA & Dedicated CSM', category: 'support', pricingType: 'recurring', price: '$499.00 / mo', status: 'ACTIVE' },
  ]);

  const [featureRows] = useState([
    { key: 'workflow.builder', name: 'Visual Workflow Builder', category: 'workflow', type: 'boolean', starter: true, pro: true, biz: true, ent: true },
    { key: 'workflow.execution', name: 'Distributed Workflow Engine', category: 'workflow', type: 'boolean', starter: true, pro: true, biz: true, ent: true },
    { key: 'workflow.ai_generation', name: 'AI Workflow Synthesis & Natural Lang', category: 'ai', type: 'boolean', starter: false, pro: true, biz: true, ent: true },
    { key: 'workflow.advanced_conditions', name: 'Advanced Business Rules & BRMS', category: 'workflow', type: 'boolean', starter: false, pro: true, biz: true, ent: true },
    { key: 'workflow.saga', name: 'Distributed Saga Orchestration', category: 'workflow', type: 'boolean', starter: false, pro: false, biz: true, ent: true },
    { key: 'workflow.custom_connectors', name: 'Custom Connectors & Adapters', category: 'workflow', type: 'boolean', starter: false, pro: false, biz: true, ent: true },
    { key: 'custom_branding', name: 'White-Label Branding', category: 'support', type: 'boolean', starter: false, pro: false, biz: true, ent: true },
    { key: 'sso_saml', name: 'Enterprise SSO & SAML 2.0', category: 'security', type: 'boolean', starter: false, pro: false, biz: false, ent: true },
  ]);

  const [auditLog] = useState([
    { id: 'aud-1', event: 'COMMERCIAL_PLAN_VERSION_CREATED', entity: 'Plan: professional', version: 2, actor: 'superadmin@flowreach.ai', timestamp: '2026-11-27 12:45 UTC', reason: 'Adjusted concurrent execution ceiling to 15' },
    { id: 'aud-2', event: 'COMMERCIAL_PRICE_CREATED', entity: 'Price: Starter (NGN)', version: 1, actor: 'superadmin@flowreach.ai', timestamp: '2026-11-27 11:30 UTC', reason: 'Configured local NGN pricing book' },
    { id: 'aud-3', event: 'COMMERCIAL_ADDON_CREATED', entity: 'Addon: addon-wf-runs-10k', version: 1, actor: 'superadmin@flowreach.ai', timestamp: '2026-11-27 10:15 UTC', reason: 'Introduced execution capacity add-on pack' },
  ]);

  const handlePublishPlan = () => {
    if (!selectedPlanForPublish) return;
    setPlans((prev) =>
      prev.map((p) =>
        p.id === selectedPlanForPublish.id ? { ...p, version: p.version + 1, status: 'ACTIVE' } : p,
      ),
    );
    setActionSuccessMessage(`Successfully published plan "${selectedPlanForPublish.name}" at version ${selectedPlanForPublish.version + 1}`);
    setIsPublishModalOpen(false);
    setSelectedPlanForPublish(null);
    setPublishReason('');
    setTimeout(() => setActionSuccessMessage(null), 4000);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 pb-16 font-sans">
      {/* Top Header */}
      <div className="bg-slate-950 border-b border-slate-800 px-6 py-6 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-blue-600 text-white text-[11px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                Phase 22 &bull; Stage 3
              </span>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold px-2 py-0.5 rounded">
                Authoritative Commercial Catalogue
              </span>
            </div>
            <h1 className="text-2xl font-black text-white mt-2 flex items-center gap-2">
              <Package className="w-6 h-6 text-blue-400" />
              Commercial Product &amp; Pricing Catalogue Engine
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Cloud Current International Limited &bull; Multi-Currency Price Books, Tiered Plans, Add-ons &amp; Feature Entitlements
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedCurrency}
              onChange={(e) => setSelectedCurrency(e.target.value as SupportedCurrency)}
              className="bg-slate-800 border border-slate-700 text-xs text-slate-200 px-3 py-2 rounded-lg font-bold"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c} ({CURRENCY_METADATA[c].symbol}) — {CURRENCY_METADATA[c].name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Success Notification */}
      {actionSuccessMessage && (
        <div className="max-w-7xl mx-auto px-6 mt-4">
          <div className="bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-xs px-4 py-3 rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {actionSuccessMessage}
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-6 mt-6">
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
          {[
            { id: 'plans', label: 'Pricing Plans', icon: CreditCard, count: plans.length },
            { id: 'products', label: 'Products & Editions', icon: Package, count: products.length },
            { id: 'price_books', label: 'Multi-Currency Price Books', icon: Globe, count: priceBookEntries.length },
            { id: 'addons', label: 'Commercial Add-ons', icon: Layers, count: addons.length },
            { id: 'matrix', label: 'Plan-Feature Matrix', icon: Award },
            { id: 'features', label: 'Feature Catalogue', icon: Cpu, count: featureRows.length },
            { id: 'versions', label: 'Version History', icon: History },
            { id: 'audits', label: 'Change Control Audit', icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
                {tab.count !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-blue-800 text-blue-100' : 'bg-slate-700 text-slate-300'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-6 mt-6">
        {/* TAB 1: PRICING PLANS */}
        {activeTab === 'plans' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/60 p-4 rounded-xl border border-slate-800">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search plans by code or name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-slate-900 border border-slate-700 text-xs pl-8 pr-4 py-1.5 rounded-lg text-white placeholder-slate-500 w-64 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsNewPlanModalOpen(true)}
                  className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Commercial Plan
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {plans.map((p) => (
                <div
                  key={p.code}
                  className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 flex flex-col justify-between hover:border-slate-600 transition-all shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] uppercase font-black tracking-wider text-slate-400">
                        {p.category}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded">
                          {p.status}
                        </span>
                        <span className="bg-blue-500/20 text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded">
                          v{p.version}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-white">{p.name}</h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">code: {p.code}</p>

                    <div className="mt-4 pb-4 border-b border-slate-700/60">
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-white">${p.monthlyPrice}</span>
                        <span className="text-xs text-slate-400">/mo</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Annual: ${p.annualPrice} /yr (~20% savings)
                      </p>
                    </div>

                    <div className="mt-4 space-y-2 text-xs text-slate-300">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Max Seats:</span>
                        <span className="font-bold">{p.seats} users</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Monthly Runs:</span>
                        <span className="font-bold">{p.monthlyExecutions.toLocaleString()} runs</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Public Visibility:</span>
                        <span className={p.isPublic ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                          {p.isPublic ? 'Public' : 'Private'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-700 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setSelectedPlanForPublish(p);
                        setIsPublishModalOpen(true);
                      }}
                      className="flex-1 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold py-1.5 rounded-lg flex items-center justify-center gap-1"
                    >
                      <History className="w-3 h-3 text-blue-400" />
                      Publish v{p.version + 1}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl overflow-hidden shadow-md">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 uppercase text-[10px] font-black tracking-wider border-b border-slate-700">
                  <tr>
                    <th className="p-4">Product Code &amp; Name</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Active Plans</th>
                    <th className="p-4">Eligible Addons</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {products.map((prod) => (
                    <tr key={prod.code} className="hover:bg-slate-800/40">
                      <td className="p-4">
                        <div className="font-bold text-white text-sm">{prod.name}</div>
                        <div className="text-slate-400 font-mono text-[11px]">{prod.code}</div>
                        <div className="text-slate-400 text-xs mt-1">{prod.description}</div>
                      </td>
                      <td className="p-4 font-semibold uppercase text-slate-400">{prod.category}</td>
                      <td className="p-4 font-bold text-blue-400">{prod.plansCount} plans</td>
                      <td className="p-4 font-bold text-purple-400">{prod.addonsCount} add-ons</td>
                      <td className="p-4">
                        <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded">
                          {prod.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: PRICE BOOKS */}
        {activeTab === 'price_books' && (
          <div className="space-y-4">
            <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
              <div className="text-slate-300">
                Displaying multi-currency price books for: <strong className="text-white">{selectedCurrency}</strong> (Minor Unit Multiplier: 100)
              </div>
            </div>

            <div className="bg-slate-800/80 border border-slate-700 rounded-xl overflow-hidden shadow-md">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 uppercase text-[10px] font-black tracking-wider border-b border-slate-700">
                  <tr>
                    <th className="p-4">Target Entity</th>
                    <th className="p-4">Currency</th>
                    <th className="p-4">Interval</th>
                    <th className="p-4">Amount (Decimal)</th>
                    <th className="p-4">Minor Units (Integer)</th>
                    <th className="p-4">Formatted Display</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {priceBookEntries.map((pb) => (
                    <tr key={pb.id} className="hover:bg-slate-800/40">
                      <td className="p-4 font-bold text-white">{pb.target}</td>
                      <td className="p-4 font-mono font-bold text-blue-400">{pb.currency}</td>
                      <td className="p-4 capitalize text-slate-400">{pb.interval}</td>
                      <td className="p-4 font-bold text-white">{pb.amount.toLocaleString()}</td>
                      <td className="p-4 font-mono text-slate-400">{pb.minor}</td>
                      <td className="p-4 font-bold text-emerald-400">{pb.formatted}</td>
                      <td className="p-4">
                        <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded">
                          {pb.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: ADDONS */}
        {activeTab === 'addons' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {addons.map((add) => (
                <div key={add.code} className="bg-slate-800/80 border border-slate-700 rounded-xl p-5 shadow-md">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded">
                      {add.category}
                    </span>
                    <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded">
                      {add.status}
                    </span>
                  </div>
                  <h4 className="font-bold text-white text-base mt-2">{add.name}</h4>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">{add.code}</p>

                  <div className="mt-4 pt-4 border-t border-slate-700 flex items-center justify-between">
                    <span className="text-sm font-black text-emerald-400">{add.price}</span>
                    <span className="text-[11px] text-slate-400 capitalize">{add.pricingType}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: PLAN-FEATURE MATRIX */}
        {activeTab === 'matrix' && (
          <div className="bg-slate-800/80 border border-slate-700 rounded-xl overflow-hidden shadow-md">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/80 text-slate-400 uppercase text-[10px] font-black tracking-wider border-b border-slate-700">
                <tr>
                  <th className="p-4">Feature Key &amp; Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4 text-center">Starter</th>
                  <th className="p-4 text-center">Professional</th>
                  <th className="p-4 text-center">Business</th>
                  <th className="p-4 text-center">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {featureRows.map((f) => (
                  <tr key={f.key} className="hover:bg-slate-800/40">
                    <td className="p-4">
                      <div className="font-bold text-white">{f.name}</div>
                      <div className="text-slate-400 font-mono text-[10px]">{f.key}</div>
                    </td>
                    <td className="p-4 capitalize text-slate-400">{f.category}</td>
                    <td className="p-4 text-center">
                      {f.starter ? <Check className="w-4 h-4 text-emerald-400 mx-auto" /> : <X className="w-4 h-4 text-slate-600 mx-auto" />}
                    </td>
                    <td className="p-4 text-center">
                      {f.pro ? <Check className="w-4 h-4 text-emerald-400 mx-auto" /> : <X className="w-4 h-4 text-slate-600 mx-auto" />}
                    </td>
                    <td className="p-4 text-center">
                      {f.biz ? <Check className="w-4 h-4 text-emerald-400 mx-auto" /> : <X className="w-4 h-4 text-slate-600 mx-auto" />}
                    </td>
                    <td className="p-4 text-center">
                      {f.ent ? <Check className="w-4 h-4 text-emerald-400 mx-auto" /> : <X className="w-4 h-4 text-slate-600 mx-auto" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 6: AUDIT CONTROL */}
        {activeTab === 'audits' && (
          <div className="bg-slate-800/80 border border-slate-700 rounded-xl overflow-hidden shadow-md">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/80 text-slate-400 uppercase text-[10px] font-black tracking-wider border-b border-slate-700">
                <tr>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">Domain Event</th>
                  <th className="p-4">Target Entity</th>
                  <th className="p-4">Reason / Notes</th>
                  <th className="p-4">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {auditLog.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40">
                    <td className="p-4 font-mono text-slate-400">{log.timestamp}</td>
                    <td className="p-4 font-mono font-bold text-blue-400">{log.event}</td>
                    <td className="p-4 font-bold text-white">{log.entity}</td>
                    <td className="p-4 text-slate-300">{log.reason}</td>
                    <td className="p-4 font-mono text-slate-400">{log.actor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Publish Version Modal */}
      {isPublishModalOpen && selectedPlanForPublish && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Publish Version v{selectedPlanForPublish.version + 1}</h3>
            <p className="text-xs text-slate-400 mt-1">
              Publishing generates an immutable frozen snapshot of plan "{selectedPlanForPublish.name}", its prices, and entitlement limits.
            </p>

            <div className="mt-4">
              <label className="block text-xs font-bold text-slate-300 mb-1">Commercial Change Reason</label>
              <textarea
                rows={3}
                value={publishReason}
                onChange={(e) => setPublishReason(e.target.value)}
                placeholder="e.g. Approved price book adjustment for Q1 enterprise billing"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setIsPublishModalOpen(false)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-xs font-bold rounded-lg text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={handlePublishPlan}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-xs font-bold rounded-lg text-white"
              >
                Confirm &amp; Publish Snapshot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
