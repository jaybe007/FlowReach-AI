import React, { useState } from 'react';
import {
  LifeBuoy,
  MessageSquare,
  Ticket,
  Bot,
  BookOpen,
  Clock,
  Star,
  Users,
  ShieldAlert,
  Send,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Search,
  Filter,
  RefreshCw,
  Plus,
  Paperclip,
  TrendingUp,
  Globe,
  Settings,
  Sliders,
  PowerOff,
  Code2,
  Tag,
  ArrowRight,
  Eye,
  Check,
  ChevronRight,
  UserCheck,
  FileText,
  Smartphone,
  Layers,
  Sparkles,
} from 'lucide-react';

export const EnterpriseSupportPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');

  // AI Helpdesk Configuration State
  const [autonomyMode, setAutonomyMode] = useState<'mode_a' | 'mode_b' | 'mode_c'>('mode_b');
  const [responseTone, setResponseTone] = useState<'professional' | 'friendly' | 'technical' | 'concise'>('professional');
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.85);
  const [emergencyShutoff, setEmergencyShutoff] = useState<boolean>(false);
  const [aiAutoEscalateUrgent, setAiAutoEscalateUrgent] = useState<boolean>(true);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Active Ticket Selection for Details Drawer
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>('TICK-8901');
  const [replyMessage, setReplyMessage] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  // Live Chat Widget Simulator State
  const [livechatVisitorMsg, setLivechatVisitorMsg] = useState('');
  const [livechatMessages, setLivechatMessages] = useState<Array<{ sender: string; text: string; time: string }>>([
    { sender: 'visitor', text: 'Hello, our production webhook is throwing timeout errors.', time: '14:20' },
    { sender: 'bot', text: 'Hi there! FlowReach AI Helpdesk is reviewing your webhook configuration. Are you receiving HTTP 504 status codes?', time: '14:20' },
  ]);

  // Mock tickets data
  const tickets = [
    {
      id: 'TICK-8901',
      subject: 'Webhook event delivery timeouts on European relay',
      customer: 'Acme Global Corp',
      tier: 'Tier 1 Enterprise',
      priority: 'urgent',
      status: 'in_progress',
      category: 'technical_support',
      channel: 'livechat',
      assignedAgent: 'Marcus Vance',
      department: 'Tier 2 Technical Support',
      slaMinutesLeft: 38,
      slaBreached: false,
      aiSentiment: 'frustrated',
      aiSuggestedReply: 'Hello Acme team, our engineers verified a transient latency on EU-West cluster. Rerouting traffic now.',
      createdAt: '25 mins ago',
    },
    {
      id: 'TICK-8902',
      subject: 'Inquiry regarding Phase 18 White-Label custom domain SSL provisioning',
      customer: 'Apex Sovereign Wealth',
      tier: 'Strategic Partner',
      priority: 'high',
      status: 'new',
      category: 'account_access',
      channel: 'portal',
      assignedAgent: 'Unassigned',
      department: 'Tier 1 Customer Support',
      slaMinutesLeft: 72,
      slaBreached: false,
      aiSentiment: 'neutral',
      aiSuggestedReply: 'Greetings Apex Team, custom domain SSL certificates provision automatically within 15 minutes of DNS verification.',
      createdAt: '48 mins ago',
    },
    {
      id: 'TICK-8903',
      subject: 'Discrepancy in monthly metered API usage billing invoice #INV-2026-99',
      customer: 'Nexus Logistics UK',
      tier: 'Tier 2 Growth',
      priority: 'medium',
      status: 'escalated',
      category: 'billing_enquiry',
      channel: 'email',
      assignedAgent: 'Sarah Jenkins',
      department: 'Billing & Commercial Operations',
      slaMinutesLeft: 180,
      slaBreached: false,
      aiSentiment: 'negative',
      aiSuggestedReply: 'Dear Nexus team, your invoice breakdown has been forwarded to Billing. Overages reflect automated enrichment queries.',
      createdAt: '2 hours ago',
    },
    {
      id: 'TICK-8904',
      subject: 'Request for Telegram bot multichannel webhook integration sample',
      customer: 'Vanguard Media Group',
      tier: 'Standard',
      priority: 'low',
      status: 'resolved',
      category: 'feature_request',
      channel: 'telegram',
      assignedAgent: 'AI Autonomous Agent',
      department: 'Customer Service & General',
      slaMinutesLeft: 0,
      slaBreached: false,
      aiSentiment: 'positive',
      aiSuggestedReply: 'You can inspect the Telegram webhook documentation and Node.js SDK snippet in article #KB-104.',
      createdAt: '5 hours ago',
    },
  ];

  const departments = [
    { name: 'Customer Service & General Inquiries', code: 'TIER1_GENERAL', agentsOnline: 4, totalAgents: 6, maxConcurrency: 10, openTickets: 12 },
    { name: 'Technical Support & Systems', code: 'TIER2_TECH', agentsOnline: 5, totalAgents: 8, maxConcurrency: 8, openTickets: 9 },
    { name: 'Core Engineering Escalations', code: 'TIER3_ENG', agentsOnline: 2, totalAgents: 3, maxConcurrency: 5, openTickets: 2 },
    { name: 'Billing & Commercial Operations', code: 'BILLING_FIN', agentsOnline: 3, totalAgents: 4, maxConcurrency: 12, openTickets: 4 },
  ];

  const articles = [
    { id: 'KB-101', title: 'Configuring Enterprise SSO & SAML 2.0 Identity Federation', category: 'Security & Auth', views: 1842, helpful: 94, version: 3 },
    { id: 'KB-102', title: 'Troubleshooting Webhook HMAC Signatures & Replay Protection', category: 'API & Integrations', views: 2410, helpful: 98, version: 2 },
    { id: 'KB-103', title: 'Setting Up Custom White-Label CNAME & SSL Termination', category: 'White-Label & Domains', views: 890, helpful: 91, version: 1 },
    { id: 'KB-104', title: 'Telegram and WhatsApp Omnichannel Bot Webhook Architecture', category: 'Channels', views: 1670, helpful: 96, version: 4 },
  ];

  const handleSendLivechatMsg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!livechatVisitorMsg.trim()) return;

    setLivechatMessages((prev) => [
      ...prev,
      { sender: 'visitor', text: livechatVisitorMsg, time: 'Just now' },
      { sender: 'bot', text: 'Thank you for providing the details! Your session is linked to ticket TICK-8901 with high priority.', time: 'Just now' },
    ]);
    setLivechatVisitorMsg('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-800 gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/20 border border-blue-500/30 rounded-xl text-blue-400">
              <LifeBuoy className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                Enterprise Support & AI Helpdesk
                <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-500/20 border border-emerald-500/30 text-emerald-400">
                  Phase 19 Production
                </span>
              </h1>
              <p className="text-sm text-slate-400">
                AI-powered omnichannel customer support, ticket routing, knowledge management, SLA engine & self-service portal
              </p>
            </div>
          </div>
        </div>

        {/* Emergency Shutoff Status Badge */}
        <div className="flex items-center gap-3">
          {emergencyShutoff ? (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-rose-500/20 border border-rose-500/40 rounded-lg text-rose-300 text-xs font-semibold animate-pulse">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              EMERGENCY AI SHUTOFF ACTIVE
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 text-xs font-medium">
              <Bot className="w-4 h-4" />
              AI Autonomy: {autonomyMode.toUpperCase()}
            </div>
          )}

          <button
            onClick={() => setEmergencyShutoff(!emergencyShutoff)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors flex items-center gap-1.5 ${
              emergencyShutoff
                ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-500 text-white'
                : 'bg-rose-950/40 hover:bg-rose-900/60 border-rose-800 text-rose-300'
            }`}
          >
            <PowerOff className="w-3.5 h-3.5" />
            {emergencyShutoff ? 'Resume AI Operations' : 'Emergency AI Shutoff'}
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto gap-1 border-b border-slate-800 my-6 scrollbar-none">
        {[
          { id: 'overview', label: 'Command Centre', icon: LifeBuoy },
          { id: 'tickets', label: 'Support Tickets', icon: Ticket, badge: '4 Active' },
          { id: 'departments', label: 'Departments & Agents', icon: Users },
          { id: 'ai_helpdesk', label: 'AI Helpdesk Engine', icon: Bot },
          { id: 'knowledge_base', label: 'Knowledge Base', icon: BookOpen },
          { id: 'omnichannel', label: 'Omnichannel Inbox', icon: MessageSquare },
          { id: 'livechat_widget', label: 'Live Chat Widget', icon: Sparkles },
          { id: 'csat_metrics', label: 'CSAT & Quality', icon: Star },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all whitespace-nowrap ${
                isActive
                  ? 'border-blue-500 text-blue-400 bg-blue-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
              {tab.badge && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: COMMAND CENTRE OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Top Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs uppercase font-semibold tracking-wider">Total Active Tickets</span>
                <Ticket className="w-5 h-5 text-blue-400" />
              </div>
              <div className="text-3xl font-bold text-white">28</div>
              <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-400 font-medium">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>94.2% within SLA target</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs uppercase font-semibold tracking-wider">Avg First Response</span>
                <Clock className="w-5 h-5 text-amber-400" />
              </div>
              <div className="text-3xl font-bold text-white">12.4m</div>
              <div className="text-xs text-slate-400 mt-2">
                Target: &lt; 15m (Tier 1 Priority)
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs uppercase font-semibold tracking-wider">AI Deflection Rate</span>
                <Bot className="w-5 h-5 text-purple-400" />
              </div>
              <div className="text-3xl font-bold text-white">86.4%</div>
              <div className="flex items-center gap-1.5 mt-2 text-xs text-purple-300 font-medium">
                <span>Self-service & Mode B automation</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs uppercase font-semibold tracking-wider">Customer Satisfaction</span>
                <Star className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="text-3xl font-bold text-white">4.85 / 5.0</div>
              <div className="text-xs text-emerald-400 mt-2 font-medium">
                98.1% positive customer reviews
              </div>
            </div>
          </div>

          {/* Active Workload by Department & Realtime Channel Status */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-400" />
                  Department Workload & Agent Capacity
                </h3>
                <span className="text-xs text-slate-400">14 Agents Online</span>
              </div>
              <div className="space-y-4">
                {departments.map((d) => (
                  <div key={d.code} className="bg-slate-950 border border-slate-800/80 p-4 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <div className="text-sm font-medium text-slate-200">{d.name}</div>
                        <div className="text-xs text-slate-400">
                          {d.agentsOnline} of {d.totalAgents} agents available (Max {d.maxConcurrency} concurrent)
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                          {d.openTickets} tickets
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-blue-500 h-2 rounded-full"
                        style={{ width: `${Math.min(100, (d.openTickets / (d.agentsOnline * d.maxConcurrency)) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h3 className="font-semibold text-white flex items-center gap-2 mb-4">
                <Globe className="w-4 h-4 text-emerald-400" />
                Omnichannel Inbound Feeds
              </h3>
              <div className="space-y-3">
                {[
                  { channel: 'Website Live Chat', count: 14, status: 'Active (Widget Online)', color: 'text-blue-400' },
                  { channel: 'Customer Self-Service Portal', count: 8, status: 'Connected (White-label ready)', color: 'text-emerald-400' },
                  { channel: 'Email Gateway (IMAP/SMTP)', count: 4, status: 'Syncing every 60s', color: 'text-amber-400' },
                  { channel: 'WhatsApp Cloud API', count: 2, status: 'Webhook healthy', color: 'text-green-400' },
                  { channel: 'Telegram Bot Hub', count: 1, status: 'Polling healthy', color: 'text-cyan-400' },
                ].map((feed) => (
                  <div key={feed.channel} className="flex items-center justify-between p-3 bg-slate-950 border border-slate-800 rounded-lg text-sm">
                    <div>
                      <div className="font-medium text-slate-200">{feed.channel}</div>
                      <div className="text-xs text-slate-400">{feed.status}</div>
                    </div>
                    <span className="font-bold text-white text-base">{feed.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SUPPORT TICKETS & DETAILS DRAWER */}
      {activeTab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Ticket Queue (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3 bg-slate-900 p-3 rounded-xl border border-slate-800">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search ticket #, subject, customer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 pl-9 pr-3 py-2 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-sm text-slate-300 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="new">New</option>
                <option value="in_progress">In Progress</option>
                <option value="escalated">Escalated</option>
                <option value="resolved">Resolved</option>
              </select>

              <select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value)}
                className="bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-sm text-slate-300 focus:outline-none"
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            {/* Ticket Card List */}
            <div className="space-y-3">
              {tickets.map((t) => {
                const isSelected = selectedTicketId === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTicketId(t.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-blue-950/20 border-blue-500/50 shadow-lg shadow-blue-500/5'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-400">{t.id}</span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-300 font-medium">{t.customer}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            t.priority === 'urgent'
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                              : t.priority === 'high'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {t.priority}
                        </span>
                        <span className="text-slate-500">{t.createdAt}</span>
                      </div>
                    </div>

                    <h4 className="text-sm font-semibold text-white mb-2">{t.subject}</h4>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Tag className="w-3 h-3 text-slate-500" />
                        {t.category.replace('_', ' ')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-400" />
                        SLA: {t.slaMinutesLeft}m remaining
                      </span>
                      <span className="flex items-center gap-1 text-slate-300">
                        <UserCheck className="w-3 h-3 text-blue-400" />
                        {t.assignedAgent}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ticket Detail Drawer (5 cols) */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col h-[750px]">
            {selectedTicketId ? (
              <>
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div>
                    <div className="text-xs text-blue-400 font-mono font-bold">{selectedTicketId}</div>
                    <h3 className="font-semibold text-white text-base">Webhook event delivery timeouts</h3>
                    <div className="text-xs text-slate-400">Acme Global Corp (Tier 1 Enterprise)</div>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold">
                    In Progress
                  </span>
                </div>

                {/* AI Assist Preview Panel */}
                <div className="my-3 p-3 bg-purple-950/20 border border-purple-500/30 rounded-lg">
                  <div className="flex items-center justify-between text-xs text-purple-300 font-semibold mb-1">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                      AI Helpdesk Recommendation (Confidence: 94%)
                    </span>
                    <button
                      onClick={() =>
                        setReplyMessage(
                          'Hello Acme team, our engineers verified a transient latency on EU-West cluster. Rerouting traffic now.',
                        )
                      }
                      className="text-[11px] text-purple-400 hover:text-purple-200 underline"
                    >
                      Insert Draft
                    </button>
                  </div>
                  <p className="text-xs text-slate-300 italic">
                    "Hello Acme team, our engineers verified a transient latency on EU-West cluster. Rerouting traffic now."
                  </p>
                </div>

                {/* Timeline Transcripts */}
                <div className="flex-1 overflow-y-auto space-y-3 py-2 pr-1 scrollbar-thin">
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg text-xs space-y-1">
                    <div className="flex justify-between font-semibold text-slate-300">
                      <span>Customer Contact (Acme Corp)</span>
                      <span className="text-slate-500">25m ago</span>
                    </div>
                    <p className="text-slate-300">
                      Our production webhook receiver is seeing 30s timeouts on Europe deliveries. Is there an active incident?
                    </p>
                  </div>

                  <div className="bg-blue-950/30 border border-blue-500/30 p-3 rounded-lg text-xs space-y-1">
                    <div className="flex justify-between font-semibold text-blue-300">
                      <span>Agent (Marcus Vance)</span>
                      <span className="text-slate-500">18m ago</span>
                    </div>
                    <p className="text-slate-200">
                      Hi Acme team, investigating network routes on EU-West. Replay queue is holding pending attempts safely.
                    </p>
                  </div>
                </div>

                {/* Reply Form */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isInternalNote}
                        onChange={(e) => setIsInternalNote(e.target.checked)}
                        className="rounded border-slate-700 bg-slate-950 text-blue-600"
                      />
                      <span>Internal Note Only (Hidden from Customer)</span>
                    </label>
                  </div>

                  <div className="relative">
                    <textarea
                      rows={3}
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                      placeholder={isInternalNote ? 'Write internal note for engineering...' : 'Write reply to Acme Global Corp...'}
                      className="w-full bg-slate-950 border border-slate-800 p-3 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500 resize-none"
                    />
                  </div>

                  <div className="flex justify-between items-center">
                    <button className="p-2 text-slate-400 hover:text-slate-200 bg-slate-950 border border-slate-800 rounded-lg text-xs flex items-center gap-1">
                      <Paperclip className="w-3.5 h-3.5" />
                      Attach File
                    </button>
                    <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/20">
                      <Send className="w-3.5 h-3.5" />
                      {isInternalNote ? 'Add Note' : 'Send Reply'}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                Select a ticket to view conversation timeline
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AI HELPDESK & AUTONOMY ENGINE */}
      {activeTab === 'ai_helpdesk' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="font-semibold text-white text-lg mb-1 flex items-center gap-2">
              <Bot className="w-5 h-5 text-blue-400" />
              AI Helpdesk Autonomy Governance & Guardrails
            </h3>
            <p className="text-sm text-slate-400 mb-6">
              Configure how autonomously FlowReach AI responds to incoming customer inquiries across livechat, portal, and emails.
            </p>

            {/* Autonomy Modes Selector */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              {[
                {
                  id: 'mode_a',
                  title: 'Mode A: Human-Assisted',
                  desc: 'AI drafts suggestions, but every single outbound reply requires manual human agent review and approval.',
                  tag: 'Strict Safety',
                },
                {
                  id: 'mode_b',
                  title: 'Mode B: Supervised Automation',
                  desc: 'AI replies automatically only to low-risk whitelisted categories with confidence >= 85%. Complex inquiries draft for human.',
                  tag: 'Recommended',
                },
                {
                  id: 'mode_c',
                  title: 'Mode C: Controlled Autonomy',
                  desc: 'AI handles standard tickets end-to-end within domain safety guardrails. Auto-escalates on negative customer sentiment.',
                  tag: 'High Velocity',
                },
              ].map((mode) => (
                <div
                  key={mode.id}
                  onClick={() => setAutonomyMode(mode.id as any)}
                  className={`p-5 rounded-xl border cursor-pointer transition-all ${
                    autonomyMode === mode.id
                      ? 'bg-blue-950/30 border-blue-500 shadow-md shadow-blue-500/10'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-white text-sm">{mode.title}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        autonomyMode === mode.id
                          ? 'bg-blue-500 text-white'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {mode.tag}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{mode.desc}</p>
                </div>
              ))}
            </div>

            {/* Tone & Parameters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-800">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Default AI Response Tone
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['professional', 'friendly', 'technical', 'concise'] as const).map((tone) => (
                    <button
                      key={tone}
                      onClick={() => setResponseTone(tone)}
                      className={`px-3 py-2 text-xs font-semibold rounded-lg border capitalize transition-colors ${
                        responseTone === tone
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm font-medium text-slate-300 mb-2">
                  <span>Confidence Threshold for Auto-Reply</span>
                  <span className="font-mono text-blue-400 font-bold">{Math.round(confidenceThreshold * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.70"
                  max="0.99"
                  step="0.01"
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
                <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                  <span>70% (More permissive)</span>
                  <span>99% (Strict verification)</span>
                </div>
              </div>
            </div>

            {/* Hardcoded Guardrails Display */}
            <div className="mt-8 p-4 bg-slate-950 border border-slate-800 rounded-xl">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                Hardcoded Enterprise Safety Invariants
              </h4>
              <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside">
                <li>AI agents are strictly blocked from processing refunds, price discounts, or contractual changes.</li>
                <li>AI agents cannot execute direct credential resets or alter tenant account ownership.</li>
                <li>Any ticket expressing legal, compliance, or billing dispute intent immediately alerts human managers.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: KNOWLEDGE BASE */}
      {activeTab === 'knowledge_base' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white">Enterprise Knowledge Base & Versioning</h3>
              <p className="text-xs text-slate-400">
                Author and manage audited documentation grounding both customer self-service and AI responses
              </p>
            </div>
            <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              New Article
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {articles.map((art) => (
              <div key={art.id} className="bg-slate-900 border border-slate-800 p-5 rounded-xl hover:border-slate-700">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-mono text-blue-400 font-bold">{art.id}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-semibold">
                    Version {art.version}.0
                  </span>
                </div>
                <h4 className="font-semibold text-white text-sm mb-2">{art.title}</h4>
                <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-800/80">
                  <span className="text-slate-400">{art.category}</span>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      {art.views} views
                    </span>
                    <span className="flex items-center gap-1 text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {art.helpful}% helpful
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: LIVE CHAT WIDGET & EMBED SIMULATOR */}
      {activeTab === 'livechat_widget' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Widget Config & Script (6 cols) */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl">
              <h3 className="font-bold text-white text-base mb-1 flex items-center gap-2">
                <Code2 className="w-5 h-5 text-blue-400" />
                Embeddable Website Live Chat Script
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Embed this responsive livechat script on customer-facing portals or landing pages.
              </p>
              <div className="bg-slate-950 p-4 rounded-lg font-mono text-xs text-emerald-400 overflow-x-auto border border-slate-800">
                {`<script
  src="https://cdn.flowreach.ai/widget/v1/livechat.js"
  data-tenant-id="tenant_flowreach_prod"
  data-primary-color="#3B82F6"
  async>
</script>`}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl space-y-4">
              <h4 className="text-sm font-semibold text-white">Live Chat Security & Domains</h4>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Allowed Origin Domains
                </label>
                <input
                  type="text"
                  defaultValue="https://app.acmecorp.com, https://support.acmecorp.com"
                  className="w-full bg-slate-950 border border-slate-800 p-2 rounded-lg text-xs text-slate-200"
                />
              </div>
            </div>
          </div>

          {/* Widget Preview Simulator (6 cols) */}
          <div className="lg:col-span-6 bg-slate-900 border border-slate-800 p-6 rounded-xl flex flex-col h-[550px]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
                <h4 className="font-semibold text-white text-sm">Customer Livechat Widget Preview</h4>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono">
                Session: active
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 py-4 pr-1 scrollbar-thin">
              {livechatMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    m.sender === 'visitor' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[80%] p-3 rounded-xl text-xs ${
                      m.sender === 'visitor'
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 px-1">{m.time}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendLivechatMsg} className="pt-3 border-t border-slate-800 flex gap-2">
              <input
                type="text"
                placeholder="Type a visitor message..."
                value={livechatVisitorMsg}
                onChange={(e) => setLivechatVisitorMsg(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 6: CSAT & QUALITY */}
      {activeTab === 'csat_metrics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl text-center">
              <div className="text-4xl font-extrabold text-emerald-400 mb-2">4.85</div>
              <div className="flex justify-center gap-1 text-amber-400 mb-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-5 h-5 fill-current" />
                ))}
              </div>
              <div className="text-xs text-slate-400 font-medium">Average CSAT (Past 30 Days)</div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl">
              <h4 className="text-sm font-semibold text-white mb-3">Rating Breakdown</h4>
              <div className="space-y-2 text-xs">
                {[
                  { star: '5 Stars', pct: '88%', count: 142 },
                  { star: '4 Stars', pct: '10%', count: 16 },
                  { star: '3 Stars', pct: '1.5%', count: 2 },
                  { star: '1-2 Stars', pct: '0.5%', count: 1 },
                ].map((r) => (
                  <div key={r.star} className="flex items-center gap-2">
                    <span className="w-16 text-slate-400">{r.star}</span>
                    <div className="flex-1 bg-slate-800 rounded-full h-1.5">
                      <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: r.pct }}></div>
                    </div>
                    <span className="w-8 text-right font-medium text-slate-300">{r.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl">
              <h4 className="text-sm font-semibold text-white mb-2">Quality & Complaint Triage</h4>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                0.5% complaint rate recorded. 1 open complaint is currently assigned to Support Management for resolution investigation.
              </p>
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-300">
                Active Investigation: Ticket #TICK-8903 billing dispute.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
