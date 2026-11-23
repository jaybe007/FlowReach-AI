import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { UserPlus, AlertCircle } from 'lucide-react';

interface RegisterPageProps {
  onNavigate: (path: string) => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onNavigate }) => {
  const { register } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [organisationName, setOrganisationName] = useState('');
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('inviteToken');
    const invitedEmail = params.get('email');
    if (token) setInviteToken(token);
    if (invitedEmail) setEmail(invitedEmail);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await register({
        firstName,
        lastName,
        email,
        password,
        phone: phone || undefined,
        organisationName: inviteToken ? undefined : organisationName,
        inviteToken: inviteToken || undefined,
      });
      onNavigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to create account. Please check your details.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-surface-950 py-12">
      <div className="w-full max-w-lg bg-surface-900 border border-slate-800 rounded-2xl shadow-2xl p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand-600 text-white font-black text-2xl shadow-lg shadow-brand-600/30 mb-3">
            F
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            {inviteToken ? 'Accept Your Workspace Invitation' : 'Create Your Organisation Workspace'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            FlowReach AI — Discover. Connect. Automate. Grow.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="First Name"
              required
              placeholder="e.g. Tunde"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
            <Input
              label="Last Name"
              required
              placeholder="e.g. Adeleke"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>

          <Input
            label="Work Email Address"
            type="email"
            required
            autoComplete="email"
            placeholder="tunde@company.com"
            value={email}
            disabled={!!inviteToken && !!email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Input
            label="Password (min. 8 characters)"
            type="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Input
            label="Phone Number (Optional)"
            type="tel"
            placeholder="+234 803 123 4567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          {!inviteToken && (
            <Input
              label="Company / Organisation Name"
              required
              placeholder="e.g. Acme Solar Solutions"
              value={organisationName}
              onChange={(e) => setOrganisationName(e.target.value)}
              helperText="This establishes your independent multi-tenant workspace."
            />
          )}

          <div className="pt-2">
            <Button
              type="submit"
              className="w-full"
              size="lg"
              isLoading={isLoading}
            >
              <UserPlus className="w-4 h-4 mr-2" />
              {inviteToken ? 'Join Organisation Workspace' : 'Initialize Organisation Account'}
            </Button>
          </div>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-800 text-center">
          <p className="text-xs text-slate-400">
            Already have an account?{' '}
            <button
              onClick={() => onNavigate('/login')}
              className="text-brand-400 hover:text-brand-300 font-semibold"
            >
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
