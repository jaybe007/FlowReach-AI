import React, { useState, useEffect } from 'react';
import {
  Bot,
  Link2,
  Unlink,
  CheckCircle2,
  AlertCircle,
  Clock,
  Bell,
  RefreshCw,
  ExternalLink,
  Shield,
  Send,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Button } from '../components/common/Button';

interface TelegramStatus {
  isLinked: boolean;
  telegramUser?: {
    id: string;
    telegramUserId: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    linkedAt: string;
  } | null;
  preferences: {
    leadAssignments: boolean;
    taskReminders: boolean;
    pipelineChanges: boolean;
    discoveryCompletions: boolean;
    quietHoursEnabled: boolean;
    quietHoursStart: string;
    quietHoursEnd: string;
  };
}

interface TelegramSettingsPageProps {
  onNavigate: (path: string) => void;
}

export const TelegramSettingsPage: React.FC<TelegramSettingsPageProps> = ({
  onNavigate,
}) => {
  const [status, setStatus] = useState<TelegramStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingToken, setGeneratingToken] = useState(false);
  const [linkingToken, setLinkingToken] = useState<any>(null);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const res: any = await apiClient.request('/telegram/user/status');
      setStatus(res);
    } catch (err) {
      console.error('Failed to load Telegram status', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateToken = async () => {
    try {
      setGeneratingToken(true);
      const res: any = await apiClient.request('/telegram/user/linking-token', {
        method: 'POST',
      });
      setLinkingToken(res);
    } catch (err) {
      console.error('Failed to generate linking token', err);
    } finally {
      setGeneratingToken(false);
    }
  };

  const handleUnlink = async () => {
    if (!window.confirm('Are you sure you want to disconnect your Telegram account?')) return;
    try {
      await apiClient.request('/telegram/user/unlink', { method: 'POST' });
      setLinkingToken(null);
      await fetchStatus();
    } catch (err) {
      console.error('Failed to unlink account', err);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!status) return;
    try {
      setSavingPreferences(true);
      await apiClient.request('/telegram/user/preferences', {
        method: 'PATCH',
        body: JSON.stringify(status.preferences),
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save preferences', err);
    } finally {
      setSavingPreferences(false);
    }
  };

  if (loading || !status) {
    return (
      <div className="py-24 text-center text-slate-400">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-3 text-brand-500" />
        Loading Telegram account status and preferences...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Bot className="w-6 h-6 text-brand-500" />
              Telegram Integration & Assistant
            </h1>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                status.isLinked
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              }`}
            >
              {status.isLinked ? 'Connected' : 'Not Linked'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Connect your Telegram account to operate FlowReach AI, manage CRM leads, and receive live alerts.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => onNavigate('/admin/telegram')}
          className="flex items-center gap-1.5"
        >
          <Shield className="w-3.5 h-3.5 text-brand-400" />
          Bot Administration
        </Button>
      </div>

      {/* Account Linking Card */}
      <div className="bg-surface-900/40 border border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
          <Link2 className="w-4 h-4 text-brand-400" />
          Telegram Account Connection
        </h3>

        {status.isLinked && status.telegramUser ? (
          <div className="p-4 bg-surface-950 rounded-xl border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-bold text-white">
                  {status.telegramUser.firstName} {status.telegramUser.lastName || ''}
                </span>
                {status.telegramUser.username && (
                  <span className="text-xs text-brand-400">@{status.telegramUser.username}</span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Telegram User ID: <code>{status.telegramUser.telegramUserId}</code> &bull; Linked on{' '}
                {new Date(status.telegramUser.linkedAt).toLocaleDateString()}
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleUnlink}
              className="text-red-400 hover:text-red-300 border-red-500/30 hover:bg-red-500/10 flex items-center gap-1.5"
            >
              <Unlink className="w-3.5 h-3.5" />
              Disconnect
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-slate-300 leading-relaxed">
              Linking your Telegram account grants you secure access to your organisation's CRM opportunities,
              pipeline analytics, and business discovery engine directly inside Telegram chat.
            </p>

            {linkingToken ? (
              <div className="p-4 bg-surface-950 rounded-xl border border-brand-500/40 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-brand-400">
                  <Clock className="w-4 h-4" />
                  Your linking token is ready (Valid for 5 minutes)
                </div>
                <p className="text-xs text-slate-300">
                  Click the button below to open Telegram and finalize authorization with your bot:
                </p>
                <a
                  href={linkingToken.deepLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-brand-600/30"
                >
                  <Send className="w-4 h-4" />
                  Open in Telegram &rarr;
                </a>
              </div>
            ) : (
              <Button
                onClick={handleGenerateToken}
                disabled={generatingToken}
                className="flex items-center gap-2"
              >
                <Link2 className="w-4 h-4" />
                {generatingToken ? 'Generating Link...' : 'Connect Telegram Account'}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Notification Preferences Form */}
      <form onSubmit={handleSavePreferences} className="bg-surface-900/40 border border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-brand-400" />
              Notification Dispatch Controls
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Select which live business events are pushed directly to your Telegram chat.
            </p>
          </div>
          {savedSuccess && (
            <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved!
            </span>
          )}
        </div>

        <div className="space-y-3">
          {[
            {
              key: 'leadAssignments',
              label: 'Lead Assignments',
              desc: 'Receive instant notifications when new deals or prospect records are assigned to you.',
            },
            {
              key: 'taskReminders',
              label: 'Task Reminders & Overdue Alerts',
              desc: 'Get notified of impending meetings, scheduled calls, and overdue follow-ups.',
            },
            {
              key: 'pipelineChanges',
              label: 'Pipeline Stage Transitions',
              desc: 'Alerts when deals in your sales pipeline advance or change stages.',
            },
            {
              key: 'discoveryCompletions',
              label: 'Discovery Search Completions',
              desc: 'Instant notification when an international business discovery job completes.',
            },
          ].map((item) => (
            <div
              key={item.key}
              className="p-3 bg-surface-950 rounded-lg border border-slate-800/80 flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs font-bold text-white">{item.label}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={(status.preferences as any)[item.key]}
                onChange={(e) =>
                  setStatus({
                    ...status,
                    preferences: {
                      ...status.preferences,
                      [item.key]: e.target.checked,
                    },
                  })
                }
                className="rounded border-slate-700 bg-surface-900 text-brand-600 focus:ring-0"
              />
            </div>
          ))}
        </div>

        {/* Quiet Hours */}
        <div className="pt-3 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-white">Quiet Hours Silencing</p>
              <p className="text-[11px] text-slate-400">
                Suppress non-critical notification sounds during off-hours.
              </p>
            </div>
            <input
              type="checkbox"
              checked={status.preferences.quietHoursEnabled}
              onChange={(e) =>
                setStatus({
                  ...status,
                  preferences: {
                    ...status.preferences,
                    quietHoursEnabled: e.target.checked,
                  },
                })
              }
              className="rounded border-slate-700 bg-surface-900 text-brand-600 focus:ring-0"
            />
          </div>

          {status.preferences.quietHoursEnabled && (
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  value={status.preferences.quietHoursStart || '22:00'}
                  onChange={(e) =>
                    setStatus({
                      ...status,
                      preferences: {
                        ...status.preferences,
                        quietHoursStart: e.target.value,
                      },
                    })
                  }
                  className="w-full bg-surface-950 border border-slate-800 text-xs text-slate-200 rounded-lg p-2"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">
                  End Time
                </label>
                <input
                  type="time"
                  value={status.preferences.quietHoursEnd || '07:00'}
                  onChange={(e) =>
                    setStatus({
                      ...status,
                      preferences: {
                        ...status.preferences,
                        quietHoursEnd: e.target.value,
                      },
                    })
                  }
                  className="w-full bg-surface-950 border border-slate-800 text-xs text-slate-200 rounded-lg p-2"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" size="sm" disabled={savingPreferences}>
            {savingPreferences ? 'Saving...' : 'Save Preferences'}
          </Button>
        </div>
      </form>
    </div>
  );
};
