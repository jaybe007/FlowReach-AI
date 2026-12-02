// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: ADMIN TAX MANAGEMENT & COMPLIANCE DASHBOARD
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import React, { useState, useEffect } from 'react';
import {
  Shield,
  Globe,
  Percent,
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  RefreshCw,
  Plus,
  Download,
  Hash,
  Server,
  History,
  Scale,
  Building,
  Layers,
} from 'lucide-react';
import { taxApi } from '../api/tax.api';

type AdminTaxTab =
  | 'overview'
  | 'jurisdictions'
  | 'rates'
  | 'rules'
  | 'registrations'
  | 'exemptions'
  | 'calculations'
  | 'reports'
  | 'audit'
  | 'providers';

function getRateLifecycleBadge(rate: any): { label: string; style: string } {
  const now = new Date();
  const from = rate.effectiveFrom ? new Date(rate.effectiveFrom) : null;
  const to = rate.effectiveTo ? new Date(rate.effectiveTo) : null;

  if (!rate.isActive) {
    return { label: 'INACTIVE', style: 'bg-slate-800 text-slate-400 border-slate-700' };
  }
  if (from && from > now) {
    return { label: 'SCHEDULED', style: 'bg-sky-500/10 text-sky-400 border-sky-500/20' };
  }
  if (to && to < now) {
    return { label: 'EXPIRED', style: 'bg-rose-500/10 text-rose-400 border-rose-500/20' };
  }
  return { label: 'ACTIVE', style: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' };
}

function getJurisdictionComplianceTag(code: string): { label: string; style: string } {
  if (['NG', 'GB', 'DE', 'FR', 'IE', 'CA', 'CA-ON', 'CA-QC', 'AU'].includes(code)) {
    return {
      label: 'CONFIGURED — LEGAL REVIEW RECOMMENDED',
      style: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    };
  }
  if (code.startsWith('US')) {
    return {
      label: 'REQUIRES NEXUS & LOCAL ADMIN CONFIG',
      style: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',
    };
  }
  return {
    label: 'REQUIRES ADMIN VERIFICATION',
    style: 'bg-slate-800 text-slate-300 border-slate-700',
  };
}

export const TaxManagementAdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdminTaxTab>('overview');
  const [loading, setLoading] = useState(false);

  const [jurisdictions, setJurisdictions] = useState<any[]>([]);
  const [rates, setRates] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [exemptions, setExemptions] = useState<any[]>([]);
  const [calculations, setCalculations] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [summary, setSummary] = useState<any | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);

  // Modal state for creating a new versioned rate
  const [showNewRateModal, setShowNewRateModal] = useState(false);
  const [newRate, setNewRate] = useState({
    code: '',
    name: '',
    jurisdictionId: '',
    ratePercentage: 7.5,
    treatment: 'EXCLUSIVE',
    isCompound: false,
    effectiveFrom: new Date().toISOString().slice(0, 10),
    description: '',
  });

  // Verification feedback banner
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const defaultJurisdictions = [
    { id: 'jur-ng', code: 'NG', name: 'Nigeria (Federal)', type: 'COUNTRY', countryCode: 'NG', taxAuthorityName: 'Federal Inland Revenue Service (FIRS)', currency: 'NGN', isActive: true },
    { id: 'jur-gb', code: 'GB', name: 'United Kingdom', type: 'COUNTRY', countryCode: 'GB', taxAuthorityName: 'HM Revenue & Customs (HMRC)', currency: 'GBP', isActive: true },
    { id: 'jur-de', code: 'DE', name: 'Germany (Federal)', type: 'COUNTRY', countryCode: 'DE', taxAuthorityName: 'Bundeszentralamt für Steuern (BZSt)', currency: 'EUR', isActive: true },
    { id: 'jur-us-ca', code: 'US-CA', name: 'California (State)', type: 'STATE_PROVINCE', countryCode: 'US', taxAuthorityName: 'CDTFA', currency: 'USD', isActive: true },
    { id: 'jur-ca-qc', code: 'CA-QC', name: 'Quebec (Province)', type: 'STATE_PROVINCE', countryCode: 'CA', taxAuthorityName: 'Revenu Québec (QST)', currency: 'CAD', isActive: true, isCompoundSupported: true },
    { id: 'jur-au', code: 'AU', name: 'Australia (Federal)', type: 'COUNTRY', countryCode: 'AU', taxAuthorityName: 'Australian Taxation Office (ATO)', currency: 'AUD', isActive: true },
  ];

  const defaultRates = [
    { id: 'r-ng', code: 'NG_VAT_7_5', name: 'Nigeria VAT (7.50%)', ratePercentage: 7.5, treatment: 'EXCLUSIVE', isCompound: false, versionNumber: 1, effectiveFrom: '2020-01-01', effectiveTo: null, isActive: true, jurisdiction: { code: 'NG', name: 'Nigeria (Federal)' } },
    { id: 'r-gb', code: 'UK_VAT_20', name: 'UK Standard VAT (20.00%)', ratePercentage: 20.0, treatment: 'EXCLUSIVE', isCompound: false, versionNumber: 1, effectiveFrom: '2020-01-01', effectiveTo: null, isActive: true, jurisdiction: { code: 'GB', name: 'United Kingdom' } },
    { id: 'r-de', code: 'DE_MWST_19', name: 'Germany MwSt (19.00%)', ratePercentage: 19.0, treatment: 'EXCLUSIVE', isCompound: false, versionNumber: 1, effectiveFrom: '2020-01-01', effectiveTo: null, isActive: true, jurisdiction: { code: 'DE', name: 'Germany (Federal)' } },
    { id: 'r-qc', code: 'CA_QC_QST_9_975', name: 'Quebec Sales Tax (9.975% Compound)', ratePercentage: 9.975, treatment: 'COMPOUND', isCompound: true, versionNumber: 1, effectiveFrom: '2020-01-01', effectiveTo: null, isActive: true, jurisdiction: { code: 'CA-QC', name: 'Quebec (Province)' } },
    { id: 'r-au', code: 'AU_GST_10', name: 'Australia GST (10.00%)', ratePercentage: 10.0, treatment: 'EXCLUSIVE', isCompound: false, versionNumber: 1, effectiveFrom: '2020-01-01', effectiveTo: null, isActive: true, jurisdiction: { code: 'AU', name: 'Australia (Federal)' } },
  ];

  const defaultProviders = [
    { provider: 'MANUAL_ENGINE', displayName: 'FlowReach Native Rule & Rate Engine', isEnabled: true, isLiveMode: true, healthStatus: 'HEALTHY', requiresExternalCredentials: false },
    { provider: 'STRIPE_TAX', displayName: 'Stripe Tax (Optional External Adapter)', isEnabled: false, isLiveMode: false, healthStatus: 'UNCONFIGURED', requiresExternalCredentials: true },
    { provider: 'AVALARA', displayName: 'Avalara AvaTax (Optional External Adapter)', isEnabled: false, isLiveMode: false, healthStatus: 'UNCONFIGURED', requiresExternalCredentials: true },
    { provider: 'TAXJAR', displayName: 'TaxJar SmartCalcs (Optional External Adapter)', isEnabled: false, isLiveMode: false, healthStatus: 'UNCONFIGURED', requiresExternalCredentials: true },
    { provider: 'VERTEX', displayName: 'Vertex O Series (Optional External Adapter)', isEnabled: false, isLiveMode: false, healthStatus: 'UNCONFIGURED', requiresExternalCredentials: true },
  ];

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [jurs, rts, cats, rls, regs, exs, calcs, reps, sum, aud, provs] = await Promise.all([
        taxApi.getJurisdictions().catch(() => defaultJurisdictions),
        taxApi.getRates().catch(() => defaultRates),
        taxApi.getCategories().catch(() => [
          { id: 'c1', code: 'SAAS_SUBSCRIPTION', name: 'Software as a Service (SaaS)', isDefault: true },
          { id: 'c2', code: 'DIGITAL_SERVICES', name: 'Digital Services & Electronic Supplies', isDefault: false },
          { id: 'c3', code: 'CONSULTING', name: 'Professional Services & Consulting', isDefault: false },
          { id: 'c4', code: 'EXEMPT_SUPPLIES', name: 'Exempt & Zero-Rated Supplies', isDefault: false },
        ]),
        taxApi.getRules().catch(() => []),
        taxApi.getAdminRegistrations().catch(() => []),
        taxApi.getAdminExemptions().catch(() => []),
        taxApi.getCalculations(30).catch(() => ({ items: [], total: 0 })),
        taxApi.getReports().catch(() => []),
        taxApi.getGlobalSummary().catch(() => ({ totalTransactions: 0, calculationBasis: 'ACCRUAL_AND_CASH_SEPARATED', jurisdictions: [] })),
        taxApi.getAuditLogs(30).catch(() => ({ items: [], total: 0 })),
        taxApi.getProviders().catch(() => defaultProviders),
      ]);

      setJurisdictions(jurs.length > 0 ? jurs : defaultJurisdictions);
      setRates(rts.length > 0 ? rts : defaultRates);
      setCategories(cats);
      setRules(rls);
      setRegistrations(regs);
      setExemptions(exs);
      setCalculations(calcs.items || []);
      setReports(reps);
      setSummary(sum);
      setAuditLogs(aud.items || []);
      setProviders(provs.length > 0 ? provs : defaultProviders);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const handleVerifyRegistration = async (id: string, status: 'VERIFIED' | 'REJECTED') => {
    try {
      await taxApi.verifyRegistration(id, status, `Reviewed via Admin Tax Governance Dashboard`);
      setBannerMsg(`Tax registration ${id} marked as ${status}.`);
      loadAllData();
    } catch (err: any) {
      setBannerMsg(`Action error: ${err.message}`);
    }
  };

  const handleReviewExemption = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await taxApi.reviewExemption(id, status, `Reviewed via Admin Tax Governance Dashboard`);
      setBannerMsg(`Tax exemption ${id} marked as ${status}.`);
      loadAllData();
    } catch (err: any) {
      setBannerMsg(`Action error: ${err.message}`);
    }
  };

  const handleVerifySnapshot = async (id: string) => {
    try {
      const res = await taxApi.verifyCalculationIntegrity(id);
      setBannerMsg(
        res.isValid
          ? `Cryptographic integrity VERIFIED (SHA-256 matched: ${res.actualHash.slice(0, 16)}...)`
          : `INTEGRITY WARNING: Snapshot hash mismatch detected!`,
      );
    } catch (err: any) {
      setBannerMsg(`Verification error: ${err.message}`);
    }
  };

  const handleCreateRate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await taxApi.createRate({
        ...newRate,
        jurisdictionId: newRate.jurisdictionId || jurisdictions[0]?.id,
      });
      setShowNewRateModal(false);
      setBannerMsg(`Created tax rate ${newRate.code} (${newRate.ratePercentage}%).`);
      loadAllData();
    } catch (err: any) {
      setBannerMsg(`Failed to create rate: ${err.message}`);
    }
  };

  const pendingRegistrations = registrations.filter((r) => r.status === 'PENDING').length;
  const pendingExemptions = exemptions.filter((e) => e.status === 'PENDING').length;

  const tabs: Array<{ id: AdminTaxTab; label: string; icon: any }> = [
    { id: 'overview', label: 'Overview', icon: Scale },
    { id: 'jurisdictions', label: `Jurisdictions (${jurisdictions.length})`, icon: Globe },
    { id: 'rates', label: `Rates & Categories (${rates.length})`, icon: Percent },
    { id: 'rules', label: `Rules (${rules.length})`, icon: Layers },
    { id: 'registrations', label: `Registrations (${pendingRegistrations})`, icon: Building },
    { id: 'exemptions', label: `Exemptions (${pendingExemptions})`, icon: FileText },
    { id: 'calculations', label: 'Calculation History', icon: Hash },
    { id: 'reports', label: 'Reports & Export', icon: Download },
    { id: 'audit', label: 'Audit Logs', icon: History },
    { id: 'providers', label: 'Providers', icon: Server },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-emerald-400" />
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Global Tax Governance &amp; VAT/GST Administration
            </h1>
            <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-xs px-2.5 py-0.5 rounded-full font-semibold">
              Platform Finance Admin
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Configure jurisdictions, versioned tax rates, B2B reverse-charge rules, exemption approvals, audit trails, and accrual/cash-separated tax reporting.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadAllData}
            disabled={loading}
            className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-200 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowNewRateModal(true)}
            className="px-4 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            New Tax Rate
          </button>
        </div>
      </div>

      {/* Legal Compliance Governance Notice */}
      <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-200">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-amber-300">Regulatory Governance Boundary:</span> Successful automated tax calculation does not constitute formal legal or statutory tax advice. All jurisdiction rates, effective dates, economic nexus thresholds, and B2B reverse-charge rules must be verified by qualified tax counsel prior to production activation.
        </div>
      </div>

      {bannerMsg && (
        <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-lg px-4 py-2.5 flex items-center justify-between text-xs text-indigo-200">
          <span>{bannerMsg}</span>
          <button onClick={() => setBannerMsg(null)} className="text-indigo-400 hover:text-white font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 overflow-x-auto gap-1 text-xs font-semibold">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2.5 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
                isActive
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Active Jurisdictions</span>
              <div className="text-2xl font-bold text-white">{jurisdictions.filter((j) => j.isActive).length}</div>
              <span className="text-[11px] text-emerald-400">Multi-tier hierarchy enabled</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Active Versioned Rates</span>
              <div className="text-2xl font-bold text-white">{rates.filter((r) => r.isActive).length}</div>
              <span className="text-[11px] text-indigo-400">Immutable history preserved</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Pending Compliance Reviews</span>
              <div className="text-2xl font-bold text-amber-400">{pendingRegistrations + pendingExemptions}</div>
              <span className="text-[11px] text-slate-400">
                {pendingRegistrations} registrations · {pendingExemptions} exemptions
              </span>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Ledger Tax Transactions</span>
              <div className="text-2xl font-bold text-emerald-400">{summary?.totalTransactions ?? 0}</div>
              <span className="text-[11px] text-slate-400">Accrual &amp; Cash separated</span>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Jurisdiction Configuration Readiness Matrix</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 space-y-1">
                <div className="font-bold text-emerald-400">Active Baseline Engine</div>
                <p className="text-slate-400">
                  Exact integer minor-unit calculations, SHA-256 snapshot signing, B2B reverse charge, compound taxes, and proportional credit-note reversals are live.
                </p>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 space-y-1">
                <div className="font-bold text-amber-300">Requires Legal Verification</div>
                <p className="text-slate-400">
                  Baseline statutory rates (NG 7.5%, UK 20%, EU, CA, AU) are configurable templates; legal counsel must verify current local statutes before production filing.
                </p>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 space-y-1">
                <div className="font-bold text-indigo-300">Requires External Provider (Optional)</div>
                <p className="text-slate-400">
                  Live government VAT registry lookups (EU VIES, HMRC API, US zip-level local tax feeds) require external provider credentials in the Providers tab.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* JURISDICTIONS TAB */}
      {activeTab === 'jurisdictions' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Jurisdiction Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Tax Authority</th>
                <th className="px-4 py-3">Currency</th>
                <th className="px-4 py-3">Governance Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {jurisdictions.map((j) => {
                const tag = getJurisdictionComplianceTag(j.code);
                return (
                  <tr key={j.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3 font-mono font-bold text-indigo-400">{j.code}</td>
                    <td className="px-4 py-3 text-white font-semibold">{j.name}</td>
                    <td className="px-4 py-3 text-slate-300">{j.type}</td>
                    <td className="px-4 py-3 text-slate-400">{j.taxAuthorityName}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{j.currency}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${tag.style}`}>
                        {tag.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* RATES & CATEGORIES TAB */}
      {activeTab === 'rates' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Versioned Tax Rate Registry</h3>
              <span className="text-[11px] text-slate-400">
                Historical versions archived automatically on rate edits
              </span>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Jurisdiction</th>
                  <th className="px-4 py-3">Rate %</th>
                  <th className="px-4 py-3">Treatment</th>
                  <th className="px-4 py-3">Version</th>
                  <th className="px-4 py-3">Effective From</th>
                  <th className="px-4 py-3">Lifecycle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {rates.map((r) => {
                  const badge = getRateLifecycleBadge(r);
                  return (
                    <tr key={r.id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-mono text-indigo-400">{r.code}</td>
                      <td className="px-4 py-3 text-white font-semibold">{r.name}</td>
                      <td className="px-4 py-3 text-slate-300">{r.jurisdiction?.code || 'N/A'}</td>
                      <td className="px-4 py-3 font-mono font-bold text-emerald-400">
                        {Number(r.ratePercentage).toFixed(3)}%
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {r.treatment} {r.isCompound ? '(Compound)' : ''}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-400">v{r.versionNumber ?? 1}</td>
                      <td className="px-4 py-3 text-slate-400">
                        {r.effectiveFrom ? String(r.effectiveFrom).slice(0, 10) : 'N/A'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${badge.style}`}>
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Product &amp; Service Tax Categories</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {categories.map((cat) => (
                <div key={cat.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-indigo-400 font-bold">{cat.code}</span>
                    {cat.isDefault && (
                      <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded">
                        DEFAULT
                      </span>
                    )}
                  </div>
                  <div className="text-white font-semibold">{cat.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* RULES TAB */}
      {activeTab === 'rules' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">Configurable Nexus &amp; Reverse-Charge Rules</h3>
          {rules.length === 0 ? (
            <p className="text-xs text-slate-400">No custom rules returned yet. Baseline domestic &amp; B2B reverse-charge rules seed automatically on API boot.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {rules.map((rule) => (
                <div key={rule.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">{rule.name}</div>
                    <div className="text-slate-400 mt-0.5">
                      Seller: {rule.sellerCountryCode} · Customer Type: {rule.customerType} · Priority: {rule.priority}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                      rule.isB2BReverseChargeEligible
                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    }`}
                  >
                    {rule.isB2BReverseChargeEligible ? 'REVERSE CHARGE ELIGIBLE' : 'STANDARD TAX RULE'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REGISTRATIONS TAB */}
      {activeTab === 'registrations' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">Customer Tax Registration Verification Queue</h3>
          {registrations.length === 0 ? (
            <p className="text-xs text-slate-400">No customer tax ID registrations awaiting review.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {registrations.map((reg) => (
                <div key={reg.id} className="bg-slate-950 border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white">{reg.taxIdNumber}</span>
                      <span className="px-1.5 py-0.5 text-[10px] rounded bg-indigo-500/10 text-indigo-300">
                        {reg.countryCode} · {reg.taxType}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-800 text-slate-200">
                        {reg.status}
                      </span>
                    </div>
                    <div className="text-slate-400">
                      Entity: {reg.legalEntityName} · Tenant: {reg.organisation?.name || reg.organisationId}
                    </div>
                  </div>
                  {reg.status === 'PENDING' && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleVerifyRegistration(reg.id, 'VERIFIED')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                      </button>
                      <button
                        onClick={() => handleVerifyRegistration(reg.id, 'REJECTED')}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EXEMPTIONS TAB */}
      {activeTab === 'exemptions' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">Customer Tax Exemption Approval Queue</h3>
          {exemptions.length === 0 ? (
            <p className="text-xs text-slate-400">No tax exemption applications submitted yet.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {exemptions.map((ex) => (
                <div key={ex.id} className="bg-slate-950 border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{ex.jurisdiction?.name || ex.jurisdictionId}</span>
                      <span className="text-emerald-400 font-mono">{ex.exemptionPercentage}% Exempt</span>
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-800 text-slate-200">
                        {ex.status}
                      </span>
                    </div>
                    <div className="text-slate-300">{ex.reason}</div>
                    <div className="text-slate-400">
                      Cert #: {ex.certificateNumber || 'None'} · Org: {ex.organisation?.name || ex.organisationId}
                    </div>
                  </div>
                  {ex.status === 'PENDING' && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleReviewExemption(ex.id, 'APPROVED')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleReviewExemption(ex.id, 'REJECTED')}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CALCULATIONS TAB */}
      {activeTab === 'calculations' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">Authoritative Tax Calculation Snapshots</h3>
          {calculations.length === 0 ? (
            <p className="text-xs text-slate-400">No persisted tax calculations recorded yet.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {calculations.map((c) => (
                <div key={c.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-white font-bold">
                      {c.currency} {Number(c.taxDecimal).toFixed(2)} tax on {Number(c.subtotalDecimal).toFixed(2)} ({c.jurisdiction?.code || 'GLOBAL'})
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      SHA-256: {c.snapshotHash}
                    </div>
                  </div>
                  <button
                    onClick={() => handleVerifySnapshot(c.id)}
                    className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 font-semibold rounded-lg"
                  >
                    Verify SHA-256
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REPORTS TAB */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">
              Global Tax Liability Summary (Invoiced vs Collected vs Refunded vs Outstanding)
            </h3>
            {(!summary?.jurisdictions || summary.jurisdictions.length === 0) ? (
              <p className="text-xs text-slate-400">No tax ledger transactions recorded in the current reporting period.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5">Jurisdiction</th>
                    <th className="px-4 py-2.5">Currency</th>
                    <th className="px-4 py-2.5">Invoiced (Minor)</th>
                    <th className="px-4 py-2.5">Collected (Minor)</th>
                    <th className="px-4 py-2.5">Refunded (Minor)</th>
                    <th className="px-4 py-2.5">Outstanding (Minor)</th>
                    <th className="px-4 py-2.5">Net Liability (Minor)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 font-mono">
                  {summary.jurisdictions.map((j: any) => (
                    <tr key={j.jurisdictionCode}>
                      <td className="px-4 py-2.5 text-indigo-400 font-bold">{j.jurisdictionCode}</td>
                      <td className="px-4 py-2.5">{j.currency}</td>
                      <td className="px-4 py-2.5">{j.invoicedMinorUnits}</td>
                      <td className="px-4 py-2.5 text-emerald-400">{j.collectedMinorUnits}</td>
                      <td className="px-4 py-2.5 text-rose-400">{j.refundedMinorUnits}</td>
                      <td className="px-4 py-2.5 text-amber-300">{j.outstandingMinorUnits ?? '0'}</td>
                      <td className="px-4 py-2.5 text-white font-bold">{j.netLiabilityMinorUnits}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Generated Filing Reports ({reports.length})</h3>
            {reports.length === 0 ? (
              <p className="text-xs text-slate-400">No filing-period reports generated yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {reports.map((rep) => (
                  <div key={rep.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-white">{rep.periodLabel}</span>
                      <span className="text-slate-400 ml-2">({rep.jurisdiction?.code || 'ALL'} · {rep.currency})</span>
                    </div>
                    <a
                      href={`/api/v1/admin/tax/reports/${rep.id}/export-csv`}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded-lg font-semibold flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Export CSV
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* AUDIT LOGS TAB */}
      {activeTab === 'audit' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">Immutable Compliance Audit Trail</h3>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-400">No compliance audit events recorded yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {auditLogs.map((ev) => (
                <div key={ev.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-indigo-400">{ev.action}</span>
                    <p className="text-slate-300 mt-0.5">{ev.notes}</p>
                  </div>
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {ev.createdAt ? String(ev.createdAt).slice(0, 19).replace('T', ' ') : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PROVIDERS TAB */}
      {activeTab === 'providers' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">Tax Calculation Providers &amp; Health Status</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {providers.map((p) => (
              <div key={p.provider} className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{p.displayName}</span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                      p.healthStatus === 'HEALTHY'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {p.healthStatus}
                  </span>
                </div>
                <div className="text-slate-400">
                  Adapter Key: <span className="font-mono text-slate-200">{p.provider}</span> · Mode:{' '}
                  {p.isLiveMode ? 'Live' : 'Sandbox / Inactive'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {p.requiresExternalCredentials
                    ? 'Optional external provider — requires encrypted API credentials & explicit tenant activation. Automatic fallback to Native Engine enabled.'
                    : 'Built-in deterministic minor-unit rule & rate engine. Zero external dependency required.'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Tax Rate Modal */}
      {showNewRateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-sm font-bold text-white">Create Configurable Tax Rate</h3>
            <form onSubmit={handleCreateRate} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Jurisdiction</label>
                <select
                  value={newRate.jurisdictionId || jurisdictions[0]?.id || ''}
                  onChange={(e) => setNewRate({ ...newRate, jurisdictionId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  {jurisdictions.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.name} ({j.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Rate Code</label>
                  <input
                    required
                    value={newRate.code}
                    onChange={(e) => setNewRate({ ...newRate, code: e.target.value })}
                    placeholder="e.g. NG_VAT_2027"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Rate %</label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    value={newRate.ratePercentage}
                    onChange={(e) => setNewRate({ ...newRate, ratePercentage: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Display Name</label>
                <input
                  required
                  value={newRate.name}
                  onChange={(e) => setNewRate({ ...newRate, name: e.target.value })}
                  placeholder="e.g. Standard VAT"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Treatment</label>
                  <select
                    value={newRate.treatment}
                    onChange={(e) => setNewRate({ ...newRate, treatment: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="EXCLUSIVE">Exclusive</option>
                    <option value="INCLUSIVE">Inclusive</option>
                    <option value="COMPOUND">Compound</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Effective From</label>
                  <input
                    type="date"
                    required
                    value={newRate.effectiveFrom}
                    onChange={(e) => setNewRate({ ...newRate, effectiveFrom: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowNewRateModal(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  Save Rate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
