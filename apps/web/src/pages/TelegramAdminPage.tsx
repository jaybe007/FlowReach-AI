import React, { useState, useEffect } from 'react';
import {
  Shield,
  Bot,
  Activity,
  BarChart3,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Lock,
  Send,
  MessageSquare,
  Users,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Button } from '../components/common/Button';

interface BotConfig {
  id: string;
  botName: string;
  botUsername: string;
  webhookUrl?: string;
  status: string;
  lastUpdateAt?: string;
  lastError?: string;
}

interface BotHealth {
  botId: string;
  botUsername: string;
  status: string;
  webhookUrl?: string;
  telegramWebhookStatus: {
    url?: string;
    has_custom_certificate?: boolean;
    pending_update_count?: number;
    last_error_date?: number;
    last_error_message?: string;
  };
}

interface TelegramMetrics {
  totalLinkedUsers: number;
  activeLinkedUsers: number;
  totalMessagesProcessed: number;
  totalCommandsExecuted: number;
  discoverySearchesInitiated: number;
  crmLeadsAccessed: number;
  notificationsDelivered: number;
  aiRequestsCount: number;
}

interface TelegramAdminPageProps {
  onNavigate: (path: string) => void;
}

export const TelegramAdminPage: React.FC<TelegramAdminPageProps> = ({
  onNavigate,
}) => {
  const [bot, setBot] = useState<BotConfig | null>(null);
  const [health, setHealth] = useState<BotHealth | null>(null);
  const [metrics, setMetrics] = useState<TelegramMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  // Form State
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [botName, setBotName] = useState('');
  const [botUsername, setBotUsername] = useState('');
  const [botToken, setBotToken] = useState('');
  const [savingBot, setSavingBot] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [botRes, metricsRes]: [any, any] = await Promise.all([
        apiClient.request('/telegram/admin/bots'),
        apiClient.request('/telegram/admin/analytics'),
      ]);
      setBot(botRes);
      setMetrics(metricsRes);

      if (botRes && botRes.id) {
        const healthRes: any = await apiClient.request(
          `/telegram/admin/bots/${botRes.id}/health`,
        );
        setHealth(healthRes);
      }
    } catch (err: any) {
      console.error('Failed to load Telegram admin data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleConfigureBot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!botToken.trim() || !botUsername.trim()) return;
    try {
      setSavingBot(true);
      setErrorMessage('');
      await apiClient.request('/telegram/admin/bots', {
        method: 'POST',
        body: JSON.stringify({
          botName: botName || 'FlowReach AI Bot',
          botUsername: botUsername.replace(/^@/, '').trim(),
          botToken: botToken.trim(),
        }),
      });
      setShowConfigModal(false);
      setBotToken('');
      await fetchAdminData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to connect Telegram Bot');
    } finally {
      setSavingBot(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-400">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-3 text-brand-500" />
        Loading Telegram bot operational parameters and metrics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Shield className="w-6 h-6 text-brand-500" />
              Telegram Bot Management & Health
            </h1>
            <span className="text-[10px] bg-brand-500/10 text-brand-400 font-bold px-2 py-0.5 rounded border border-brand-500/20">
              Enterprise Admin
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Configure official BotFather API credentials, inspect webhook status, and monitor message throughput.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate('/settings/telegram')}
          >
            User Settings
          </Button>
          <Button
            size="sm"
            onClick={() => setShowConfigModal(true)}
            className="flex items-center gap-1.5"
          >
            <Bot className="w-3.5 h-3.5" />
            Connect / Update Bot
          </Button>
        </div>
      </div>

      {/* KPI Stat Cards */}
      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-surface-900/60 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Linked Users</span>
              <Users className="w-4 h-4 text-brand-400" />
            </div>
            <p className="text-2xl font-black text-white mt-2">{metrics.totalLinkedUsers}</p>
            <p className="text-[11px] text-slate-500 mt-1">
              {metrics.activeLinkedUsers} active in last 30d
            </p>
          </div>

          <div className="bg-surface-900/60 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Messages Processed</span>
              <MessageSquare className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-black text-emerald-400 mt-2">
              {metrics.totalMessagesProcessed}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Inbound & outbound</p>
          </div>

          <div className="bg-surface-900/60 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Commands Executed</span>
              <Send className="w-4 h-4 text-purple-400" />
            </div>
            <p className="text-2xl font-black text-purple-400 mt-2">
              {metrics.totalCommandsExecuted}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Slash commands executed</p>
          </div>

          <div className="bg-surface-900/60 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Notifications Sent</span>
              <Activity className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-black text-amber-400 mt-2">
              {metrics.notificationsDelivered}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Delivered to chat</p>
          </div>
        </div>
      )}

      {/* Bot Configuration & Webhook Status Card */}
      {bot && (
        <div className="bg-surface-900/40 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <Bot className="w-4 h-4 text-brand-400" />
                Active Bot Configuration
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Official Telegram Bot instance operating on behalf of this organisation.
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 capitalize">
              {bot.status}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3 bg-surface-950 rounded-lg border border-slate-800/80">
              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                Bot Username
              </span>
              <span className="font-bold text-white text-sm">@{bot.botUsername}</span>
            </div>

            <div className="p-3 bg-surface-950 rounded-lg border border-slate-800/80">
              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                Display Name
              </span>
              <span className="font-bold text-white text-sm">{bot.botName}</span>
            </div>

            <div className="p-3 bg-surface-950 rounded-lg border border-slate-800/80">
              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                Token Security
              </span>
              <span className="font-bold text-emerald-400 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" /> AES-256-GCM Encrypted
              </span>
            </div>
          </div>

          {health && health.telegramWebhookStatus && (
            <div className="p-4 bg-surface-950 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-brand-400" />
                  Official Telegram Webhook Ingress
                </span>
                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-bold">
                  Active
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono break-all">
                {bot.webhookUrl || health.telegramWebhookStatus.url}
              </p>
              <div className="flex gap-4 text-[11px] text-slate-500 pt-1">
                <span>
                  Pending Updates:{' '}
                  <b className="text-white">
                    {health.telegramWebhookStatus.pending_update_count || 0}
                  </b>
                </span>
                {health.telegramWebhookStatus.last_error_message && (
                  <span className="text-red-400">
                    Last Error: {health.telegramWebhookStatus.last_error_message}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Connect Bot Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-surface-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Bot className="w-5 h-5 text-brand-500" />
                Connect Official Telegram Bot
              </h3>
              <button
                onClick={() => setShowConfigModal(false)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                &times;
              </button>
            </div>

            {errorMessage && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-400">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleConfigureBot} className="space-y-4">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Bot Name
                </label>
                <input
                  type="text"
                  placeholder="FlowReach AI Business Assistant"
                  value={botName}
                  onChange={(e) => setBotName(e.target.value)}
                  className="w-full bg-surface-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Bot Username (without @)
                </label>
                <input
                  type="text"
                  placeholder="MyOrg_FlowReach_Bot"
                  value={botUsername}
                  onChange={(e) => setBotUsername(e.target.value)}
                  className="w-full bg-surface-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  BotFather API Token
                </label>
                <input
                  type="password"
                  placeholder="123456789:ABCdefGHIjklMNOpqrSTUvwxYZ"
                  value={botToken}
                  onChange={(e) => setBotToken(e.target.value)}
                  className="w-full bg-surface-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200"
                  required
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Generated via @BotFather in Telegram. Tokens are encrypted using AES-256-GCM.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowConfigModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={savingBot}>
                  {savingBot ? 'Verifying with Telegram...' : 'Save & Register Webhook'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
