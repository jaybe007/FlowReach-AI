import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  CheckCircle,
  Clock,
  Shield,
  Search,
  ExternalLink,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

export const ContractManagementPage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const [contracts, setContracts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  useEffect(() => {
    fetchContracts();
  }, []);

  const fetchContracts = async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/sales/contracts', { search });
      setContracts(res.data || res || []);
    } catch (err) {
      console.error('Failed to load contracts', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignContract = async (id: string) => {
    try {
      await apiClient.post(`/sales/contracts/${id}/sign`, {});
      fetchContracts();
    } catch (err: any) {
      alert(`Contract signature failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">Contracts & Agreement Governance</h1>
            <Badge variant="brand">E-Sign & Terms</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Formal commercial agreements, subscription master service agreements, and binding sign-offs.
          </p>
        </div>
      </div>

      <div className="bg-surface-900 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs">Loading contracts...</div>
        ) : contracts.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">
            No contracts created yet. Contracts are initialized when quotations or proposals are approved.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-850 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Contract #</th>
                  <th className="py-3 px-4">Deal / Client</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Contract Value</th>
                  <th className="py-3 px-4">Payment Terms</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {contracts.map((ctr) => (
                  <tr key={ctr.id} className="hover:bg-surface-850">
                    <td className="py-3 px-4 font-semibold text-white">{ctr.contractNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-200">{ctr.opportunity?.name}</div>
                      <div className="text-[11px] text-slate-400">{ctr.opportunity?.lead?.businessName}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-300 capitalize">{ctr.contractType.replace('_', ' ')}</td>
                    <td className="py-3 px-4 font-bold text-emerald-400">
                      ${Number(ctr.contractValue).toLocaleString()} {ctr.currency}
                    </td>
                    <td className="py-3 px-4 text-slate-400">{ctr.paymentTerms}</td>
                    <td className="py-3 px-4">
                      <Badge variant={ctr.status === 'signed' ? 'success' : 'neutral'}>
                        {ctr.status.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {ctr.status !== 'signed' && (
                        <button
                          onClick={() => handleSignContract(ctr.id)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold rounded"
                        >
                          E-Sign & Activate
                        </button>
                      )}
                      <button
                        onClick={() => onNavigate(`/sales/opportunities/${ctr.opportunityId}`)}
                        className="px-2.5 py-1 bg-surface-800 hover:bg-surface-750 text-slate-300 text-[11px] rounded border border-slate-700"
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
