import React, { useState, useEffect } from 'react';
import {
  Send,
  Plus,
  Play,
  Pause,
  Clock,
  CheckCircle,
  AlertTriangle,
  Users,
  BarChart,
  Search,
  ExternalLink,
  Shield,
} from 'lucide-react';

interface CampaignListPageProps {
  onNavigate?: (path: string) => void;
}

export const CampaignListPage: React.FC<CampaignListPageProps> = ({ onNavigate }) => {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [newCampaignName, setNewCampaignName] = useState<string>('');
  const [newCampaignChannel, setNewCampaignChannel] = useState<string>('email');
  const [newCampaignObjective, setNewCampaignObjective] = useState<string>('website_development');
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const activeOrg = localStorage.getItem('activeOrganisationId') || '';

      const res = await fetch('/api/communication/campaigns', {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Tenant-Id': activeOrg,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setCampaigns(data);
      } else {
        setDemoCampaigns();
      }
    } catch {
      setDemoCampaigns();
    } finally {
      setLoading(false);
    }
  };

  const setDemoCampaigns = () => {
    setCampaigns([
      {
        id: 'camp-1',
        name: 'West Africa Health Tech Outreach',
        objective: 'custom_it',
        channels: ['whatsapp', 'email'],
        status: 'active',
        dailySendingLimit: 50,
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
        _count: { campaignLeads: 42 },
        steps: [{}, {}, {}, {}, {}, {}],
      },
      {
        id: 'camp-2',
        name: 'Fintech Infrastructure Scaling Q4',
        objective: 'enterprise_software',
        channels: ['email'],
        status: 'paused',
        dailySendingLimit: 100,
        createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
        _count: { campaignLeads: 85 },
        steps: [{}, {}, {}, {}, {}, {}],
      },
      {
        id: 'camp-3',
        name: 'Hospitality ERP Automation Lead Drive',
        objective: 'business_automation',
        channels: ['email', 'whatsapp'],
        status: 'draft',
        dailySendingLimit: 30,
        createdAt: new Date().toISOString(),
        _count: { campaignLeads: 18 },
        steps: [{}, {}, {}, {}],
      },
    ]);
  };

  const handleCreateCampaign = async () => {
    if (!newCampaignName.trim()) return;

    try {
      const token = localStorage.getItem('token');
      const activeOrg = localStorage.getItem('activeOrganisationId') || '';

      const res = await fetch('/api/communication/campaigns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'X-Tenant-Id': activeOrg,
        },
        body: JSON.stringify({
          name: newCampaignName,
          primaryChannel: newCampaignChannel,
          objective: newCampaignObjective,
          dailyLimit: 50,
        }),
      });

      if (res.ok) {
        const created = await res.json();
        setShowCreateModal(false);
        setNewCampaignName('');
        fetchCampaigns();
        if (onNavigate) {
          onNavigate(`/campaigns/builder/${created.id}`);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLaunch = async (campaignId: string) => {
    try {
      const token = localStorage.getItem('token');
      const activeOrg = localStorage.getItem('activeOrganisationId') || '';

      const res = await fetch(`/api/communication/campaigns/${campaignId}/launch`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Tenant-Id': activeOrg,
        },
      });

      const data = await res.json();
      setActionMessage(data.message || 'Campaign submitted for mandatory human approval.');
      fetchCampaigns();
    } catch (err) {
      console.error(err);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Active
          </span>
        );
      case 'paused':
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Pause className="w-3 h-3" />
            Paused
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
            <Clock className="w-3 h-3" />
            Draft
          </span>
        );
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Send className="w-6 h-6 text-brand-400" />
            Multichannel Outreach Campaigns
          </h1>
          <p className="text-sm text-slate-400">
            Intelligent drip campaigns across Email, WhatsApp Business & Telegram with Human Approval gates
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm transition shadow-lg shadow-brand-600/20"
        >
          <Plus className="w-4 h-4" />
          Create Campaign
        </button>
      </div>

      {/* Human Approval Alert Banner if triggered */}
      {actionMessage && (
        <div className="p-4 rounded-xl bg-brand-950/40 border border-brand-500/30 flex items-center justify-between text-xs text-brand-200">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-brand-400 shrink-0" />
            <span>{actionMessage}</span>
          </div>
          {onNavigate && (
            <button
              onClick={() => onNavigate('/approvals')}
              className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-medium"
            >
              Go to Approval Inbox
            </button>
          )}
        </div>
      )}

      {/* Campaigns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {campaigns.map((camp) => (
          <div
            key={camp.id}
            className="bg-surface-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-700 transition"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                {getStatusBadge(camp.status)}
                <span className="text-[11px] font-mono text-slate-500">
                  Daily Limit: {camp.dailySendingLimit}
                </span>
              </div>

              <div>
                <h3 className="font-bold text-white text-base leading-snug">{camp.name}</h3>
                <p className="text-xs text-slate-400 capitalize mt-0.5">
                  Objective: {camp.objective.replace(/_/g, ' ')}
                </p>
              </div>

              {/* Channels */}
              <div className="flex items-center gap-1.5 pt-1">
                {(camp.channels || ['email']).map((ch: string) => (
                  <span
                    key={ch}
                    className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-slate-800 text-slate-300 border border-slate-700"
                  >
                    {ch}
                  </span>
                ))}
              </div>

              {/* Metrics Card */}
              <div className="grid grid-cols-2 gap-2 bg-slate-950/60 rounded-xl p-3 text-xs border border-slate-800/80">
                <div>
                  <span className="text-[10px] text-slate-500 block">Enrolled Leads</span>
                  <span className="text-sm font-bold text-white">
                    {camp._count?.campaignLeads || 0}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Sequence Steps</span>
                  <span className="text-sm font-bold text-brand-400">
                    {camp.steps?.length || 6} Steps
                  </span>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between">
              {onNavigate && (
                <button
                  onClick={() => onNavigate(`/campaigns/builder/${camp.id}`)}
                  className="text-xs font-semibold text-brand-400 hover:text-brand-300 flex items-center gap-1"
                >
                  Configure Sequence
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}

              {camp.status === 'draft' && (
                <button
                  onClick={() => handleLaunch(camp.id)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition"
                >
                  <Play className="w-3.5 h-3.5" />
                  Launch (Approval Gated)
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Create Campaign */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-surface-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white">Create New Outreach Campaign</h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Campaign Name</label>
                <input
                  type="text"
                  placeholder="e.g. East Africa Enterprise ERP Outreach"
                  value={newCampaignName}
                  onChange={(e) => setNewCampaignName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Primary Channel</label>
                <select
                  value={newCampaignChannel}
                  onChange={(e) => setNewCampaignChannel(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-brand-500"
                >
                  <option value="email">Email (SMTP / Resend)</option>
                  <option value="whatsapp">WhatsApp Business (Meta Cloud API)</option>
                  <option value="telegram">Telegram Direct</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Service Offering / Objective</label>
                <select
                  value={newCampaignObjective}
                  onChange={(e) => setNewCampaignObjective(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-brand-500"
                >
                  <option value="website_development">Website Development & Redesign</option>
                  <option value="web_application">Custom Web Application</option>
                  <option value="mobile_app">Mobile Application Engineering</option>
                  <option value="enterprise_software">Enterprise Software & ERP Solutions</option>
                  <option value="crm_solutions">CRM Implementation</option>
                  <option value="business_automation">Intelligent Business Automation</option>
                  <option value="ai_solutions">AI Agents & LLM Integration</option>
                  <option value="cloud_hosting">Cloud Infrastructure & AWS</option>
                  <option value="custom_it">Custom Technology Advisory</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateCampaign}
                className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold"
              >
                Create & Configure
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
