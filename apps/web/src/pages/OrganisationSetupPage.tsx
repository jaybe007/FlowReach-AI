import React, { useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Building2, Globe2, Coins, ArrowRight, AlertCircle } from 'lucide-react';

interface OrganisationSetupPageProps {
  onNavigate: (path: string) => void;
}

export const OrganisationSetupPage: React.FC<OrganisationSetupPageProps> = ({ onNavigate }) => {
  const { refreshUserData } = useAuth();
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('NG');
  const [currency, setCurrency] = useState('USD');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const org = await api.post<any>('/organisations', {
        name,
        countryCode,
        currency,
      });

      localStorage.setItem('flowreach_active_org_id', org.id);
      await refreshUserData();
      onNavigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to initialize workspace');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-surface-950">
      <div className="w-full max-w-lg bg-surface-900 border border-slate-800 rounded-2xl shadow-2xl p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand-600 text-white mb-3 shadow-lg shadow-brand-600/30">
            <Building2 className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Configure New Workspace
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Establish a dedicated multi-tenant organisation with sovereign data isolation.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Organisation / Company Name"
            required
            placeholder="e.g. Apex Global Energy"
            value={name}
            onChange={(e) => setName(e.target.value)}
            helperText="Appears on client communications, invoices, and Telegram bots."
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5 text-brand-400" />
                Primary Country
              </label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-surface-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              >
                <option value="NG">Nigeria (NG)</option>
                <option value="GB">United Kingdom (GB)</option>
                <option value="US">United States (US)</option>
                <option value="AU">Australia (AU)</option>
                <option value="CA">Canada (CA)</option>
                <option value="GH">Ghana (GH)</option>
                <option value="KE">Kenya (KE)</option>
                <option value="ZA">South Africa (ZA)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-brand-400" />
                Billing Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-surface-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              >
                <option value="USD">USD ($)</option>
                <option value="NGN">NGN (₦)</option>
                <option value="GBP">GBP (£)</option>
                <option value="AUD">AUD ($)</option>
                <option value="CAD">CAD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </div>

          <div className="pt-3">
            <Button
              type="submit"
              className="w-full"
              size="lg"
              isLoading={isLoading}
            >
              <span>Initialize Workspace</span>
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
