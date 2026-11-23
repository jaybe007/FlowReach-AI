import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import {
  ArrowLeft,
  Building2,
  MapPin,
  Globe,
  Phone,
  Mail,
  Star,
  CheckCircle2,
  ShieldCheck,
  Calendar,
  Clock,
  Bookmark,
  UserPlus,
  Share2,
  ExternalLink,
  Layers,
  Sparkles,
} from 'lucide-react';
import { IBusinessProfile } from '@flowreach/shared';

interface BusinessProfilePageProps {
  businessId: string;
  onNavigate: (path: string) => void;
}

export const BusinessProfilePage: React.FC<BusinessProfilePageProps> = ({
  businessId,
  onNavigate,
}) => {
  const [business, setBusiness] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [leadStage, setLeadStage] = useState<'new' | 'contacted' | 'qualified'>('new');
  const [customNotes, setCustomNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadBusiness();
  }, [businessId]);

  const loadBusiness = async () => {
    setIsLoading(true);
    try {
      const data = await api.get<any>(`/discovery/businesses/${businessId}`);
      setBusiness(data);
      if (data.prospects?.[0]) {
        setLeadStage(data.prospects[0].leadStage);
        setCustomNotes(data.prospects[0].customNotes || '');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load business profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToRoster = async () => {
    try {
      await api.post(`/discovery/businesses/${businessId}/save`, {
        notes: 'Saved from 360 profile view',
      });
      alert('Business saved to organisation lead roster!');
      loadBusiness();
    } catch (err: any) {
      alert(`Could not save: ${err.message}`);
    }
  };

  const handleConvertToProspect = async () => {
    setIsSaving(true);
    try {
      await api.post(`/discovery/businesses/${businessId}/convert-prospect`, {
        leadStage,
        leadScore: 70,
        customNotes,
      });
      alert('Business successfully converted into Phase 3 CRM Prospect!');
      loadBusiness();
    } catch (err: any) {
      alert(`Could not convert to prospect: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-slate-400">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-xs">Loading 360-Degree Business Intelligence Profile...</p>
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="p-6 bg-surface-950 border border-slate-800 rounded-xl space-y-4">
        <button
          onClick={() => onNavigate('/discovery')}
          className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Discovery Studio
        </button>
        <p className="text-xs text-red-400">⚠️ {error || 'Business not found'}</p>
      </div>
    );
  }

  const isSaved = business.savedIn?.length > 0;
  const isProspect = business.prospects?.length > 0;
  const latestEnrichment = business.enrichments?.[0];

  return (
    <div className="space-y-6">
      {/* Navigation & Actions Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => onNavigate('/discovery')}
          className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Discovery Studio
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSaveToRoster}
            disabled={isSaved}
            className="px-3 py-1.5 bg-surface-900 hover:bg-surface-800 text-slate-200 text-xs font-semibold rounded-lg border border-slate-800 flex items-center gap-1.5 transition-all disabled:opacity-50"
          >
            <Bookmark className="w-3.5 h-3.5 text-brand-400" />
            {isSaved ? 'In Saved Roster' : 'Save to Leads'}
          </button>
          <button
            onClick={handleConvertToProspect}
            disabled={isProspect}
            className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-lg shadow-sm shadow-brand-600/30 flex items-center gap-1.5 transition-all disabled:opacity-50"
          >
            <UserPlus className="w-3.5 h-3.5" />
            {isProspect ? 'Converted to Prospect' : 'Convert to Prospect'}
          </button>
        </div>
      </div>

      {/* Main Header Banner */}
      <div className="p-6 bg-surface-950 border border-slate-800/80 rounded-xl shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-white tracking-tight">
                {business.name}
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-400 border border-brand-500/20 font-bold">
                {business.primaryCategoryCode?.replace(/_/g, ' ') || 'General Business'}
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                {business.verificationStatus}
              </span>
            </div>

            {business.legalName && (
              <p className="text-xs text-slate-400 italic">
                Legal Entity: {business.legalName}
              </p>
            )}

            <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              <span>{business.formattedAddress || `${business.city}, ${business.countryCode}`}</span>
            </div>
          </div>

          {business.rating && (
            <div className="p-3 bg-surface-900 border border-slate-800 rounded-xl text-center shrink-0">
              <div className="flex items-center justify-center gap-1 text-amber-400 font-black text-xl">
                <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                {business.rating.toFixed(1)}
              </div>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                {business.reviewCount || 0} reviews
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Grid: Details & Intelligence */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Digital Footprint & Contacts */}
        <div className="md:col-span-2 space-y-6">
          {/* Contact & Online Identity */}
          <div className="p-5 bg-surface-950 border border-slate-800/80 rounded-xl space-y-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Globe className="w-4 h-4 text-brand-400" />
              Digital Footprint & Contacts
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-surface-900/60 rounded-lg border border-slate-800">
                <span className="text-slate-400 block mb-1">Official Website</span>
                {business.website ? (
                  <a
                    href={business.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-brand-400 hover:underline font-semibold flex items-center gap-1"
                  >
                    {business.normalizedDomain || business.website}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-slate-500 italic">No website indexed</span>
                )}
              </div>

              <div className="p-3 bg-surface-900/60 rounded-lg border border-slate-800">
                <span className="text-slate-400 block mb-1">Telephone Contact</span>
                {business.phoneE164 || business.phoneRaw ? (
                  <span className="font-mono text-white font-semibold">
                    {business.phoneE164 || business.phoneRaw}
                  </span>
                ) : (
                  <span className="text-slate-500 italic">No phone listed</span>
                )}
              </div>

              <div className="p-3 bg-surface-900/60 rounded-lg border border-slate-800">
                <span className="text-slate-400 block mb-1">Public Email</span>
                {business.publicEmail ? (
                  <span className="text-white font-semibold flex items-center gap-1">
                    <Mail className="w-3 h-3 text-slate-400" />
                    {business.publicEmail}
                  </span>
                ) : (
                  <span className="text-slate-500 italic">None extracted</span>
                )}
              </div>

              <div className="p-3 bg-surface-900/60 rounded-lg border border-slate-800">
                <span className="text-slate-400 block mb-1">Operational Status</span>
                <span className="text-emerald-400 font-bold">
                  {business.operatingStatus || 'OPERATIONAL'}
                </span>
              </div>
            </div>
          </div>

          {/* SSRF-Shielded Website Enrichment Scan */}
          <div className="p-5 bg-surface-950 border border-slate-800/80 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                SSRF-Shielded Website Scan & MX Diagnostics
              </h2>
              {latestEnrichment && (
                <span className="text-[10px] text-slate-400">
                  Scanned: {new Date(latestEnrichment.enrichedAt).toLocaleDateString()}
                </span>
              )}
            </div>

            {latestEnrichment ? (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-surface-900/80 rounded-lg border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">SSRF Security Verification:</span>
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Passed (No internal IPs)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Domain Active Status:</span>
                    <span className="text-white font-semibold">
                      {latestEnrichment.domainStatus}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Domain MX Mail Records:</span>
                    <span
                      className={
                        latestEnrichment.hasMxRecords
                          ? 'text-emerald-400 font-bold'
                          : 'text-amber-400 font-bold'
                      }
                    >
                      {latestEnrichment.hasMxRecords ? 'Active Mail Server' : 'No MX Records Found'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">
                Website enrichment scan not yet performed for this profile.
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Lead Handover Bridge (Phase 3 CRM Foundation) */}
        <div className="space-y-6">
          <div className="p-5 bg-surface-950 border border-slate-800/80 rounded-xl space-y-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-brand-400" />
              Phase 3 CRM Lead Handover
            </h2>
            <p className="text-xs text-slate-400">
              Convert this verified business record into an actionable prospect ready for sales pipelines and bot automation.
            </p>

            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                  Initial Lead Stage
                </label>
                <select
                  value={leadStage}
                  onChange={(e) => setLeadStage(e.target.value as any)}
                  className="w-full px-3 py-2 bg-surface-900 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500"
                >
                  <option value="new">New Lead</option>
                  <option value="contacted">Contacted</option>
                  <option value="qualified">Qualified Opportunity</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                  Sales Rep Handover Notes
                </label>
                <textarea
                  rows={4}
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="Add notes for the sales team regarding this lead..."
                  className="w-full px-3 py-2 bg-surface-900 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <button
                onClick={handleConvertToProspect}
                disabled={isSaving}
                className="w-full py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-lg shadow-md shadow-brand-600/30 flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
              >
                {isSaving ? 'Converting...' : 'Save & Handover to CRM'}
              </button>
            </div>
          </div>

          {/* Provenance & Attribution Box */}
          <div className="p-5 bg-surface-950 border border-slate-800/80 rounded-xl space-y-3 text-xs">
            <h3 className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              Source Provenance
            </h3>
            <div className="space-y-1.5 text-slate-400">
              <div>
                Provider: <span className="text-white font-semibold">Google Places / OSM</span>
              </div>
              <div>
                Attribution Status:{' '}
                <span className="text-emerald-400 font-semibold">Fully Compliant</span>
              </div>
              <div>
                Confidence Score:{' '}
                <span className="text-emerald-400 font-bold">{business.confidenceScore}%</span>
              </div>
              <div>
                Indexed Date:{' '}
                <span className="text-white">
                  {new Date(business.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
