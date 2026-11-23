import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import {
  Bookmark,
  Search,
  MapPin,
  Globe,
  Phone,
  Trash2,
  UserPlus,
  ArrowRight,
  ExternalLink,
  Tag,
  Building,
} from 'lucide-react';
import { ISavedBusiness } from '@flowreach/shared';

interface SavedBusinessesPageProps {
  onNavigate: (path: string) => void;
  onSelectBusiness?: (businessId: string) => void;
}

export const SavedBusinessesPage: React.FC<SavedBusinessesPageProps> = ({
  onNavigate,
  onSelectBusiness,
}) => {
  const [savedBusinesses, setSavedBusinesses] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSaved();
  }, []);

  const loadSaved = async () => {
    setIsLoading(true);
    try {
      const data = await api.get<any[]>('/discovery/saved');
      setSavedBusinesses(data || []);
    } catch (err: any) {
      console.error('Failed to load saved leads:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnsave = async (businessId: string) => {
    if (!window.confirm('Remove this business from your saved leads?')) return;
    try {
      await api.delete(`/discovery/businesses/${businessId}/save`);
      setSavedBusinesses((prev) =>
        prev.filter((item) => item.businessProfileId !== businessId),
      );
    } catch (err: any) {
      alert(`Could not remove lead: ${err.message}`);
    }
  };

  const filtered = savedBusinesses.filter((item) => {
    const biz = item.businessProfile || {};
    const query = searchTerm.toLowerCase();
    return (
      biz.name?.toLowerCase().includes(query) ||
      biz.city?.toLowerCase().includes(query) ||
      biz.primaryCategoryCode?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-brand-500/10 text-brand-400 rounded-lg">
              <Bookmark className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              Saved Business Leads
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Curated roster of prospective leads for your sales development team.
          </p>
        </div>

        <button
          onClick={() => onNavigate('/discovery')}
          className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg shadow-sm shadow-brand-600/30 flex items-center gap-1.5 transition-all self-start sm:self-auto"
        >
          Discover More Leads
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="p-4 bg-surface-950 border border-slate-800/80 rounded-xl">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search saved leads by company name, city, or industry..."
            className="w-full pl-9 pr-4 py-2 bg-surface-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
          />
        </div>
      </div>

      {/* Roster Table */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-400">
          <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs">Loading saved business leads...</p>
        </div>
      ) : filtered.length > 0 ? (
        <div className="bg-surface-950 border border-slate-800/80 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-surface-900/80 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Sector</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Saved By</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((item) => {
                  const biz = item.businessProfile || {};
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-surface-900/40 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-bold text-white line-clamp-1">
                          {biz.name}
                        </div>
                        {biz.website && (
                          <a
                            href={biz.website}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-brand-400 hover:underline flex items-center gap-1"
                          >
                            {biz.normalizedDomain || biz.website}
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span className="text-[10px] px-2 py-0.5 rounded bg-surface-900 border border-slate-800 text-slate-300 font-semibold">
                          {biz.primaryCategoryCode?.replace(/_/g, ' ') || 'General'}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-slate-400">
                        {biz.city || 'Global'}, {biz.countryCode}
                      </td>

                      <td className="px-4 py-3 font-mono text-slate-300">
                        {biz.phoneE164 || biz.phoneRaw || '—'}
                      </td>

                      <td className="px-4 py-3 text-slate-400">
                        {item.user ? `${item.user.firstName} ${item.user.lastName}` : 'System'}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              if (onSelectBusiness) onSelectBusiness(biz.id);
                              else onNavigate(`/discovery/business/${biz.id}`);
                            }}
                            className="px-2 py-1 bg-surface-900 hover:bg-surface-800 text-slate-300 hover:text-white rounded text-[11px] font-semibold border border-slate-800"
                          >
                            Profile
                          </button>
                          <button
                            onClick={() => handleUnsave(biz.id)}
                            title="Remove lead"
                            className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="p-12 bg-surface-950 border border-slate-800/80 rounded-xl text-center space-y-3">
          <Bookmark className="w-8 h-8 text-slate-600 mx-auto" />
          <h3 className="text-sm font-bold text-white">No Saved Leads Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Discover businesses in the Discovery Studio and click "Save to Leads" to build your target roster.
          </p>
        </div>
      )}
    </div>
  );
};
