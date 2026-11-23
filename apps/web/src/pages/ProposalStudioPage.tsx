import React, { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  Download,
  CheckCircle,
  Clock,
  Send,
  Eye,
  Search,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

export const ProposalStudioPage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const [proposals, setProposals] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);

  useEffect(() => {
    fetchProposals();
  }, []);

  const fetchProposals = async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/sales/proposals', { search });
      setProposals(res.data || res || []);
    } catch (err) {
      console.error('Failed to load proposals', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewPdf = async (id: string) => {
    try {
      const res: any = await apiClient.get(`/sales/proposals/${id}/export-pdf`);
      setPreviewHtml(res.htmlContent);
    } catch (err: any) {
      alert(`Preview failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">Proposal Studio</h1>
            <Badge variant="brand">14 Standard Sections</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Standardized B2B enterprise proposals covering executive summary, architecture, deliverables, timeline & terms.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('/sales/pipelines')}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-semibold flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create from Opportunity
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchProposals()}
            placeholder="Search proposals by title or number..."
            className="w-full bg-surface-900 border border-slate-800 pl-9 pr-4 py-2 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500"
          />
        </div>
      </div>

      <div className="bg-surface-900 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs">Loading proposals...</div>
        ) : proposals.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">
            No proposals found. Proposals can be generated directly from any Opportunity Detail page.
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {proposals.map((prop) => (
              <div key={prop.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-850 transition">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white text-sm">{prop.title}</span>
                    <Badge variant="brand">{prop.proposalNumber}</Badge>
                    <Badge variant="neutral">v{prop.versionNumber}</Badge>
                  </div>
                  <div className="text-xs text-slate-400 flex items-center gap-2">
                    <span>Client: <strong className="text-slate-300">{prop.lead?.businessName}</strong></span>
                    <span>•</span>
                    <span>Deal Value: <strong className="text-emerald-400">${Number(prop.totalValue).toLocaleString()} {prop.currency}</strong></span>
                    <span>•</span>
                    <span>Status: {prop.status.toUpperCase()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePreviewPdf(prop.id)}
                    className="px-3 py-1.5 bg-surface-800 hover:bg-surface-750 text-slate-200 text-xs font-medium rounded border border-slate-700 flex items-center gap-1.5 transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview & Export PDF
                  </button>
                  <button
                    onClick={() => onNavigate(`/sales/opportunities/${prop.opportunityId}`)}
                    className="px-3 py-1.5 bg-brand-600/10 hover:bg-brand-600/20 text-brand-400 text-xs font-semibold rounded transition"
                  >
                    View Deal
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {previewHtml && (
        <Modal
          isOpen={!!previewHtml}
          onClose={() => setPreviewHtml(null)}
          title="Printable 14-Section Enterprise Proposal"
        >
          <div className="space-y-4">
            <div className="h-[480px] overflow-y-auto bg-white rounded-lg p-4 text-black border border-slate-300">
              <iframe
                title="Proposal Document"
                srcDoc={previewHtml}
                className="w-full h-full border-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  const printWin = window.open('', '_blank');
                  if (printWin) {
                    printWin.document.write(previewHtml);
                    printWin.document.close();
                    printWin.print();
                  }
                }}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-semibold"
              >
                Open in New Tab / Print
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
