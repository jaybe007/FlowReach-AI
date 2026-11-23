import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import {
  Compass,
  Search,
  Sparkles,
  SlidersHorizontal,
  MapPin,
  Globe,
  Phone,
  Star,
  CheckCircle2,
  Bookmark,
  UserPlus,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Building,
} from 'lucide-react';
import { clsx } from 'clsx';
import { IBusinessProfile, IBusinessCategory, ICountry } from '@flowreach/shared';

interface DiscoveryStudioPageProps {
  onNavigate: (path: string) => void;
  onSelectBusiness?: (businessId: string) => void;
}

export const DiscoveryStudioPage: React.FC<DiscoveryStudioPageProps> = ({
  onNavigate,
  onSelectBusiness,
}) => {
  const [naturalQuery, setNaturalQuery] = useState('');
  const [queryKeyword, setQueryKeyword] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('NG');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [radiusMeters, setRadiusMeters] = useState(15000);
  const [providerCode, setProviderCode] = useState('google_places');
  const [enrichOnline, setEnrichOnline] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [categories, setCategories] = useState<IBusinessCategory[]>([]);
  const [countries, setCountries] = useState<ICountry[]>([]);
  const [results, setResults] = useState<IBusinessProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isInterpreting, setIsInterpreting] = useState(false);
  const [interpretation, setInterpretation] = useState<any>(null);
  const [searchMeta, setSearchMeta] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadMetadata();
    loadSavedLeads();
  }, []);

  const loadMetadata = async () => {
    try {
      const [catRes, countRes] = await Promise.all([
        api.get<IBusinessCategory[]>('/categories'),
        api.get<ICountry[]>('/locations/countries'),
      ]);
      setCategories(catRes || []);
      setCountries(countRes || []);
    } catch (e: any) {
      console.error('Failed to load discovery metadata:', e);
    }
  };

  const loadSavedLeads = async () => {
    try {
      const saved = await api.get<any[]>('/discovery/saved');
      if (Array.isArray(saved)) {
        setSavedIds(new Set(saved.map((s) => s.businessProfileId)));
      }
    } catch {
      // Ignore
    }
  };

  const handleNaturalSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!naturalQuery.trim() && !queryKeyword.trim() && !selectedCategory) {
      setError('Please enter a query or select an industry to search.');
      return;
    }

    setIsSearching(true);
    setError(null);
    setInterpretation(null);

    try {
      const payload: any = {
        naturalQuery: naturalQuery.trim() || undefined,
        queryKeyword: queryKeyword.trim() || undefined,
        countryCode: selectedCountry || undefined,
        cityOrRegion: selectedCity.trim() || undefined,
        categoryCode: selectedCategory || undefined,
        radiusMeters,
        providerCode,
        enrichOnline,
        maxResults: 15,
      };

      const res: any = await api.post('/discovery/search', payload);
      setResults(res.businesses || []);
      setSearchMeta({
        totalFound: res.totalFound,
        executionTimeMs: res.executionTimeMs,
        providerUsed: res.providerUsed,
        costUsd: res.costUsd,
      });
    } catch (err: any) {
      setError(err.message || 'Discovery search failed');
    } finally {
      setIsSearching(false);
    }
  };

  const handleInterpretOnly = async () => {
    if (!naturalQuery.trim()) return;
    setIsInterpreting(true);
    try {
      const parsed: any = await api.post('/discovery/interpret', {
        query: naturalQuery.trim(),
      });
      setInterpretation(parsed);
      if (parsed.countryCode) setSelectedCountry(parsed.countryCode);
      if (parsed.cityOrRegion) setSelectedCity(parsed.cityOrRegion);
      if (parsed.categoryCode) setSelectedCategory(parsed.categoryCode);
      if (parsed.extractedKeyword) setQueryKeyword(parsed.extractedKeyword);
    } catch (err: any) {
      console.warn('Interpretation failed:', err);
    } finally {
      setIsInterpreting(false);
    }
  };

  const handleSaveBusiness = async (businessId: string) => {
    try {
      await api.post(`/discovery/businesses/${businessId}/save`, {
        tags: ['Discovered Lead'],
        notes: 'Discovered via FlowReach AI Studio',
      });
      setSavedIds((prev) => new Set([...prev, businessId]));
    } catch (err: any) {
      alert(`Could not save lead: ${err.message}`);
    }
  };

  const handleConvertToProspect = async (businessId: string) => {
    try {
      await api.post(`/discovery/businesses/${businessId}/convert-prospect`, {
        leadStage: 'new',
        leadScore: 65,
        customNotes: 'Converted to Phase 3 CRM prospect from Discovery Studio',
      });
      alert('Business successfully converted to Phase 3 CRM Prospect!');
    } catch (err: any) {
      alert(`Could not convert to prospect: ${err.message}`);
    }
  };

  const examplePrompts = [
    'Find real estate developers in London, United Kingdom',
    'Find agro-allied companies in Lagos, Nigeria',
    'Find construction firms in Dubai with websites',
    'Find software companies in Toronto, Canada',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-brand-500/10 text-brand-400 rounded-lg">
              <Compass className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              Business Discovery Studio
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Intelligent global business intelligence, SSRF-shielded enrichment, and lead acquisition.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('/discovery/saved')}
            className="px-3 py-1.5 bg-surface-900 hover:bg-surface-800 text-slate-200 text-xs font-semibold rounded-lg border border-slate-800 flex items-center gap-1.5 transition-all"
          >
            <Bookmark className="w-3.5 h-3.5 text-brand-400" />
            Saved Leads ({savedIds.size})
          </button>
          <button
            onClick={() => onNavigate('/discovery/analytics')}
            className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg shadow-sm shadow-brand-600/30 flex items-center gap-1.5 transition-all"
          >
            Analytics & Quota
          </button>
        </div>
      </div>

      {/* Natural Search Bar Card */}
      <div className="p-5 bg-surface-950 border border-slate-800/80 rounded-xl shadow-sm space-y-4">
        <form onSubmit={handleNaturalSearch} className="space-y-3">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Sparkles className="w-4 h-4 text-brand-400" />
            </div>
            <input
              type="text"
              value={naturalQuery}
              onChange={(e) => setNaturalQuery(e.target.value)}
              placeholder="Enter natural query e.g. 'Find commercial real estate agencies in Lagos with websites'..."
              className="w-full pl-10 pr-28 py-3 bg-surface-900 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all"
            />
            <div className="absolute inset-y-0 right-1.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleInterpretOnly}
                disabled={isInterpreting || !naturalQuery.trim()}
                title="AI Interpret Query Parameters"
                className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-white bg-surface-800 hover:bg-surface-700 rounded-lg transition-all disabled:opacity-50"
              >
                {isInterpreting ? 'Parsing...' : 'AI Parse'}
              </button>
              <button
                type="submit"
                disabled={isSearching}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-lg shadow-md shadow-brand-600/30 flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                {isSearching ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
                Discover
              </button>
            </div>
          </div>

          {/* Quick Suggestion Chips */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Suggestions:
            </span>
            {examplePrompts.map((prompt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setNaturalQuery(prompt);
                }}
                className="text-[11px] px-2.5 py-1 bg-surface-900 hover:bg-surface-800 text-slate-300 hover:text-brand-300 rounded-lg border border-slate-800 transition-all"
              >
                {prompt}
              </button>
            ))}
          </div>
        </form>

        {/* AI Interpretation Notification Badge */}
        {interpretation && (
          <div className="p-3 bg-brand-950/40 border border-brand-800/50 rounded-lg text-xs space-y-1">
            <div className="flex items-center gap-2 text-brand-300 font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              AI Natural Language Query Extracted:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-300 pt-1">
              <div>
                <span className="text-slate-400">Keyword:</span>{' '}
                <span className="font-semibold text-white">
                  {interpretation.extractedKeyword}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Industry:</span>{' '}
                <span className="font-semibold text-white">
                  {interpretation.industry || 'Auto-detected'}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Location:</span>{' '}
                <span className="font-semibold text-white">
                  {interpretation.cityOrRegion || interpretation.countryCode || 'Global'}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Confidence:</span>{' '}
                <span className="font-semibold text-emerald-400">
                  {Math.round(interpretation.confidenceScore * 100)}%
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Structured Filter Drawer Toggle */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-xs font-semibold text-slate-400 hover:text-slate-200 flex items-center gap-1.5 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {showAdvanced ? 'Hide Structured Parameters' : 'Show Structured Parameters & Quota Controls'}
          </button>

          <div className="flex items-center gap-4 text-xs text-slate-400">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={enrichOnline}
                onChange={(e) => setEnrichOnline(e.target.checked)}
                className="rounded border-slate-700 bg-surface-900 text-brand-600 focus:ring-brand-500"
              />
              <span>SSRF-Safe Website Enrichment</span>
            </label>
          </div>
        </div>

        {/* Advanced Filters Panel */}
        {showAdvanced && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-surface-900/80 border border-slate-800 rounded-lg">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                Target Country
              </label>
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full px-3 py-2 bg-surface-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500"
              >
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                City / Region
              </label>
              <input
                type="text"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                placeholder="e.g. Lagos, London, Dubai"
                className="w-full px-3 py-2 bg-surface-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                Master Industry Sector
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 bg-surface-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500"
              >
                <option value="">All 20 Industries</option>
                {categories.map((cat) => (
                  <option key={cat.code} value={cat.code}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                Data Provider Adapter
              </label>
              <select
                value={providerCode}
                onChange={(e) => setProviderCode(e.target.value)}
                className="w-full px-3 py-2 bg-surface-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500"
              >
                <option value="google_places">Google Places API (New)</option>
                <option value="openstreetmap">OpenStreetMap (Zero-Cost)</option>
                <option value="mock_provider">Enterprise Mock Provider</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                Search Radius: {(radiusMeters / 1000).toFixed(0)} km
              </label>
              <input
                type="range"
                min="1000"
                max="50000"
                step="1000"
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(parseInt(e.target.value, 10))}
                className="w-full accent-brand-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                Refine Keyword
              </label>
              <input
                type="text"
                value={queryKeyword}
                onChange={(e) => setQueryKeyword(e.target.value)}
                placeholder="e.g. Solar Equipment, Dental Surgeon"
                className="w-full px-3 py-2 bg-surface-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 bg-red-950/40 border border-red-800/80 rounded-xl text-xs text-red-200">
          ⚠️ {error}
        </div>
      )}

      {/* Search Meta Summary */}
      {searchMeta && (
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <div>
            Discovered <span className="font-bold text-white">{searchMeta.totalFound}</span> businesses via{' '}
            <span className="font-semibold text-brand-400">{searchMeta.providerUsed}</span> in{' '}
            <span className="font-semibold text-white">{searchMeta.executionTimeMs}ms</span>
          </div>
          {searchMeta.costUsd > 0 && (
            <div>
              Provider Cost: <span className="font-mono text-emerald-400">${searchMeta.costUsd.toFixed(3)} USD</span>
            </div>
          )}
        </div>
      )}

      {/* Results View */}
      {results.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map((biz) => {
            const isSaved = savedIds.has(biz.id);
            const isConverted = (biz as any).prospects?.length > 0;

            return (
              <div
                key={biz.id}
                className="p-5 bg-surface-950 border border-slate-800/80 hover:border-slate-700 rounded-xl shadow-sm flex flex-col justify-between space-y-4 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-white line-clamp-1">
                        {biz.name}
                      </h3>
                      {biz.legalName && (
                        <p className="text-[11px] text-slate-400 line-clamp-1 italic">
                          {biz.legalName}
                        </p>
                      )}
                    </div>

                    {biz.rating && (
                      <div className="flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded text-amber-400 text-xs font-bold shrink-0">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {biz.rating.toFixed(1)}
                      </div>
                    )}
                  </div>

                  {biz.primaryCategoryCode && (
                    <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-brand-500/10 text-brand-400 border border-brand-500/20">
                      {biz.primaryCategoryCode.replace(/_/g, ' ')}
                    </span>
                  )}

                  {biz.formattedAddress && (
                    <div className="flex items-start gap-1.5 text-xs text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{biz.formattedAddress}</span>
                    </div>
                  )}

                  {biz.website && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <a
                        href={biz.website}
                        target="_blank"
                        rel="noreferrer"
                        className="text-brand-400 hover:underline line-clamp-1 flex items-center gap-1"
                      >
                        {biz.normalizedDomain || biz.website}
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  )}

                  {biz.phoneE164 && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="font-mono">{biz.phoneE164}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      {biz.verificationStatus}
                    </span>
                    {biz.isEnriched && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 font-semibold flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        SSRF Verified
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      if (onSelectBusiness) onSelectBusiness(biz.id);
                      else onNavigate(`/discovery/business/${biz.id}`);
                    }}
                    className="text-xs font-semibold text-slate-400 hover:text-white flex items-center gap-1"
                  >
                    360 Profile <ArrowRight className="w-3 h-3" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleSaveBusiness(biz.id)}
                      disabled={isSaved}
                      className={clsx(
                        'px-2.5 py-1 text-xs font-semibold rounded-lg flex items-center gap-1 transition-all',
                        isSaved
                          ? 'bg-slate-800 text-slate-400 cursor-default'
                          : 'bg-surface-800 hover:bg-surface-700 text-white',
                      )}
                    >
                      <Bookmark className="w-3 h-3" />
                      {isSaved ? 'Saved' : 'Save'}
                    </button>

                    <button
                      onClick={() => handleConvertToProspect(biz.id)}
                      disabled={isConverted}
                      className={clsx(
                        'px-2.5 py-1 text-xs font-bold rounded-lg flex items-center gap-1 transition-all',
                        isConverted
                          ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40 cursor-default'
                          : 'bg-brand-600 hover:bg-brand-500 text-white shadow-sm shadow-brand-600/30',
                      )}
                    >
                      <UserPlus className="w-3 h-3" />
                      {isConverted ? 'In CRM' : 'Prospect'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        !isSearching && (
          <div className="p-12 bg-surface-950 border border-slate-800/80 rounded-xl text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-brand-500/10 text-brand-400 flex items-center justify-center">
              <Compass className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-white">No Discovery Search Executed Yet</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Use natural language or select an industry and country above to discover verified business leads globally.
            </p>
          </div>
        )
      )}
    </div>
  );
};
