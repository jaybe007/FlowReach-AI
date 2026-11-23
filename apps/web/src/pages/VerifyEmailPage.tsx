import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';

interface VerifyEmailPageProps {
  onNavigate: (path: string) => void;
}

export const VerifyEmailPage: React.FC<VerifyEmailPageProps> = ({ onNavigate }) => {
  const [token, setToken] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const verifyToken = async (tokenToVerify: string) => {
    setStatus('loading');
    try {
      await api.post('/auth/verify-email', { token: tokenToVerify });
      setStatus('success');
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err.message || 'Verification link is invalid or expired.');
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get('token');
    if (tokenParam) {
      setToken(tokenParam);
      verifyToken(tokenParam);
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-surface-950">
      <div className="w-full max-w-md bg-surface-900 border border-slate-800 rounded-2xl shadow-2xl p-8 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-surface-800 text-brand-400 mb-4 border border-slate-700">
          <ShieldCheck className="w-6 h-6" />
        </div>

        <h2 className="text-xl font-bold text-white">Email Verification</h2>
        <p className="text-xs text-slate-400 mt-1 mb-6">
          FlowReach AI Account Security & Activation
        </p>

        {status === 'loading' && (
          <div className="py-8 space-y-3">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-300">Verifying your email token...</p>
          </div>
        )}

        {status === 'success' && (
          <div className="py-4 space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-sm font-semibold text-white">Email Address Verified!</h3>
            <p className="text-xs text-slate-300">
              Your account has been verified and fully activated. You now have unrestricted access to your workspace.
            </p>
            <Button
              className="w-full mt-4"
              size="md"
              onClick={() => onNavigate('/dashboard')}
            >
              Continue to Dashboard
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="py-4 space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-rose-500/10 text-rose-400 mx-auto">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h3 className="text-sm font-semibold text-rose-400">Verification Failed</h3>
            <p className="text-xs text-slate-300">{errorMessage}</p>
            <Button
              variant="outline"
              className="w-full mt-4"
              size="md"
              onClick={() => onNavigate('/login')}
            >
              Back to Login
            </Button>
          </div>
        )}

        {status === 'idle' && (
          <div className="space-y-4 text-left">
            <Input
              label="Verification Token"
              placeholder="Paste token from email"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <Button
              className="w-full"
              onClick={() => verifyToken(token)}
              disabled={!token.trim()}
            >
              Verify Token
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
