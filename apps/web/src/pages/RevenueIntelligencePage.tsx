// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 11: REVENUE INTELLIGENCE & FINANCIAL REPORTING
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  BookOpen,
  Layers,
  CalendarRange,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  PlusCircle,
  Check,
} from 'lucide-react';
import {
  CHART_OF_ACCOUNTS,
  ChartOfAccountCode,
  CohortRetentionRow,
  FINANCIAL_REPORT_TYPES,
  FinancialReportFormat,
  FinancialReportType,
  LEDGER_REFERENCE_TYPES,
  LedgerReferenceType,
  MrrMovementSeriesPoint,
  RevenueIntelligenceOverview,
  RevenueRecognitionRow,
  TrialBalanceSummary,
} from '@flowreach/shared';
import { revenueIntelligenceApi } from '../api/revenue-intelligence.api';

interface RevenueIntelligencePageProps {
  onNavigate: (path: string) => void;
}

type RevenueIntelTab = 'overview' | 'cohorts' | 'ledger' | 'recognition' | 'exports';

function fmtMinor(minor: string | undefined, currency = 'USD'): string {
  const n = Number(minor || '0') / 100;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

export const RevenueIntelligencePage: React.FC<RevenueIntelligencePageProps> = ({
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<RevenueIntelTab>('overview');
  const [currency, setCurrency] = useState<string>('USD');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [overview, setOverview] = useState<RevenueIntelligenceOverview | null>(null);
  const [snapshots, setSnapshots] = useState<MrrMovementSeriesPoint[]>([]);
  const [cohorts, setCohorts] = useState<CohortRetentionRow[]>([]);
  const [recognitionRows, setRecognitionRows] = useState<RevenueRecognitionRow[]>([]);
  const [trialBalance, setTrialBalance] = useState<TrialBalanceSummary | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);
  const [exportsList, setExportsList] = useState<any[]>([]);

  // Balanced journal form state
  const [refType, setRefType] = useState<LedgerReferenceType>('ADJUSTMENT');
  const [refId, setRefId] = useState('');
  const [journalDesc, setJournalDesc] = useState('');
  const [debitAccount, setDebitAccount] = useState<ChartOfAccountCode>('1000');
  const [creditAccount, setCreditAccount] = useState<ChartOfAccountCode>('4000');
  const [journalAmountMinor, setJournalAmountMinor] = useState<number>(10000);

  // Export form state
  const [exportType, setExportType] = useState<FinancialReportType>('EXECUTIVE_BOARD_PACK');
  const [exportFormat, setExportFormat] = useState<FinancialReportFormat>('CSV');
  const [lastExportContent, setLastExportContent] = useState<{
    filename: string;
    checksumSha256: string;
    content: string;
  } | null>(null);

  const loadAll = async (cur = currency) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ov, snaps, coh, rec, tb, entries, exps] = await Promise.all([
        revenueIntelligenceApi.getOverview(cur),
        revenueIntelligenceApi.listSnapshots(cur, 30),
        revenueIntelligenceApi.getCohorts(cur, 6),
        revenueIntelligenceApi.getRevenueRecognition(cur, 6),
        revenueIntelligenceApi.getTrialBalance({ currency: cur }),
        revenueIntelligenceApi.listLedgerEntries({ currency: cur, limit: 100 }),
        revenueIntelligenceApi.listExports(50),
      ]);
      setOverview(ov);
      setSnapshots(snaps || []);
      setCohorts(coh || []);
      setRecognitionRows(rec || []);
      setTrialBalance(tb);
      setLedgerEntries(entries || []);
      setExportsList(exps || []);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Super-administrator access is required to load Revenue Intelligence & General Ledger.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(currency);
  }, [currency]);

  const handleComputeSnapshot = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const snap = await revenueIntelligenceApi.computeSnapshot({ currency });
      setStatusMsg(`Computed daily revenue snapshot for ${snap.snapshotDate} (${snap.currency}).`);
      await loadAll(currency);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to compute snapshot.');
    }
  };

  const handlePostJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const posted = await revenueIntelligenceApi.postBalancedJournal({
        currency,
        referenceType: refType,
        referenceId: refId.trim(),
        description: journalDesc.trim(),
        lines: [
          { entryType: 'DEBIT', accountCode: debitAccount, amountMinorUnits: journalAmountMinor },
          { entryType: 'CREDIT', accountCode: creditAccount, amountMinorUnits: journalAmountMinor },
        ],
      });
      setRefId('');
      setJournalDesc('');
      setStatusMsg(`Posted balanced journal batch ${posted.journalBatchId}.`);
      await loadAll(currency);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to post journal.');
    }
  };

  const handleReconcileBatch = async (journalBatchId: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await revenueIntelligenceApi.reconcileBatch(journalBatchId);
      setStatusMsg(`Reconciled journal batch ${journalBatchId}.`);
      await loadAll(currency);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to reconcile batch.');
    }
  };

  const handleGenerateExport = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await revenueIntelligenceApi.generateExport({
        reportType: exportType,
        format: exportFormat,
        currency,
      });
      const ext = res.format === 'CSV' ? 'csv' : 'json';
      const filename = `${res.reportCode}_${res.reportType.toLowerCase()}.${ext}`;
      setLastExportContent({
        filename,
        checksumSha256: res.checksumSha256,
        content: res.content,
      });
      setStatusMsg(
        `Generated ${res.reportCode} (${res.rowCount} rows, SHA-256: ${res.checksumSha256.slice(0, 16)}...).`,
      );
      await loadAll(currency);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to generate export.');
    }
  };

  const triggerDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const accountOptions = Object.values(CHART_OF_ACCOUNTS);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-brand-400" />
            Revenue Intelligence &amp; Financial Reporting
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            SaaS MRR/ARR bridge, NRR &amp; GRR cohorts, double-entry general ledger &amp; Trial Balance, GAAP/IFRS recognition, and audited exports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-white"
          >
            {['USD', 'EUR', 'GBP', 'NGN'].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            onClick={() => onNavigate('/admin/console')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            SaaS Console <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => onNavigate('/admin/tax')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            Tax Governance <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => loadAll(currency)}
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
            { id: 'overview', label: 'Executive Overview & MRR', icon: TrendingUp },
            { id: 'cohorts', label: 'Cohort Retention', icon: Layers },
            { id: 'ledger', label: 'General Ledger & Trial Balance', icon: BookOpen },
            { id: 'recognition', label: 'Revenue Recognition', icon: CalendarRange },
            { id: 'exports', label: 'Audited Exports', icon: Download },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                active
                  ? 'bg-brand-600/20 border-brand-500 text-brand-300'
                  : 'bg-surface-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">SaaS Unit Economics &amp; Margin KPIs ({overview.currency})</h2>
            <button
              onClick={handleComputeSnapshot}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Compute Daily Snapshot
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
              <div className="text-[11px] text-slate-400 uppercase">Total MRR</div>
              <div className="text-lg font-bold text-white mt-1">
                {fmtMinor(overview.totalMrrMinorUnits, overview.currency)}
              </div>
              <div className="text-[11px] text-emerald-400 mt-1">
                ARR: {fmtMinor(overview.totalArrMinorUnits, overview.currency)}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
              <div className="text-[11px] text-slate-400 uppercase">NRR / GRR</div>
              <div className="text-lg font-bold text-white mt-1">
                {overview.nrrPercent.toFixed(1)}% / {overview.grrPercent.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Logo Churn: {overview.monthlyLogoChurnPercent.toFixed(2)}%
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
              <div className="text-[11px] text-slate-400 uppercase">ARPA / Est. LTV</div>
              <div className="text-lg font-bold text-white mt-1">
                {fmtMinor(overview.arpaMinorUnits, overview.currency)}
              </div>
              <div className="text-[11px] text-brand-400 mt-1">
                LTV: {fmtMinor(overview.estimatedLtvMinorUnits, overview.currency)}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
              <div className="text-[11px] text-slate-400 uppercase">Gross Profit &amp; Margin</div>
              <div className="text-lg font-bold text-white mt-1">
                {fmtMinor(overview.grossProfitMinorUnits, overview.currency)}
              </div>
              <div className="text-[11px] text-emerald-400 mt-1">
                Margin: {overview.grossMarginPercent.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            {[
              { label: 'New MRR', value: overview.newMrrMinorUnits, tone: 'text-emerald-400' },
              { label: 'Expansion', value: overview.expansionMrrMinorUnits, tone: 'text-emerald-400' },
              { label: 'Reactivation', value: overview.reactivationMrrMinorUnits, tone: 'text-brand-300' },
              { label: 'Contraction', value: overview.contractionMrrMinorUnits, tone: 'text-amber-400' },
              { label: 'Churned', value: overview.churnedMrrMinorUnits, tone: 'text-rose-400' },
              { label: 'Net New MRR', value: overview.netNewMrrMinorUnits, tone: 'text-white' },
            ].map((item) => (
              <div key={item.label} className="p-3 rounded-lg border border-slate-800 bg-surface-900">
                <div className="text-[10px] text-slate-400 uppercase">{item.label}</div>
                <div className={`text-sm font-bold mt-1 ${item.tone}`}>
                  {fmtMinor(item.value, overview.currency)}
                </div>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <div className="p-3 border-b border-slate-800 text-xs font-semibold text-white">
              Daily Revenue Snapshots ({snapshots.length})
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">MRR</th>
                  <th className="p-3">ARR</th>
                  <th className="p-3">Net New MRR</th>
                  <th className="p-3">Active Subs</th>
                  <th className="p-3">NRR %</th>
                  <th className="p-3">GRR %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {snapshots.map((s) => (
                  <tr key={s.snapshotDate}>
                    <td className="p-3 font-mono text-brand-300">{s.snapshotDate}</td>
                    <td className="p-3 text-white">{fmtMinor(s.totalMrrMinorUnits, s.currency)}</td>
                    <td className="p-3 text-slate-300">{fmtMinor(s.totalArrMinorUnits, s.currency)}</td>
                    <td className="p-3 text-emerald-400">{fmtMinor(s.netNewMrrMinorUnits, s.currency)}</td>
                    <td className="p-3 text-slate-300">{s.activeSubscriptionsCount}</td>
                    <td className="p-3 text-slate-200">{s.nrrPercent.toFixed(1)}%</td>
                    <td className="p-3 text-slate-200">{s.grrPercent.toFixed(1)}%</td>
                  </tr>
                ))}
                {snapshots.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-4 text-center text-slate-500">
                      No daily snapshots computed yet. Click &quot;Compute Daily Snapshot&quot; above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'cohorts' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Cohort Month</th>
                <th className="p-3">Starting Orgs</th>
                <th className="p-3">Retained Orgs</th>
                <th className="p-3">Logo Retention</th>
                <th className="p-3">Starting MRR</th>
                <th className="p-3">Current MRR</th>
                <th className="p-3">GRR %</th>
                <th className="p-3">NRR %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {cohorts.map((c) => (
                <tr key={c.cohortMonth}>
                  <td className="p-3 font-mono text-brand-300">{c.cohortMonth}</td>
                  <td className="p-3 text-white">{c.startingOrganisations}</td>
                  <td className="p-3 text-slate-200">{c.retainedOrganisations}</td>
                  <td className="p-3 text-emerald-400">{c.logoRetentionPercent.toFixed(1)}%</td>
                  <td className="p-3 text-slate-300">{fmtMinor(c.startingMrrMinorUnits, currency)}</td>
                  <td className="p-3 text-white">{fmtMinor(c.currentMrrMinorUnits, currency)}</td>
                  <td className="p-3 text-slate-200">{c.grossDollarRetentionPercent.toFixed(1)}%</td>
                  <td className="p-3 text-brand-300">{c.netDollarRetentionPercent.toFixed(1)}%</td>
                </tr>
              ))}
              {cohorts.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-4 text-center text-slate-500">
                    No cohort subscription records available for {currency}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'ledger' && (
        <div className="space-y-6">
          {trialBalance && (
            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
              <div className="p-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">
                  Trial Balance ({trialBalance.currency} · Period: {trialBalance.fiscalPeriod})
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                    trialBalance.isBalanced
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {trialBalance.isBalanced ? 'BALANCED (Debits == Credits)' : 'UNBALANCED'}
                </span>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-3">Account</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Total Debits</th>
                    <th className="p-3">Total Credits</th>
                    <th className="p-3">Net Balance</th>
                    <th className="p-3">Entries</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {trialBalance.accounts.map((acct) => (
                    <tr key={acct.accountCode}>
                      <td className="p-3 text-white font-medium">
                        <span className="font-mono text-brand-300 mr-2">{acct.accountCode}</span>
                        {acct.accountName}
                      </td>
                      <td className="p-3 text-slate-400">{acct.accountCategory}</td>
                      <td className="p-3 text-slate-200">{fmtMinor(acct.debitTotalMinorUnits, trialBalance.currency)}</td>
                      <td className="p-3 text-slate-200">{fmtMinor(acct.creditTotalMinorUnits, trialBalance.currency)}</td>
                      <td className="p-3 font-semibold text-white">{fmtMinor(acct.netBalanceMinorUnits, trialBalance.currency)}</td>
                      <td className="p-3 text-slate-400">{acct.entryCount}</td>
                    </tr>
                  ))}
                  {trialBalance.accounts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-4 text-center text-slate-500">
                        No ledger postings recorded yet for {trialBalance.currency}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <form
            onSubmit={handlePostJournal}
            className="p-4 rounded-xl border border-slate-800 bg-surface-900 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-white">Post Strictly Balanced Double-Entry Journal</div>
              <span className="text-[11px] font-mono text-emerald-400">
                Debit = Credit: {fmtMinor(String(journalAmountMinor || 0), currency)}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select
                value={refType}
                onChange={(e) => setRefType(e.target.value as LedgerReferenceType)}
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              >
                {LEDGER_REFERENCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                minLength={2}
                value={refId}
                onChange={(e) => setRefId(e.target.value)}
                placeholder="Reference ID (e.g. INV-2026-0001)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="number"
                required
                min={1}
                value={journalAmountMinor}
                onChange={(e) => setJournalAmountMinor(Number(e.target.value))}
                placeholder="Amount Minor Units (cents)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                value={debitAccount}
                onChange={(e) => setDebitAccount(e.target.value as ChartOfAccountCode)}
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              >
                {accountOptions.map((a) => (
                  <option key={`dr-${a.code}`} value={a.code}>
                    DEBIT {a.code} — {a.name}
                  </option>
                ))}
              </select>
              <select
                value={creditAccount}
                onChange={(e) => setCreditAccount(e.target.value as ChartOfAccountCode)}
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              >
                {accountOptions.map((a) => (
                  <option key={`cr-${a.code}`} value={a.code}>
                    CREDIT {a.code} — {a.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              minLength={4}
              value={journalDesc}
              onChange={(e) => setJournalDesc(e.target.value)}
              placeholder="Audit description for journal batch..."
              className="w-full px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
            >
              Post Balanced Journal Batch
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <div className="p-3 border-b border-slate-800 text-xs font-semibold text-white">
              Recent General Ledger Entries ({ledgerEntries.length})
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Entry / Batch</th>
                  <th className="p-3">Account</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {ledgerEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="p-3">
                      <div className="font-mono text-brand-300">{entry.entryNumber}</div>
                      <div className="text-[11px] text-slate-500">{entry.journalBatchId}</div>
                    </td>
                    <td className="p-3 text-white">
                      {entry.accountCode} — {entry.accountName}
                    </td>
                    <td
                      className={`p-3 font-semibold ${
                        entry.entryType === 'DEBIT' ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {entry.entryType}
                    </td>
                    <td className="p-3 text-white">{fmtMinor(entry.amountMinorUnits, entry.currency)}</td>
                    <td className="p-3 text-slate-300">
                      {entry.referenceType}: {entry.referenceId}
                    </td>
                    <td className="p-3">
                      {entry.isReconciled ? (
                        <span className="text-emerald-400">Reconciled</span>
                      ) : (
                        <button
                          onClick={() => handleReconcileBatch(entry.journalBatchId)}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
                        >
                          <Check className="w-3 h-3" /> Reconcile Batch
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'recognition' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Fiscal Period</th>
                <th className="p-3">Invoiced Subtotal</th>
                <th className="p-3">Tax Liability</th>
                <th className="p-3">Recognized Revenue</th>
                <th className="p-3">Deferred Revenue</th>
                <th className="p-3">Credits &amp; Refunds</th>
                <th className="p-3">Net Recognized</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {recognitionRows.map((row) => (
                <tr key={row.fiscalPeriod}>
                  <td className="p-3 font-mono text-brand-300">{row.fiscalPeriod}</td>
                  <td className="p-3 text-white">{fmtMinor(row.invoicedSubtotalMinorUnits, row.currency)}</td>
                  <td className="p-3 text-slate-300">{fmtMinor(row.taxLiabilityMinorUnits, row.currency)}</td>
                  <td className="p-3 text-emerald-400">{fmtMinor(row.recognizedRevenueMinorUnits, row.currency)}</td>
                  <td className="p-3 text-amber-300">{fmtMinor(row.deferredRevenueMinorUnits, row.currency)}</td>
                  <td className="p-3 text-rose-400">{fmtMinor(row.refundsAndCreditsMinorUnits, row.currency)}</td>
                  <td className="p-3 font-bold text-white">{fmtMinor(row.netRecognizedRevenueMinorUnits, row.currency)}</td>
                </tr>
              ))}
              {recognitionRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-slate-500">
                    No invoice or credit note recognition schedule data for {currency}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'exports' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900 flex flex-wrap items-center gap-3">
            <select
              value={exportType}
              onChange={(e) => setExportType(e.target.value as FinancialReportType)}
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            >
              {FINANCIAL_REPORT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as FinancialReportFormat)}
              className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            >
              <option value="CSV">CSV (Formula-Safe)</option>
              <option value="JSON">JSON</option>
            </select>
            <button
              onClick={handleGenerateExport}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
            >
              <Download className="w-3.5 h-3.5" /> Generate Audited Export
            </button>
            {lastExportContent && (
              <button
                onClick={() =>
                  triggerDownload(lastExportContent.filename, lastExportContent.content)
                }
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
              >
                Download {lastExportContent.filename}
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <div className="p-3 border-b border-slate-800 text-xs font-semibold text-white">
              Audited Financial Report Export History ({exportsList.length})
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Report Code</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Format</th>
                  <th className="p-3">Rows</th>
                  <th className="p-3">SHA-256 Checksum</th>
                  <th className="p-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {exportsList.map((ex) => (
                  <tr key={ex.id}>
                    <td className="p-3 font-mono text-brand-300">{ex.reportCode}</td>
                    <td className="p-3 text-white">{ex.reportType}</td>
                    <td className="p-3 text-slate-300">{ex.format}</td>
                    <td className="p-3 text-slate-300">{ex.rowCount}</td>
                    <td className="p-3 font-mono text-[11px] text-emerald-400">{ex.checksumSha256}</td>
                    <td className="p-3 text-slate-400">{new Date(ex.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
                {exportsList.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-slate-500">
                      No financial exports generated yet.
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
