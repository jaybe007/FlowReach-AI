import React, { useState, useEffect } from 'react';
import {
  CopyCheck,
  RefreshCw,
  GitMerge,
  CheckCircle2,
  AlertTriangle,
  Building,
  Mail,
  Phone,
  Globe,
  Trash2,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Button } from '../components/common/Button';

interface DuplicateMatch {
  id: string;
  matchScore: number;
  matchReasons: string[];
  status: string;
  primaryLead: {
    id: string;
    businessName: string;
    businessEmail?: string;
    businessPhone?: string;
    website?: string;
    estimatedValue: number;
  };
  duplicateLead: {
    id: string;
    businessName: string;
    businessEmail?: string;
    businessPhone?: string;
    website?: string;
    estimatedValue: number;
  };
}

interface DeduplicationPageProps {
  onNavigate: (path: string) => void;
  onSelectLead: (leadId: string) => void;
}

export const DeduplicationPage: React.FC<DeduplicationPageProps> = ({
  onNavigate,
  onSelectLead,
}) => {
  const [matches, setMatches] = useState<DuplicateMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [mergingId, setMergingId] = useState<string | null>(null);

  useEffect(() => {
    fetchMatches();
  }, []);

  const fetchMatches = async () => {
    try {
      setLoading(true);
      const res: any = await apiClient.request('/crm/deduplication/matches?status=pending_review');
      setMatches(res || []);
    } catch (err) {
      console.error('Failed to load duplicate matches', err);
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async () => {
    try {
      setScanning(true);
      await apiClient.request('/crm/deduplication/scan', { method: 'POST' });
      await fetchMatches();
    } catch (err) {
      console.error('Failed to scan for duplicates', err);
    } finally {
      setScanning(false);
    }
  };

  const handleMerge = async (match: DuplicateMatch) => {
    try {
      setMergingId(match.id);
      await apiClient.request('/crm/deduplication/merge', {
        method: 'POST',
        body: JSON.stringify({
          primaryLeadId: match.primaryLead.id,
          duplicateLeadId: match.duplicateLead.id,
        }),
      });
      setMatches((prev) => prev.filter((m) => m.id !== match.id));
    } catch (err) {
      console.error('Failed to merge leads', err);
    } finally {
      setMergingId(null);
    }
  };

  const handleDismiss = async (matchId: string) => {
    try {
      await apiClient.request(`/crm/deduplication/dismiss/${matchId}`, {
        method: 'PATCH',
      });
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
    } catch (err) {
      console.error('Failed to dismiss match', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <CopyCheck className="w-6 h-6 text-brand-500" />
              Duplicate Lead Management
            </h1>
            <span className="text-[10px] bg-brand-500/10 text-brand-400 font-bold px-2 py-0.5 rounded border border-brand-500/20">
              {matches.length} Detected Pairs
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Scan and merge duplicate customer records to preserve data integrity and clean sales pipelines.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            size="sm"
            onClick={handleScan}
            disabled={scanning}
            className="flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
            {scanning ? 'Scanning CRM Database...' : 'Run Duplicate Scan'}
          </Button>
        </div>
      </div>

      {/* Matches List */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-16 text-center text-slate-500">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-brand-500" />
            Loading duplicate pairs...
          </div>
        ) : matches.length === 0 ? (
          <div className="py-16 text-center text-slate-500 bg-surface-900/20 border border-slate-800 rounded-xl">
            No duplicate leads detected. Your database is clean!
          </div>
        ) : (
          matches.map((match) => (
            <div
              key={match.id}
              className="bg-surface-900/40 border border-slate-800 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-amber-400">
                    Match Confidence: {match.matchScore}%
                  </span>
                  <span className="text-[10px] text-slate-500">&bull;</span>
                  <span className="text-[11px] text-slate-400">
                    {Array.isArray(match.matchReasons)
                      ? match.matchReasons.join(', ')
                      : 'Similar identifiers detected'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDismiss(match.id)}
                    className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded"
                  >
                    Dismiss
                  </button>
                  <Button
                    size="sm"
                    onClick={() => handleMerge(match)}
                    disabled={mergingId === match.id}
                    className="flex items-center gap-1.5"
                  >
                    <GitMerge className="w-3.5 h-3.5" />
                    {mergingId === match.id ? 'Merging...' : 'Merge Records'}
                  </Button>
                </div>
              </div>

              {/* 2-Column Comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Primary Card */}
                <div className="bg-surface-950 p-4 rounded-xl border border-emerald-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      Primary Record (Retained)
                    </span>
                    <button
                      onClick={() => onSelectLead(match.primaryLead.id)}
                      className="text-[11px] text-brand-400 hover:underline"
                    >
                      View &rarr;
                    </button>
                  </div>
                  <h4 className="text-sm font-bold text-white">{match.primaryLead.businessName}</h4>
                  <div className="text-xs text-slate-400 space-y-1">
                    {match.primaryLead.businessEmail && <p>{match.primaryLead.businessEmail}</p>}
                    {match.primaryLead.businessPhone && <p>{match.primaryLead.businessPhone}</p>}
                    {match.primaryLead.website && <p>{match.primaryLead.website}</p>}
                    <p className="text-emerald-400 font-semibold">
                      ${match.primaryLead.estimatedValue.toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Duplicate Card */}
                <div className="bg-surface-950 p-4 rounded-xl border border-red-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-400">
                      Duplicate Record (Merged & Purged)
                    </span>
                    <button
                      onClick={() => onSelectLead(match.duplicateLead.id)}
                      className="text-[11px] text-brand-400 hover:underline"
                    >
                      View &rarr;
                    </button>
                  </div>
                  <h4 className="text-sm font-bold text-white">{match.duplicateLead.businessName}</h4>
                  <div className="text-xs text-slate-400 space-y-1">
                    {match.duplicateLead.businessEmail && <p>{match.duplicateLead.businessEmail}</p>}
                    {match.duplicateLead.businessPhone && <p>{match.duplicateLead.businessPhone}</p>}
                    {match.duplicateLead.website && <p>{match.duplicateLead.website}</p>}
                    <p className="text-emerald-400 font-semibold">
                      ${match.duplicateLead.estimatedValue.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
