// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 12: COLLECTIONS, RENEWALS & DUNNING CONSOLE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  Clock,
  ShieldAlert,
  Bell,
  Sliders,
  Play,
  PauseCircle,
  Check,
  XCircle,
} from 'lucide-react';
import {
  ArAgingReportResponse,
  CollectionsOverviewMetrics,
  DEFAULT_DUNNING_POLICY,
} from '@flowreach/shared';
import { collectionsDunningApi } from '../api/collections-dunning.api';

interface CollectionsDunningAdminPageProps {
  onNavigate: (path: string) => void;
}

type CollectionsTab = 'aging' | 'dunning' | 'renewals' | 'policies' | 'notifications';

function fmtMinor(minor: string | undefined, currency = 'USD'): string {
  const n = Number(minor || '0') / 100;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

export const CollectionsDunningAdminPage: React.FC<CollectionsDunningAdminPageProps> = ({
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<CollectionsTab>('aging');
  const [currency, setCurrency] = useState('USD');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [overview, setOverview] = useState<CollectionsOverviewMetrics | null>(null);
  const [aging, setAging] = useState<ArAgingReportResponse | null>(null);
  const [dunningRecords, setDunningRecords] = useState<any[]>([]);
  const [renewals, setRenewals] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Manual dunning form
  const [enrollSubId, setEnrollSubId] = useState('');
  const [enrollReason, setEnrollReason] = useState('');

  // Upsert policy form
  const [polCode, setPolCode] = useState<string>(DEFAULT_DUNNING_POLICY.code);
  const [polName, setPolName] = useState<string>(DEFAULT_DUNNING_POLICY.name);
  const [polGrace, setPolGrace] = useState<number>(DEFAULT_DUNNING_POLICY.gracePeriodDays);
  const [polScheduleCsv, setPolScheduleCsv] = useState<string>('1, 3, 7, 14');
  const [polAutoSuspend, setPolAutoSuspend] = useState<boolean>(true);
  const [polDefault, setPolDefault] = useState<boolean>(true);

  const loadAll = async (cur = currency) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ov, ag, dun, ren, pol, notif] = await Promise.all([
        collectionsDunningApi.getOverview(),
        collectionsDunningApi.getAging(cur),
        collectionsDunningApi.listDunning({ limit: 100 }),
        collectionsDunningApi.listUpcomingRenewals(14),
        collectionsDunningApi.listPolicies(),
        collectionsDunningApi.listNotifications({ limit: 100 }),
      ]);
      setOverview(ov);
      setAging(ag);
      setDunningRecords(dun || []);
      setRenewals(ren || []);
      setPolicies(pol || []);
      setNotifications(notif || []);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Super-administrator access is required to load Collections, Renewals & Dunning.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(currency);
  }, [currency]);

  const handleEnrollSubscription = async (subscriptionId: string, invoiceId?: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await collectionsDunningApi.initiateDunning({
        subscriptionId,
        invoiceId,
        currency,
        failureMessage: enrollReason.trim() || undefined,
      });
      setEnrollSubId('');
      setEnrollReason('');
      setStatusMsg(
        res.alreadyActive
          ? `Subscription already has active dunning (${res.record.dunningCode}).`
          : `Enrolled into dunning (${res.record.dunningCode}).`,
      );
      await loadAll(currency);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to initiate dunning.');
    }
  };

  const handleRetryAction = async (id: string, paymentSucceeded: boolean) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await collectionsDunningApi.executeRetry(id, {
        paymentSucceeded,
        failureMessage: paymentSucceeded ? undefined : 'Card authorization declined during collection attempt.',
        paymentReference: paymentSucceeded ? `REC-${Date.now()}` : undefined,
      });
      setStatusMsg(`Updated ${res.dunningCode}: status=${res.status}, step=${res.dunningStep}.`);
      await loadAll(currency);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to execute dunning step.');
    }
  };

  const handleDispatchReminders = async (windowDays: number) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await collectionsDunningApi.dispatchRenewalReminders(windowDays, false);
      setStatusMsg(
        `Scanned ${res.candidateCount} upcoming renewals (${windowDays}d): dispatched ${res.dispatchedCount}, deduplicated ${res.deduplicatedCount}.`,
      );
      await loadAll(currency);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to dispatch reminders.');
    }
  };

  const handleUpsertPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const days = polScheduleCsv
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n) && n > 0);
    try {
      const policy = await collectionsDunningApi.upsertPolicy({
        code: polCode.trim(),
        name: polName.trim(),
        gracePeriodDays: polGrace,
        maxRetryAttempts: days.length,
        retryScheduleDays: days,
        autoSuspendOnExhaustion: polAutoSuspend,
        isDefault: polDefault,
      });
      setStatusMsg(`Saved dunning policy ${policy.code}.`);
      await loadAll(currency);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to save dunning policy.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-brand-400" />
            Renewals, Collections &amp; Dunning Operations
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Accounts Receivable aging, automated payment retry workflows, grace periods, upcoming renewal orchestration &amp; notification audit logs.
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
            onClick={() => onNavigate('/admin/revenue-intelligence')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            Revenue Intel <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => onNavigate('/admin/console')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-300"
          >
            SaaS Console <ArrowUpRight className="w-3 h-3" />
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

      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">Active Dunning</div>
            <div className="text-lg font-bold text-amber-300 mt-1">{overview.activeDunningCount}</div>
            <div className="text-[11px] text-slate-400 mt-1">
              In Dunning: {fmtMinor(overview.amountInDunningMinorUnits, currency)}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">Overdue Invoices</div>
            <div className="text-lg font-bold text-rose-400 mt-1">{overview.overdueInvoicesCount}</div>
            <div className="text-[11px] text-slate-400 mt-1">
              Balance: {fmtMinor(overview.overdueBalanceMinorUnits, currency)}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">Recovered Revenue</div>
            <div className="text-lg font-bold text-emerald-400 mt-1">
              {fmtMinor(overview.recoveredAmountMinorUnits, currency)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Recovered: {overview.recoveredDunningCount} · Exhausted: {overview.exhaustedDunningCount}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-surface-900">
            <div className="text-[11px] text-slate-400 uppercase">Upcoming Renewals (14d)</div>
            <div className="text-lg font-bold text-white mt-1">{overview.upcomingRenewals14dCount}</div>
            <div className="text-[11px] text-brand-400 mt-1">
              7d Window: {overview.upcomingRenewals7dCount} · Alerts 30d: {overview.notificationsSent30dCount}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'aging', label: 'Overview & AR Aging', icon: Clock },
            { id: 'dunning', label: 'Dunning Queue', icon: ShieldAlert },
            { id: 'renewals', label: 'Upcoming Renewals', icon: RefreshCw },
            { id: 'policies', label: 'Dunning Policies', icon: Sliders },
            { id: 'notifications', label: 'Notification Log', icon: Bell },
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

      {activeTab === 'aging' && aging && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {aging.buckets.map((b) => (
              <div key={b.bucket} className="p-3 rounded-xl border border-slate-800 bg-surface-900">
                <div className="text-[11px] text-slate-400">{b.label}</div>
                <div className="text-base font-bold text-white mt-1">
                  {fmtMinor(b.balanceDueMinorUnits, aging.currency)}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">{b.invoiceCount} invoices</div>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <div className="p-3 border-b border-slate-800 text-xs font-semibold text-white">
              Open &amp; Overdue Receivable Invoices ({aging.items.length})
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Invoice</th>
                  <th className="p-3">Organisation</th>
                  <th className="p-3">Balance Due</th>
                  <th className="p-3">Days Overdue</th>
                  <th className="p-3">Aging Bucket</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {aging.items.map((item) => (
                  <tr key={item.invoiceId}>
                    <td className="p-3 font-mono text-brand-300">{item.invoiceNumber}</td>
                    <td className="p-3 text-white">{item.organisationName}</td>
                    <td className="p-3 text-white font-semibold">
                      {fmtMinor(item.balanceDueMinorUnits, item.currency)}
                    </td>
                    <td className="p-3 text-rose-400">{item.daysOverdue}d</td>
                    <td className="p-3 text-slate-300">{item.agingBucket}</td>
                    <td className="p-3">
                      {item.hasActiveDunning ? (
                        <span className="text-amber-300">In Dunning</span>
                      ) : item.subscriptionId ? (
                        <button
                          onClick={() => handleEnrollSubscription(item.subscriptionId!, item.invoiceId)}
                          className="px-2 py-1 rounded bg-brand-600 hover:bg-brand-500 text-white text-[11px]"
                        >
                          Enroll in Dunning
                        </button>
                      ) : (
                        <span className="text-slate-500">No Sub</span>
                      )}
                    </td>
                  </tr>
                ))}
                {aging.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-slate-500">
                      No open or overdue invoices in {aging.currency}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'dunning' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleEnrollSubscription(enrollSubId.trim());
            }}
            className="p-4 rounded-xl border border-slate-800 bg-surface-900 flex flex-wrap items-center gap-3"
          >
            <input
              type="text"
              required
              value={enrollSubId}
              onChange={(e) => setEnrollSubId(e.target.value)}
              placeholder="Subscription UUID to enroll..."
              className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
            <input
              type="text"
              value={enrollReason}
              onChange={(e) => setEnrollReason(e.target.value)}
              placeholder="Optional failure reason..."
              className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
            >
              Initiate Dunning
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Dunning Code</th>
                  <th className="p-3">Organisation</th>
                  <th className="p-3">Step / Status</th>
                  <th className="p-3">Amount Due</th>
                  <th className="p-3">Next Retry / Grace End</th>
                  <th className="p-3">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {dunningRecords.map((d) => (
                  <tr key={d.id}>
                    <td className="p-3 font-mono text-brand-300">{d.dunningCode}</td>
                    <td className="p-3 text-white">{d.organisation?.name || d.organisationId}</td>
                    <td className="p-3">
                      <span className="text-white font-semibold">
                        Step {d.dunningStep}/{d.maxSteps}
                      </span>{' '}
                      <span className="text-amber-300">({d.status})</span>
                    </td>
                    <td className="p-3 text-white">{fmtMinor(d.amountDueMinorUnits, d.currency)}</td>
                    <td className="p-3 text-slate-400">
                      <div>Retry: {new Date(d.scheduledRetryAt).toLocaleDateString()}</div>
                      <div>Grace: {new Date(d.graceEndsAt).toLocaleDateString()}</div>
                    </td>
                    <td className="p-3">
                      {d.status === 'ACTIVE' && (
                        <div className="flex flex-wrap gap-1">
                          <button
                            onClick={() => handleRetryAction(d.id, true)}
                            className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-700 text-white text-[11px]"
                          >
                            <Check className="w-3 h-3" /> Recover
                          </button>
                          <button
                            onClick={() => handleRetryAction(d.id, false)}
                            className="flex items-center gap-1 px-2 py-1 rounded bg-rose-700 text-white text-[11px]"
                          >
                            <XCircle className="w-3 h-3" /> Fail Step
                          </button>
                          <button
                            onClick={() =>
                              collectionsDunningApi
                                .pauseDunning(d.id, 'Paused by collections operations officer.')
                                .then(() => loadAll(currency))
                            }
                            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-700 text-white text-[11px]"
                          >
                            <PauseCircle className="w-3 h-3" /> Pause
                          </button>
                        </div>
                      )}
                      {d.status === 'PAUSED' && (
                        <button
                          onClick={() =>
                            collectionsDunningApi.resumeDunning(d.id).then(() => loadAll(currency))
                          }
                          className="flex items-center gap-1 px-2 py-1 rounded bg-brand-600 text-white text-[11px]"
                        >
                          <Play className="w-3 h-3" /> Resume
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {dunningRecords.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-slate-500">
                      No dunning execution records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'renewals' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleDispatchReminders(7)}
              className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
            >
              Dispatch 7-Day Renewal Reminders
            </button>
            <button
              onClick={() => handleDispatchReminders(14)}
              className="px-3 py-1.5 rounded-lg bg-surface-900 border border-slate-700 text-xs text-slate-200"
            >
              Dispatch 14-Day Reminders
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Organisation</th>
                  <th className="p-3">Renewal Date</th>
                  <th className="p-3">Interval</th>
                  <th className="p-3">Locked Price</th>
                  <th className="p-3">Reminder Sent</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {renewals.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3 text-white">{r.organisation?.name || r.organisationId}</td>
                    <td className="p-3 font-mono text-brand-300">
                      {new Date(r.scheduledRenewalDate).toLocaleDateString()}
                    </td>
                    <td className="p-3 text-slate-300">{r.billingInterval}</td>
                    <td className="p-3 text-white">
                      {r.lockedPriceCurrency} {Number(r.lockedPriceAmount || 0).toFixed(2)}
                    </td>
                    <td className="p-3 text-slate-400">
                      {r.reminderSentAt ? new Date(r.reminderSentAt).toLocaleString() : 'Pending'}
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() =>
                          collectionsDunningApi
                            .processRenewal(r.id)
                            .then(() => {
                              setStatusMsg(`Renewed subscription ${r.subscriptionId}.`);
                              return loadAll(currency);
                            })
                            .catch((err) =>
                              setErrorMsg(
                                err?.response?.data?.message || err?.message || 'Renewal failed.',
                              ),
                            )
                        }
                        className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-[11px]"
                      >
                        Process Renewal
                      </button>
                    </td>
                  </tr>
                ))}
                {renewals.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-slate-500">
                      No upcoming scheduled renewals within 14 days.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'policies' && (
        <div className="space-y-6">
          <form
            onSubmit={handleUpsertPolicy}
            className="p-4 rounded-xl border border-slate-800 bg-surface-900 space-y-3"
          >
            <div className="text-xs font-semibold text-white">Create or Update Dunning Policy</div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={polCode}
                onChange={(e) => setPolCode(e.target.value)}
                placeholder="Policy Code"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                required
                value={polName}
                onChange={(e) => setPolName(e.target.value)}
                placeholder="Policy Name"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="number"
                required
                min={1}
                max={90}
                value={polGrace}
                onChange={(e) => setPolGrace(Number(e.target.value))}
                placeholder="Grace Days"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                required
                value={polScheduleCsv}
                onChange={(e) => setPolScheduleCsv(e.target.value)}
                placeholder="Retry Days CSV (1, 3, 7, 14)"
                className="px-3 py-2 rounded-lg bg-surface-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={polAutoSuspend}
                  onChange={(e) => setPolAutoSuspend(e.target.checked)}
                />
                Auto-suspend on exhaustion
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={polDefault}
                  onChange={(e) => setPolDefault(e.target.checked)}
                />
                Set as default policy
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white"
              >
                Save Policy
              </button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">Code</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Grace Period</th>
                  <th className="p-3">Retry Schedule</th>
                  <th className="p-3">Auto-Suspend</th>
                  <th className="p-3">Default</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {policies.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-mono text-brand-300">{p.code}</td>
                    <td className="p-3 text-white">{p.name}</td>
                    <td className="p-3 text-slate-300">{p.gracePeriodDays}d</td>
                    <td className="p-3 font-mono text-slate-300">
                      [{(p.retryScheduleDays || []).join(', ')}]
                    </td>
                    <td className="p-3 text-slate-300">{p.autoSuspendOnExhaustion ? 'Yes' : 'No'}</td>
                    <td className="p-3 text-emerald-400">{p.isDefault ? 'Default' : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-surface-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Event Type</th>
                <th className="p-3">Organisation</th>
                <th className="p-3">Channel / Recipient</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Status</th>
                <th className="p-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {notifications.map((n) => (
                <tr key={n.id}>
                  <td className="p-3 font-mono text-brand-300">{n.eventType}</td>
                  <td className="p-3 text-white">{n.organisation?.name || n.organisationId}</td>
                  <td className="p-3 text-slate-300">
                    {n.channel} · {n.recipientEmail || '—'}
                  </td>
                  <td className="p-3 text-white">{n.subject}</td>
                  <td className="p-3 text-emerald-400">{n.status}</td>
                  <td className="p-3 text-slate-400">{new Date(n.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {notifications.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-slate-500">
                    No commercial notification events recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
