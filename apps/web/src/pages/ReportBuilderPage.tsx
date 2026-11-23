import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Plus,
  Play,
  Trash2,
  Calendar,
  Clock,
  RefreshCw,
  Table,
  CheckCircle2,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

interface ReportDef {
  id: string;
  name: string;
  description?: string;
  category: string;
  dimensions: string[];
  metrics: string[];
  chartType: string;
  isDefault: boolean;
  createdAt: string;
}

export const ReportBuilderPage: React.FC = () => {
  const [reports, setReports] = useState<ReportDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeReportData, setActiveReportData] = useState<any | null>(null);
  const [executing, setExecuting] = useState(false);

  // New Report Form state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newReportName, setNewReportName] = useState('');
  const [newReportCategory, setNewReportCategory] = useState('executive');
  const [newReportDimensions, setNewReportDimensions] = useState('region, month');
  const [newReportMetrics, setNewReportMetrics] = useState('revenue, deals_won');

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<ReportDef[]>('/analytics/reports');
      setReports(res);
    } catch (err) {
      console.error('Failed to load reports', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleExecute = async (id: string) => {
    try {
      setExecuting(true);
      const res = await apiClient.get<any>(`/analytics/reports/${id}/execute`);
      setActiveReportData(res);
    } catch (err) {
      console.error('Failed to execute report', err);
    } finally {
      setExecuting(false);
    }
  };

  const handleDownload = async (id: string, format: 'csv' | 'json') => {
    try {
      // Direct window location navigation for export endpoint
      window.open(`/api/v1/analytics/reports/${id}/export?format=${format}`, '_blank');
    } catch (err) {
      console.error('Export download error', err);
    }
  };

  const handleCreate = async () => {
    if (!newReportName.trim()) return;
    try {
      await apiClient.post('/analytics/reports', {
        name: newReportName,
        category: newReportCategory,
        dimensions: newReportDimensions.split(',').map((s) => s.trim()),
        metrics: newReportMetrics.split(',').map((s) => s.trim()),
        chartType: 'table',
      });
      setShowCreateModal(false);
      setNewReportName('');
      fetchReports();
    } catch (err) {
      console.error('Failed to create report', err);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
          <p className="text-sm text-slate-400">Loading Custom Report Builder...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white tracking-tight">Report Builder & Scheduled Exports</h1>
            <Badge variant="brand">Custom BI</Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Build bespoke dimensional queries, export CSV/JSON datasets, and automate scheduled report dispatch.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-3.5 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg shadow-md shadow-brand-600/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          Create Custom Report
        </button>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map((r) => (
          <div
            key={r.id}
            className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between hover:border-slate-700 transition-all space-y-3"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-white text-sm">{r.name}</h3>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider">{r.category}</span>
              </div>
              <Badge variant={r.isDefault ? 'brand' : 'neutral'}>
                {r.isDefault ? 'System Default' : 'Custom'}
              </Badge>
            </div>

            <div className="text-xs text-slate-400 space-y-1 bg-slate-950/50 p-2.5 rounded-lg border border-slate-800/80">
              <div>
                <span className="text-slate-500">Dimensions: </span>
                <span className="text-slate-300">{(r.dimensions as string[])?.join(', ') || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-500">Metrics: </span>
                <span className="text-slate-300">{(r.metrics as string[])?.join(', ') || 'N/A'}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
              <button
                onClick={() => handleExecute(r.id)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-md transition-all"
              >
                <Play className="w-3.5 h-3.5 text-brand-400" /> Run Query
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownload(r.id, 'csv')}
                  title="Download CSV"
                  className="flex items-center gap-1 px-2 py-1 text-[11px] text-slate-400 hover:text-white bg-slate-950 rounded border border-slate-800 transition-all"
                >
                  <Download className="w-3 h-3 text-emerald-400" /> CSV
                </button>
                <button
                  onClick={() => handleDownload(r.id, 'json')}
                  title="Download JSON"
                  className="flex items-center gap-1 px-2 py-1 text-[11px] text-slate-400 hover:text-white bg-slate-950 rounded border border-slate-800 transition-all"
                >
                  <Download className="w-3 h-3 text-indigo-400" /> JSON
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Execution Results View */}
      {activeReportData && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Table className="w-4 h-4 text-brand-400" /> Query Results: {activeReportData.name}
            </h3>
            <span className="text-xs text-slate-400">
              Generated at: {new Date(activeReportData.executedAt).toLocaleTimeString()}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                <tr>
                  {[...activeReportData.dimensions, ...activeReportData.metrics].map((col) => (
                    <th key={col} className="p-3 capitalize">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {activeReportData.rows.map((row: any, rIdx: number) => (
                  <tr key={rIdx} className="hover:bg-slate-800/40 transition-colors">
                    {[...activeReportData.dimensions, ...activeReportData.metrics].map((col) => (
                      <td key={col} className="p-3 text-slate-200 font-mono">
                        {typeof row[col] === 'number' ? row[col].toLocaleString() : String(row[col])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-white">Create Custom Report Definition</h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Report Name</label>
                <input
                  type="text"
                  value={newReportName}
                  onChange={(e) => setNewReportName(e.target.value)}
                  placeholder="e.g. Regional Conversion Analysis"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Category</label>
                <select
                  value={newReportCategory}
                  onChange={(e) => setNewReportCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white outline-none focus:border-brand-500"
                >
                  <option value="executive">Executive</option>
                  <option value="sales">Sales</option>
                  <option value="marketing">Marketing</option>
                  <option value="cs">Customer Success</option>
                  <option value="finance">Finance</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Dimensions (comma separated)</label>
                <input
                  type="text"
                  value={newReportDimensions}
                  onChange={(e) => setNewReportDimensions(e.target.value)}
                  placeholder="e.g. region, month"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Metrics (comma separated)</label>
                <input
                  type="text"
                  value={newReportMetrics}
                  onChange={(e) => setNewReportMetrics(e.target.value)}
                  placeholder="e.g. revenue, deals_won"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!newReportName.trim()}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
              >
                Save Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
