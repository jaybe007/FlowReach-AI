import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Building2, Save, Globe2, Coins, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface OrganisationSettingsPageProps {
  onNavigate: (path: string) => void;
}

export const OrganisationSettingsPage: React.FC<OrganisationSettingsPageProps> = () => {
  const { activeOrganisationId, refreshUserData } = useAuth();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [countryCode, setCountryCode] = useState('NG');
  const [currency, setCurrency] = useState('USD');
  const [status, setStatus] = useState('active');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrg = async () => {
      if (!activeOrganisationId) return;
      try {
        const data = await api.get<any>(`/organisations/${activeOrganisationId}`);
        setName(data.name);
        setSlug(data.slug);
        setCountryCode(data.countryCode);
        setCurrency(data.currency);
        setStatus(data.status);
      } catch (err: any) {
        setError(err.message || 'Failed to load organisation details');
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrg();
  }, [activeOrganisationId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrganisationId) return;
    setIsSaving(true);
    setError(null);
    setSaveSuccess(false);

    try {
      await api.patch(`/organisations/${activeOrganisationId}`, {
        name,
        countryCode,
        currency,
      });
      setSaveSuccess(true);
      await refreshUserData();
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to save changes');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-12 text-center text-slate-400 text-xs">
        Loading organisation settings...
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <Building2 className="w-6 h-6 text-brand-500" />
          Organisation Settings
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Manage workspace profile, regional preferences, and multi-tenant configurations.
        </p>
      </div>

      {saveSuccess && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Organisation settings updated successfully.</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Workspace Identity */}
        <div className="p-6 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
          <h3 className="text-sm font-semibold text-white">General Information</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Organisation Name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <Input
              label="Workspace Identifier (Slug)"
              disabled
              value={slug}
              helperText="Unique permanent workspace slug for API routing."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5 text-brand-400" />
                Primary Country
              </label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-surface-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-brand-500"
              >
                <option value="NG">Nigeria (NG)</option>
                <option value="GB">United Kingdom (GB)</option>
                <option value="US">United States (US)</option>
                <option value="AU">Australia (AU)</option>
                <option value="CA">Canada (CA)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-brand-400" />
                Primary Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-surface-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-brand-500"
              >
                <option value="USD">USD ($)</option>
                <option value="NGN">NGN (₦)</option>
                <option value="GBP">GBP (£)</option>
                <option value="AUD">AUD ($)</option>
                <option value="CAD">CAD ($)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Security & Tenant Boundary Status */}
        <div className="p-6 bg-surface-900 border border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Sovereign Tenant Boundary
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                All records, workflows, and bots are isolated using tenant-scoped keys.
              </p>
            </div>
            <Badge variant={status === 'active' ? 'success' : 'warning'}>
              {status.toUpperCase()}
            </Badge>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" size="md" isLoading={isSaving}>
            <Save className="w-4 h-4 mr-1.5" />
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
};
