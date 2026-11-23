import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  Calendar,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Plus,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

interface CustomerRenewal {
  id: string;
  customerId: string;
  renewalDate: string;
  renewalAmount: number;
  currency: string;
  renewalStatus: string;
  remindersSent: any;
  daysToExpiration: number;
  renewalOpportunityId?: string;
  customer: { id: string; companyName: string; customerNumber: string; healthScore: number };
  assignedUser?: { firstName: string; lastName: string; email: string };
}

export const RenewalCentrePage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const [renewals, setRenewals] = useState<CustomerRenewal[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterDays, setFilterDays] = useState<number | undefined>(undefined);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchRenewals = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<any>('/customer-success/renewals', {
        params: { daysWithin: filterDays },
      });
      setRenewals(res.items || []);
    } catch (err) {
      console.error('Failed to load renewals', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRenewals();
  }, [filterDays]);

  const handleConvertToOpp = async (renewalId: string) => {
    try {
      setActionMessage('Converting renewal to Phase 7 Sales Opportunity...');
      const res = await apiClient.post<any>(`/customer-success/renewals/${renewalId}/convert-opportunity`);
      setActionMessage(`Created Renewal Opportunity: "${res.opportunityName}" ($${res.estimatedValue.toLocaleString()})`);
      fetchRenewals();
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === 'confirmed_renewed' || status === 'renewed') return <Badge variant="success">Renewed</Badge>;
    if (status === 'in_negotiation') return <Badge variant="info">In Negotiation</Badge>;
    if (status === 'upcoming') return <Badge variant="warning">Upcoming</Badge>;
    return <Badge variant="danger">{status}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Contract Renewal Centre</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Track contract expiration cadences (90/60/30 days) and convert renewals into deal pipeline opportunities.
          </p>
        </div>
        <button
          onClick={fetchRenewals}
          className="flex items-center space-x-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Refresh</span>
        </button>
      </div>

      {actionMessage && (
        <div className="rounded-lg bg-indigo-50 p-4 text-sm font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
          {actionMessage}
        </div>
      )}

      {/* Expiration Timeline Buckets */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {[
          { label: 'All Renewals', days: undefined },
          { label: 'Next 30 Days (Urgent)', days: 30 },
          { label: 'Next 60 Days', days: 60 },
          { label: 'Next 90 Days', days: 90 },
        ].map((bucket, idx) => (
          <button
            key={idx}
            onClick={() => setFilterDays(bucket.days)}
            className={`rounded-xl border p-4 text-left transition shadow-sm ${
              filterDays === bucket.days
                ? 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20'
                : 'border-gray-200 bg-white hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900'
            }`}
          >
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{bucket.label}</span>
            <div className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
              {bucket.days
                ? renewals.filter((r) => r.daysToExpiration <= bucket.days!).length
                : renewals.length}{' '}
              Contracts
            </div>
          </button>
        ))}
      </div>

      {/* Renewals Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
          <thead className="bg-gray-50 dark:bg-gray-800/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                Customer / Account
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                Renewal Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                Days Left
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                Contract Value
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                Status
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
                  Loading contract renewals...
                </td>
              </tr>
            ) : renewals.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-sm text-gray-500">
                  No contracts found matching filter.
                </td>
              </tr>
            ) : (
              renewals.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/60 transition">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900 dark:text-white">{r.customer.companyName}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {r.customer.customerNumber} • Health: {r.customer.healthScore}/100
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {new Date(r.renewalDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                        r.daysToExpiration <= 30
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400'
                          : r.daysToExpiration <= 60
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                      }`}
                    >
                      <Clock className="h-3 w-3 mr-1" />
                      {r.daysToExpiration} Days
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900 dark:text-white">
                    ${Number(r.renewalAmount).toLocaleString()} {r.currency}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(r.renewalStatus)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    {r.renewalOpportunityId ? (
                      <span className="text-xs font-medium text-emerald-600">Opportunity Created ✓</span>
                    ) : (
                      <button
                        onClick={() => handleConvertToOpp(r.id)}
                        className="flex items-center space-x-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 shadow-sm ml-auto"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>Create Deal Opp</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
