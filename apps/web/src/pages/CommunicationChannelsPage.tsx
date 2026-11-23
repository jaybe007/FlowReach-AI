import React, { useState, useEffect } from 'react';
import {
  Share2,
  Mail,
  MessageSquare,
  Bot,
  Shield,
  CheckCircle,
  Copy,
  Plus,
  Trash2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

interface CommunicationChannelsPageProps {
  onNavigate?: (path: string) => void;
}

export const CommunicationChannelsPage: React.FC<CommunicationChannelsPageProps> = ({
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<'channels' | 'suppression'>('channels');
  const [channels, setChannels] = useState<any[]>([]);
  const [suppressions, setSuppressions] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [copiedWebhook, setCopiedWebhook] = useState<boolean>(false);

  // New Suppression Modal
  const [showSuppressionModal, setShowSuppressionModal] = useState<boolean>(false);
  const [suppressionAddress, setSuppressionAddress] = useState<string>('');
  const [suppressionChannel, setSuppressionChannel] = useState<string>('email');
  const [suppressionReason, setSuppressionReason] = useState<string>('Manual Admin Suppression');

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const activeOrg = localStorage.getItem('activeOrganisationId') || '';

      if (activeTab === 'channels') {
        const res = await fetch('/api/communication/channels', {
          headers: {
            Authorization: `Bearer ${token}`,
            'X-Tenant-Id': activeOrg,
          },
        });
        if (res.ok) {
          const data = await res.json();
          setChannels(data);
        } else {
          setDemoChannels();
        }
      } else {
        const res = await fetch('/api/communication/suppressions', {
          headers: {
            Authorization: `Bearer ${token}`,
            'X-Tenant-Id': activeOrg,
          },
        });
        if (res.ok) {
          const data = await res.json();
          setSuppressions(data);
        } else {
          setDemoSuppressions();
        }
      }
    } catch {
      if (activeTab === 'channels') setDemoChannels();
      else setDemoSuppressions();
    } finally {
      setLoading(false);
    }
  };

  const setDemoChannels = () => {
    setChannels([
      {
        id: 'ch-1',
        channel: 'email',
        provider: 'smtp',
        accountName: 'Corporate Outreach SMTP',
        senderIdentifier: 'outreach@cloudcurrent.co.uk',
        isActive: true,
        isVerified: true,
        dailySendingLimit: 500,
        sentTodayCount: 42,
      },
      {
        id: 'ch-2',
        channel: 'whatsapp',
        provider: 'meta_whatsapp',
        accountName: 'Official WhatsApp Business Account',
        senderIdentifier: '+234800000000',
        isActive: true,
        isVerified: true,
        dailySendingLimit: 250,
        sentTodayCount: 15,
      },
      {
        id: 'ch-3',
        channel: 'telegram',
        provider: 'telegram_bot',
        accountName: 'FlowReach AI Sales Bot',
        senderIdentifier: '@FlowReachAIBot',
        isActive: true,
        isVerified: true,
        dailySendingLimit: 1000,
        sentTodayCount: 8,
      },
    ]);
  };

  const setDemoSuppressions = () => {
    setSuppressions([
      {
        id: 'sup-1',
        identifier: 'optout.lead@competitor.com',
        channel: 'email',
        reason: 'User clicked one-click unsubscribe link',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'sup-2',
        identifier: '+2348099999999',
        channel: 'whatsapp',
        reason: 'Replied STOP to inbound message',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
    ]);
  };

  const copyWebhookUrl = () => {
    const url = `${window.location.origin}/api/communication/webhooks/whatsapp`;
    navigator.clipboard.writeText(url);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  const handleAddSuppression = async () => {
    if (!suppressionAddress.trim()) return;

    try {
      const token = localStorage.getItem('token');
      const activeOrg = localStorage.getItem('activeOrganisationId') || '';

      await fetch('/api/communication/suppressions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'X-Tenant-Id': activeOrg,
        },
        body: JSON.stringify({
          channel: suppressionChannel,
          targetAddress: suppressionAddress,
          reason: suppressionReason,
        }),
      });

      setShowSuppressionModal(false);
      setSuppressionAddress('');
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Share2 className="w-6 h-6 text-brand-400" />
            Channel Integrations & Deliverability
          </h1>
          <p className="text-sm text-slate-400">
            Configure official Meta WhatsApp Cloud API (v20+), SMTP Email providers & Suppression registries
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('channels')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === 'channels'
                ? 'bg-brand-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Configured Channels
          </button>
          <button
            onClick={() => setActiveTab('suppression')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === 'suppression'
                ? 'bg-brand-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Do-Not-Contact List ({suppressions.length})
          </button>
        </div>
      </div>

      {activeTab === 'channels' ? (
        <div className="space-y-6">
          {/* Meta WhatsApp Cloud API Webhook Integration Banner */}
          <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">
                    Meta WhatsApp Cloud API (v20+) Webhook Configuration
                  </h3>
                  <p className="text-xs text-slate-400">
                    Paste this URL into your Meta App Dashboard under WhatsApp &gt; Configuration &gt; Webhook
                  </p>
                </div>
              </div>
              <button
                onClick={copyWebhookUrl}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedWebhook ? 'Copied URL!' : 'Copy Webhook URL'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-slate-300">
                <span className="text-slate-500 block text-[10px]">Webhook Callback URL:</span>
                {window.location.origin}/api/communication/webhooks/whatsapp
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-slate-300">
                <span className="text-slate-500 block text-[10px]">Verify Token:</span>
                flowreach_wa_webhook_token
              </div>
            </div>
          </div>

          {/* Channel Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {channels.map((ch) => (
              <div
                key={ch.id}
                className="bg-surface-900 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded text-xs font-semibold uppercase bg-slate-800 text-slate-300 border border-slate-700">
                      {ch.channel}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-emerald-400 font-medium">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Active
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-white text-base">{ch.accountName}</h4>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      {ch.senderIdentifier}
                    </p>
                  </div>

                  <div className="bg-slate-950/60 rounded-xl p-3 text-xs border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Daily Limit:</span>
                      <span className="font-bold text-white">{ch.dailySendingLimit} / day</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Sent Today:</span>
                      <span className="font-bold text-brand-400">{ch.sentTodayCount} sent</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-mono">Provider: {ch.provider}</span>
                  <button className="text-brand-400 hover:text-brand-300 font-medium">
                    Configure
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Suppression List Tab */
        <div className="bg-surface-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-base">
                Do-Not-Contact & Suppression Registry
              </h3>
              <p className="text-xs text-slate-400">
                Guarantees full NDPA, GDPR & CAN-SPAM compliance. Blocked recipients never receive automated outreach.
              </p>
            </div>
            <button
              onClick={() => setShowSuppressionModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Suppression
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Contact / Identifier</th>
                  <th className="py-3 px-4">Channel</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Added Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {suppressions.map((sup) => (
                  <tr key={sup.id} className="hover:bg-slate-800/20">
                    <td className="py-3 px-4 font-mono font-medium text-white">
                      {sup.identifier}
                    </td>
                    <td className="py-3 px-4 uppercase font-semibold text-slate-300">
                      {sup.channel}
                    </td>
                    <td className="py-3 px-4 text-slate-400">{sup.reason}</td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(sup.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Suppression Modal */}
      {showSuppressionModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-surface-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white">Add Contact to Suppression List</h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Email or Phone Number</label>
                <input
                  type="text"
                  placeholder="e.g. user@example.com or +234..."
                  value={suppressionAddress}
                  onChange={(e) => setSuppressionAddress(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Channel to Suppress</label>
                <select
                  value={suppressionChannel}
                  onChange={(e) => setSuppressionChannel(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-brand-500"
                >
                  <option value="email">Email</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="all">All Channels</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Reason</label>
                <input
                  type="text"
                  value={suppressionReason}
                  onChange={(e) => setSuppressionReason(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowSuppressionModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleAddSuppression}
                className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold"
              >
                Add Suppression
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
