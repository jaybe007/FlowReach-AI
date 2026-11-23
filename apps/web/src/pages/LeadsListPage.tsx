import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Plus,
  RefreshCw,
  Download,
  Building,
  Mail,
  Phone,
  Sparkles,
  ExternalLink,
  Kanban,
  CheckCircle2,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';

interface LeadItem {
  id: string;
  businessName: string;
  contactName?: string;
  businessEmail?: string;
  businessPhone?: string;
  website?: string;
  industry?: string;
  city?: string;
  countryCode: string;
  source: string;
  status: string;
  priority: string;
  leadScore: number;
  scoreClassification: string;
  estimatedValue: number;
  currency: string;
  stage?: { id: string; name: string; color: string };
  assignedUser?: { firstName: string; lastName: string };
  createdAt: string;
}

interface LeadsListPageProps {
  onNavigate: (path: string) => void;
  onSelectLead: (leadId: string) => void;
}

export const LeadsListPage: React.FC<LeadsListPageProps> = ({
  onNavigate,
  onSelectLead,
}) => {
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeads();
  }, [page, status, priority]);

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const queryParams: any = { page, limit };
      if (search) queryParams.search = search;
      if (status) queryParams.status = status;
      if (priority) queryParams.priority = priority;

      const res: any = await apiClient.request('/crm/leads', {
        params: queryParams,
      });
      if (res && res.data) {
        setLeads(res.data);
        setTotalCount(res.total);
      }
    } catch (err) {
      console.error('Failed to fetch leads', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLeads();
  };

  const totalPages = Math.ceil(totalCount / limit) || 1;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Users className="w-6 h-6 text-brand-500" />
              Lead Management
            </h1>
            <span className="text-[10px] bg-brand-500/10 text-brand-400 font-bold px-2 py-0.5 rounded border border-brand-500/20">
              {totalCount} Total Leads
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Enterprise database of qualified leads, pipeline values, and multi-contact sales opportunities.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate('/crm/pipelines')}
            className="flex items-center gap-1.5"
          >
            <Kanban className="w-3.5 h-3.5" />
            Kanban Board
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate('/discovery/saved')}
            className="flex items-center gap-1.5 text-brand-400"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Convert Discovery
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-surface-900/60 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2 w-full">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search by company name, contact, email or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand-500"
            />
          </div>
          <Button type="submit" size="sm">
            Search
          </Button>
        </form>

        <div className="flex gap-2 w-full md:w-auto">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="bg-surface-950 border border-slate-800 text-xs text-slate-300 rounded-lg px-3 py-2"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="won">Won</option>
            <option value="lost">Lost</option>
          </select>

          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
            className="bg-surface-950 border border-slate-800 text-xs text-slate-300 rounded-lg px-3 py-2"
          >
            <option value="">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <Button variant="outline" size="sm" onClick={fetchLeads}>
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* High-Density Lead Table */}
      <div className="bg-surface-900/40 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-950/80 border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Business & Contact</th>
                <th className="py-3 px-4">AI Score</th>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-4">Deal Value</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Assigned Rep</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-brand-500" />
                    Loading leads...
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No leads found matching your criteria.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => onSelectLead(lead.id)}
                    className="hover:bg-surface-900/60 transition-colors cursor-pointer group"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-white group-hover:text-brand-400 transition-colors">
                        {lead.businessName}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                        {lead.contactName && <span>{lead.contactName}</span>}
                        {lead.businessEmail && (
                          <span className="text-slate-500 truncate max-w-[150px]">
                            {lead.businessEmail}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-black text-xs px-2 py-0.5 rounded border ${
                            lead.leadScore >= 75
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : lead.leadScore >= 50
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          {lead.leadScore}
                        </span>
                        <span className="text-[10px] text-slate-500 capitalize">
                          {lead.scoreClassification}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {lead.stage ? (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded text-white"
                          style={{ backgroundColor: `${lead.stage.color}25`, border: `1px solid ${lead.stage.color}60` }}
                        >
                          {lead.stage.name}
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 font-bold text-emerald-400">
                      ${lead.estimatedValue.toLocaleString()}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          lead.priority === 'urgent'
                            ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                            : lead.priority === 'high'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {lead.priority}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-400 capitalize text-[11px]">
                      {lead.source}
                    </td>

                    <td className="py-3 px-4 text-slate-300 text-[11px]">
                      {lead.assignedUser
                        ? `${lead.assignedUser.firstName} ${lead.assignedUser.lastName}`
                        : <span className="text-slate-500 italic">Unassigned</span>}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLead(lead.id);
                        }}
                        className="text-xs text-brand-400 hover:text-brand-300"
                      >
                        View &rarr;
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-3 border-t border-slate-800 bg-surface-950/60 flex items-center justify-between text-xs text-slate-400">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
