import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Plus,
  Shield,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

export const QuotationCentrePage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const [quotations, setQuotations] = useState<any[]>([]);
  const [pendingDiscounts, setPendingDiscounts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchQuotationData();
  }, []);

  const fetchQuotationData = async () => {
    setLoading(true);
    try {
      const [quotesRes, discountsRes]: [any, any] = await Promise.all([
        apiClient.get('/sales/quotations'),
        apiClient.get('/sales/discount-requests/pending'),
      ]);
      setQuotations(quotesRes.data || quotesRes || []);
      setPendingDiscounts(discountsRes || []);
    } catch (err) {
      console.error('Failed to load quotations data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewDiscount = async (reqId: string, approved: boolean) => {
    try {
      await apiClient.post(`/sales/discount-requests/${reqId}/review`, {
        approved,
        decisionNotes: approved ? 'Discount approved by sales management' : 'Discount rejected due to margin requirements',
      });
      fetchQuotationData();
    } catch (err: any) {
      alert(`Review failed: ${err.message}`);
    }
  };

  const handleAcceptQuotation = async (quoteId: string) => {
    try {
      await apiClient.post(`/sales/quotations/${quoteId}/accept`, {});
      fetchQuotationData();
    } catch (err: any) {
      alert(`Acceptance error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">Quotation & Pricing Centre</h1>
            <Badge variant="brand">Precise Decimal Arithmetic</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Exact decimal pricing engine, discount threshold governance, and binding commercial quotations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('/sales/pipelines')}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-semibold flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            New Quotation from Deal
          </button>
        </div>
      </div>

      {/* Pending Discount Governance Approvals */}
      {pendingDiscounts.length > 0 && (
        <div className="bg-amber-950/20 border border-amber-500/30 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-400">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="text-sm font-bold">Pending Discount Governance Approvals ({pendingDiscounts.length})</h2>
          </div>
          <p className="text-xs text-slate-300">
            Discounts exceeding the 15% representative authority threshold require sales management review.
          </p>

          <div className="divide-y divide-amber-500/20">
            {pendingDiscounts.map((req) => (
              <div key={req.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 text-xs">
                  <div className="font-semibold text-white">
                    Quote: {req.quotation?.quotationNumber} • Deal: {req.quotation?.opportunity?.name}
                  </div>
                  <div className="text-slate-300">
                    Requested Discount: <strong className="text-amber-400">{Number(req.discountPercent)}%</strong> (Original: ${Number(req.originalPrice).toLocaleString()} → Proposed: ${Number(req.proposedPrice).toLocaleString()})
                  </div>
                  <div className="text-slate-400 italic">"{req.reason}"</div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleReviewDiscount(req.id, false)}
                    className="px-3 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border border-rose-800 rounded text-xs font-semibold"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleReviewDiscount(req.id, true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold"
                  >
                    Approve Discount
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quotations List */}
      <div className="bg-surface-900 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs">Loading quotations...</div>
        ) : quotations.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">
            No quotations found. Quotations are created directly from opportunity detail pages.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-850 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Quote Number</th>
                  <th className="py-3 px-4">Opportunity</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Subtotal</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Grand Total</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {quotations.map((q) => (
                  <tr key={q.id} className="hover:bg-surface-850">
                    <td className="py-3 px-4 font-semibold text-white">
                      {q.quotationNumber} <span className="text-slate-500 font-normal">v{q.versionNumber}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-200">{q.opportunity?.name}</td>
                    <td className="py-3 px-4 text-slate-400">{q.opportunity?.lead?.businessName}</td>
                    <td className="py-3 px-4 text-slate-300">${Number(q.subtotal).toLocaleString()}</td>
                    <td className="py-3 px-4 text-amber-400">
                      -${Number(q.discountAmount).toLocaleString()} ({Number(q.discountPercent)}%)
                    </td>
                    <td className="py-3 px-4 font-bold text-emerald-400">
                      ${Number(q.grandTotal).toLocaleString()} {q.currency}
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          q.status === 'accepted'
                            ? 'success'
                            : q.status === 'approved'
                            ? 'brand'
                            : q.status === 'pending_approval'
                            ? 'warning'
                            : 'neutral'
                        }
                      >
                        {q.status.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {(q.status === 'approved' || q.status === 'sent') && (
                        <button
                          onClick={() => handleAcceptQuotation(q.id)}
                          className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold rounded"
                        >
                          Mark Accepted
                        </button>
                      )}
                      <button
                        onClick={() => onNavigate(`/sales/opportunities/${q.opportunityId}`)}
                        className="px-2 py-1 bg-surface-800 hover:bg-surface-750 text-slate-300 text-[11px] rounded border border-slate-700"
                      >
                        View Deal
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
