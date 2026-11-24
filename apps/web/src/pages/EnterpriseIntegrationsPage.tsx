import React, { useState, useEffect } from 'react';
import {
  Layers,
  Code,
  Webhook,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  Plus,
  Key,
  Shield,
  Trash2,
  ArrowRightLeft,
  Check,
  Play,
  RotateCcw,
  Bot,
  Zap,
  Activity,
  Sliders,
  DollarSign,
  Users,
  MessageSquare,
  Mail,
  ShoppingBag,
  CheckSquare,
  HardDrive,
  Calendar,
  BarChart2,
  Lock,
  Eye,
  AlertTriangle,
} from 'lucide-react';
import {
  INTEGRATION_CATEGORIES,
  ENTERPRISE_PROVIDERS,
  EnterpriseIntegrationAccountDto,
  AiIntegrationSessionDto,
  AiIntegrationAgentActionDto,
  IntegrationGovernancePolicyDto,
  IntegrationApprovalRequestDto,
} from '@flowreach/shared';

export const EnterpriseIntegrationsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'marketplace' | 'connections' | 'sync' | 'assistant' | 'agent_tools' | 'webhooks' | 'developers' | 'governance'
  >('overview');

  // Search & Filter state
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Connected Accounts State
  const [accounts, setAccounts] = useState<EnterpriseIntegrationAccountDto[]>([
    {
      id: 'acc-1',
      organisationId: 'org-demo',
      providerKey: 'hubspot',
      accountIdentifier: 'sales-primary',
      accountDisplayName: 'HubSpot Global CRM',
      authType: 'oauth2',
      status: 'active',
      scopes: ['crm.objects.contacts.read', 'crm.objects.contacts.write', 'crm.objects.deals.read'],
      externalAccountId: 'portal-882190',
      lastValidatedAt: '2026-11-24T10:15:00Z',
      healthStatus: 'healthy',
      latencyMs: 95,
      successRatePercent: 99.8,
      createdAt: '2026-11-20T10:00:00Z',
      updatedAt: '2026-11-24T10:15:00Z',
    },
    {
      id: 'acc-2',
      organisationId: 'org-demo',
      providerKey: 'slack',
      accountIdentifier: 'hq-workspace',
      accountDisplayName: 'FlowReach HQ Slack',
      authType: 'oauth2',
      status: 'active',
      scopes: ['chat:write', 'channels:read'],
      externalAccountId: 'T0881920',
      lastValidatedAt: '2026-11-24T11:00:00Z',
      healthStatus: 'healthy',
      latencyMs: 64,
      successRatePercent: 100.0,
      createdAt: '2026-11-21T12:00:00Z',
      updatedAt: '2026-11-24T11:00:00Z',
    },
    {
      id: 'acc-3',
      organisationId: 'org-demo',
      providerKey: 'salesforce',
      accountIdentifier: 'enterprise-na',
      accountDisplayName: 'Salesforce Enterprise Org',
      authType: 'oauth2_pkce',
      status: 'active',
      scopes: ['api', 'refresh_token', 'offline_access'],
      externalAccountId: '005000000000001AAA',
      lastValidatedAt: '2026-11-24T09:45:00Z',
      healthStatus: 'healthy',
      latencyMs: 142,
      successRatePercent: 99.2,
      createdAt: '2026-11-22T08:30:00Z',
      updatedAt: '2026-11-24T09:45:00Z',
    },
    {
      id: 'acc-4',
      organisationId: 'org-demo',
      providerKey: 'shopify',
      accountIdentifier: 'primary-store',
      accountDisplayName: 'FlowReach Flagship Store',
      authType: 'oauth2',
      status: 'active',
      scopes: ['read_customers', 'read_orders'],
      externalAccountId: 'shop-778899',
      lastValidatedAt: '2026-11-24T08:00:00Z',
      healthStatus: 'healthy',
      latencyMs: 110,
      successRatePercent: 100.0,
      createdAt: '2026-11-23T14:00:00Z',
      updatedAt: '2026-11-24T08:00:00Z',
    },
  ]);

  // Connect Modal State
  const [connectModalProvider, setConnectModalProvider] = useState<any | null>(null);
  const [modalAccountName, setModalAccountName] = useState<string>('');
  const [modalAccountIdentifier, setModalAccountIdentifier] = useState<string>('');
  const [modalApiKey, setModalApiKey] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [connectAlert, setConnectAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Sync state
  const [syncHistory, setSyncHistory] = useState<any[]>([
    { id: 'sync-1', provider: 'hubspot', entity: 'Leads & Contacts', count: 142, status: 'completed', time: '12 mins ago' },
    { id: 'sync-2', provider: 'salesforce', entity: 'Opportunities', count: 28, status: 'completed', time: '45 mins ago' },
    { id: 'sync-3', provider: 'shopify', entity: 'Orders', count: 64, status: 'completed', time: '1 hour ago' },
  ]);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Assistant State
  const [assistantMessages, setAssistantMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Hello! I am your FlowReach AI Integration Assistant. I can guide you through connecting external CRM systems, Shopify storefronts, communication relays, and payment gateways with zero security risk. What system would you like to connect today?',
    },
  ]);
  const [assistantInput, setAssistantInput] = useState<string>('');

  // Governance State
  const [policy, setPolicy] = useState<IntegrationGovernancePolicyDto>({
    id: 'gov-1',
    organisationId: 'org-demo',
    isAllowlistStrict: false,
    allowedProviderKeys: ['salesforce', 'hubspot', 'slack', 'shopify', 'stripe'],
    restrictedScopes: ['admin', 'billing.write'],
    requiresAdminApproval: true,
    maxConnectionsPerOrg: 50,
    autoCredentialRotationDays: 90,
  });

  const [approvalRequests, setApprovalRequests] = useState<IntegrationApprovalRequestDto[]>([
    {
      id: 'req-1',
      organisationId: 'org-demo',
      providerKey: 'jira',
      requestedByUserId: 'eng-lead-01',
      businessJustification: 'Sync onboarding customer tasks directly into Jira Cloud sprint backlog.',
      requestedScopes: ['read:jira-work', 'write:jira-work'],
      status: 'pending',
      createdAt: '2026-11-24T09:00:00Z',
    },
  ]);

  // Agent Tools Actions Log
  const [agentActions, setAgentActions] = useState<AiIntegrationAgentActionDto[]>([
    {
      id: 'act-1',
      organisationId: 'org-demo',
      agentCode: 'sales_agent',
      accountId: 'acc-1',
      providerKey: 'hubspot',
      actionName: 'crm_create_opportunity',
      requestPayload: { dealName: 'Enterprise Cloud Migration', amount: 85000 },
      responsePayload: { dealId: 'deal-998811', status: 'created' },
      executionStatus: 'success',
      durationMs: 145,
      executedAt: '2026-11-24T11:42:00Z',
    },
    {
      id: 'act-2',
      organisationId: 'org-demo',
      agentCode: 'sales_agent',
      accountId: 'acc-2',
      providerKey: 'slack',
      actionName: 'send_slack_alert',
      requestPayload: { channel: '#sales-wins', message: 'Won deal: Acme Corp ($48,000 ARR)' },
      responsePayload: { messageTs: '1732448520.001' },
      executionStatus: 'success',
      durationMs: 82,
      executedAt: '2026-11-24T11:30:00Z',
    },
  ]);

  // Filter providers
  const filteredProviders = ENTERPRISE_PROVIDERS.filter((p) => {
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.key.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleOpenConnect = (provider: any) => {
    setConnectModalProvider(provider);
    setModalAccountName(`${provider.name} Account`);
    setModalAccountIdentifier(`acc-${provider.key}-${Date.now().toString().slice(-4)}`);
    setModalApiKey('');
    setConnectAlert(null);
  };

  const handleExecuteConnect = () => {
    if (!connectModalProvider) return;
    setIsSubmitting(true);
    setTimeout(() => {
      const newAcc: EnterpriseIntegrationAccountDto = {
        id: `acc-${Date.now()}`,
        organisationId: 'org-demo',
        providerKey: connectModalProvider.key,
        accountIdentifier: modalAccountIdentifier || `acc-${connectModalProvider.key}`,
        accountDisplayName: modalAccountName || connectModalProvider.name,
        authType: connectModalProvider.authType,
        status: 'active',
        scopes: connectModalProvider.scopes,
        externalAccountId: `ext-${Date.now().toString().slice(-6)}`,
        lastValidatedAt: new Date().toISOString(),
        healthStatus: 'healthy',
        latencyMs: 98,
        successRatePercent: 100.0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setAccounts((prev) => [newAcc, ...prev]);
      setIsSubmitting(false);
      setConnectAlert({ type: 'success', message: `Connected ${connectModalProvider.name} successfully!` });
      setTimeout(() => setConnectModalProvider(null), 1000);
    }, 600);
  };

  const handleDisconnect = (id: string) => {
    setAccounts((prev) => prev.filter((a) => a.id !== id));
  };

  const handleTriggerSync = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      setSyncHistory((prev) => [
        {
          id: `sync-${Date.now()}`,
          provider: 'salesforce',
          entity: 'Contacts & Accounts',
          count: 52,
          status: 'completed',
          time: 'Just now',
        },
        ...prev,
      ]);
    }, 1200);
  };

  const handleSendAssistant = () => {
    if (!assistantInput.trim()) return;
    const userText = assistantInput;
    setAssistantInput('');
    setAssistantMessages((prev) => [...prev, { role: 'user', text: userText }]);

    setTimeout(() => {
      let reply = `I have received your request regarding: "${userText}". FlowReach AI supports native OAuth 2.0 PKCE, bi-directional sync, and real-time webhook ingestion for enterprise systems. Click on "Marketplace" to initiate connection.`;
      const lower = userText.toLowerCase();
      if (lower.includes('salesforce') || lower.includes('crm')) {
        reply =
          'To connect Salesforce CRM:\n1. Ensure you have administrator rights in Salesforce.\n2. Navigate to the Marketplace tab and select Salesforce.\n3. Click Connect to initiate the OAuth 2.0 PKCE flow. All data will be bi-directionally synchronized with conflict resolution.';
      } else if (lower.includes('shopify') || lower.includes('store')) {
        reply =
          'To connect your Shopify Storefront:\n1. Provide your myshopify.com domain.\n2. FlowReach AI will register orders/create and customers/update webhooks with HMAC-SHA256 signature verification.';
      } else if (lower.includes('secret') || lower.includes('key')) {
        reply =
          '🛡️ Security Notice: Never share secrets or passwords in chat. Enter credentials directly into the encrypted vault modal under the Connections tab.';
      }

      setAssistantMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-brand-500/10 border border-brand-500/20 rounded-xl text-brand-400">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                Enterprise Integration Hub
                <span className="text-xs px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30 font-medium">
                  Phase 17
                </span>
              </h1>
              <p className="text-sm text-slate-400">
                Centralized third-party connectivity, API management, and intelligent automation ecosystem.
              </p>
            </div>
          </div>
        </div>

        {/* Global Hub Telemetry */}
        <div className="flex items-center gap-4">
          <div className="bg-slate-900 border border-slate-800 px-3.5 py-2 rounded-lg text-right">
            <span className="text-xs text-slate-400 block font-medium">Connected Apps</span>
            <span className="text-lg font-bold text-emerald-400">{accounts.length} Active</span>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3.5 py-2 rounded-lg text-right">
            <span className="text-xs text-slate-400 block font-medium">Health Rating</span>
            <span className="text-lg font-bold text-brand-400">99.8%</span>
          </div>
          <button
            onClick={() => setActiveTab('marketplace')}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-all shadow-lg shadow-brand-600/20"
          >
            <Plus className="w-4 h-4" />
            Connect New App
          </button>
        </div>
      </div>

      {/* Primary Navigation Tabs */}
      <div className="flex border-b border-slate-800 space-x-1 overflow-x-auto pb-px">
        {[
          { key: 'overview', label: 'Hub Overview', icon: Activity },
          { key: 'marketplace', label: 'Marketplace', icon: Layers },
          { key: 'connections', label: `Connected Accounts (${accounts.length})`, icon: CheckCircle2 },
          { key: 'sync', label: 'Data Synchronisation', icon: ArrowRightLeft },
          { key: 'assistant', label: 'AI Assistant', icon: Bot },
          { key: 'agent_tools', label: 'AI Agent Actions', icon: Zap },
          { key: 'webhooks', label: 'Webhooks Gateway', icon: Webhook },
          { key: 'developers', label: 'Developer Portal', icon: Code },
          { key: 'governance', label: 'Governance & Usage', icon: Shield },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-all ${
                isActive
                  ? 'border-brand-500 text-brand-400 bg-brand-500/5'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Connected Accounts</span>
              <div className="text-2xl font-bold text-white mt-2">{accounts.length} Systems</div>
              <span className="text-xs text-emerald-400 mt-1 block">4 Providers Online</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Avg Response Latency</span>
              <div className="text-2xl font-bold text-white mt-2">102 ms</div>
              <span className="text-xs text-brand-400 mt-1 block">P95 SLA &lt; 250ms</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sync Success Rate</span>
              <div className="text-2xl font-bold text-emerald-400 mt-2">99.8%</div>
              <span className="text-xs text-slate-400 mt-1 block">Zero dead-letter drops</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Monthly Metered Calls</span>
              <div className="text-2xl font-bold text-white mt-2">124,500</div>
              <span className="text-xs text-brand-400 mt-1 block">24% of Tier Quota</span>
            </div>
          </div>

          {/* Quick Active Connections Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Active Connected Applications
              </h3>
              <button
                onClick={() => setActiveTab('connections')}
                className="text-xs text-brand-400 hover:text-brand-300 font-semibold"
              >
                Manage All Connections &rarr;
              </button>
            </div>
            <div className="divide-y divide-slate-800">
              {accounts.map((acc) => (
                <div key={acc.id} className="p-4 flex items-center justify-between hover:bg-slate-800/40 transition-all">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-white text-xs uppercase">
                      {acc.providerKey.slice(0, 2)}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white">{acc.accountDisplayName}</h4>
                      <p className="text-xs text-slate-400">
                        Identifier: <span className="text-slate-300 font-mono">{acc.accountIdentifier}</span> | Auth: {acc.authType}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <span className="text-xs text-slate-400 block">Latency</span>
                      <span className="text-xs font-semibold text-slate-200">{acc.latencyMs}ms</span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      HEALTHY
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MARKETPLACE */}
      {activeTab === 'marketplace' && (
        <div className="space-y-6">
          {/* Category Filter Pills & Search */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                All Categories ({ENTERPRISE_PROVIDERS.length})
              </button>
              {INTEGRATION_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    selectedCategory === cat.id
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search integrations..."
                className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          {/* Provider Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredProviders.map((provider) => {
              const isConnected = accounts.some((a) => a.providerKey === provider.key);
              return (
                <div
                  key={provider.key}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between hover:border-slate-700 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                        {provider.category}
                      </span>
                      {isConnected ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          CONNECTED
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-400 border border-brand-500/20">
                          AVAILABLE
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-white mb-1.5">{provider.name}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
                      {provider.description}
                    </p>
                  </div>

                  <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500 font-mono">
                      Auth: {provider.authType.replace('_', ' ').toUpperCase()}
                    </span>
                    <button
                      onClick={() => handleOpenConnect(provider)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white transition-all"
                    >
                      {isConnected ? 'Add Another Account' : 'Connect'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: CONNECTED ACCOUNTS */}
      {activeTab === 'connections' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-bold text-white">Configured Third-Party Accounts</h3>
            <span className="text-xs text-slate-400">Multi-account architecture active</span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-white text-sm uppercase">
                    {acc.providerKey.slice(0, 3)}
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white flex items-center gap-2">
                      {acc.accountDisplayName}
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                        HEALTHY
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Account ID: <span className="font-mono text-slate-300">{acc.accountIdentifier}</span> | External Ref:{' '}
                      <span className="font-mono text-slate-300">{acc.externalAccountId || 'N/A'}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Validated: {new Date(acc.lastValidatedAt || acc.createdAt).toLocaleString()} | Latency: {acc.latencyMs}ms
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab('sync')}
                    className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-all flex items-center gap-1.5"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    Sync
                  </button>
                  <button
                    onClick={() => handleDisconnect(acc.id)}
                    className="px-3 py-1.5 rounded-lg border border-red-500/20 text-xs font-semibold text-red-400 hover:bg-red-500/10 transition-all flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Disconnect
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: DATA SYNCHRONISATION */}
      {activeTab === 'sync' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white">Intelligent Data Synchronisation Engine</h3>
              <p className="text-xs text-slate-400 mt-1">
                Bi-directional incremental sync with automated conflict resolution policies and transformation rules.
              </p>
            </div>
            <button
              onClick={handleTriggerSync}
              disabled={isSyncing}
              className="bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Trigger Synchronisation Now'}
            </button>
          </div>

          {/* Sync History Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800">
              <h4 className="text-sm font-bold text-white">Recent Synchronisation Runs</h4>
            </div>
            <div className="divide-y divide-slate-800">
              {syncHistory.map((s) => (
                <div key={s.id} className="p-4 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-emerald-400" />
                    <div>
                      <span className="font-bold text-white uppercase">{s.provider}</span>: {s.entity}
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="text-slate-400">{s.count} records processed</span>
                    <span className="text-slate-500">{s.time}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      SUCCESS
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AI INTEGRATION ASSISTANT */}
      {activeTab === 'assistant' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl flex flex-col h-[600px] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-brand-400" />
              <h3 className="text-sm font-bold text-white">AI Integration Architect Assistant</h3>
            </div>
            <span className="text-xs text-slate-400">Natural language guided setup</span>
          </div>

          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            {assistantMessages.map((m, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-lg bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-300">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`p-3.5 rounded-xl text-xs max-w-xl leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-brand-600 text-white rounded-tr-none'
                      : 'bg-slate-800 border border-slate-700 text-slate-200 rounded-tl-none'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 border-t border-slate-800 bg-slate-900 flex gap-2">
            <input
              type="text"
              value={assistantInput}
              onChange={(e) => setAssistantInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendAssistant()}
              placeholder="Ask how to connect Salesforce, Shopify, or configure scopes..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-xs text-white focus:outline-none focus:border-brand-500"
            />
            <button
              onClick={handleSendAssistant}
              className="bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 rounded-lg text-xs font-semibold"
            >
              Send
            </button>
          </div>
        </div>
      )}

      {/* TAB 6: AI AGENT ACTIONS */}
      {activeTab === 'agent_tools' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
            <h3 className="text-sm font-bold text-white">Integration-Powered AI Agents</h3>
            <p className="text-xs text-slate-400 mt-1">
              Autonomous agents execute permitted actions against connected third-party systems under strict permission guardrails.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Audited Agent Executions</h4>
            </div>
            <div className="divide-y divide-slate-800">
              {agentActions.map((act) => (
                <div key={act.id} className="p-4 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-white uppercase">{act.agentCode}</span> &rarr;{' '}
                    <span className="text-brand-400 font-mono">{act.providerKey}.{act.actionName}</span>
                    <p className="text-[11px] text-slate-500 mt-0.5">Duration: {act.durationMs}ms | Executed: {act.executedAt}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    SUCCESS
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: WEBHOOKS */}
      {activeTab === 'webhooks' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
            <h3 className="text-sm font-bold text-white">Universal Inbound &amp; Outbound Webhooks Gateway</h3>
            <p className="text-xs text-slate-400 mt-1">
              Cryptographically verified payload ingestion with SHA-256 deduplication and SSRF-protected outbound dispatch.
            </p>
            <div className="mt-3 p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300">
              Inbound Endpoint: https://app.flowreach.ai/api/v1/integrations/webhooks/inbound/:provider
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: DEVELOPERS */}
      {activeTab === 'developers' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
            <h3 className="text-sm font-bold text-white">Third-Party Developer &amp; Open API Platform</h3>
            <p className="text-xs text-slate-400 mt-1">
              Register OAuth 2.0 PKCE applications, generate scoped API keys (`fr_live_...`), and submit marketplace extensions.
            </p>
          </div>
        </div>
      )}

      {/* TAB 9: GOVERNANCE & USAGE */}
      {activeTab === 'governance' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-3">
            <h3 className="text-sm font-bold text-white">Enterprise Integration Governance &amp; Security Policy</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <span className="text-slate-400 block font-semibold">Strict Allowlist Mode</span>
                <span className="text-emerald-400 font-bold">{policy.isAllowlistStrict ? 'ENFORCED' : 'DISABLED'}</span>
              </div>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <span className="text-slate-400 block font-semibold">Credential Rotation Cycle</span>
                <span className="text-white font-bold">{policy.autoCredentialRotationDays} Days</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Employee App Connection Requests</h4>
            </div>
            <div className="divide-y divide-slate-800">
              {approvalRequests.map((req) => (
                <div key={req.id} className="p-4 flex items-center justify-between text-xs">
                  <div>
                    <h5 className="font-bold text-white uppercase">{req.providerKey} Connection Request</h5>
                    <p className="text-slate-400 mt-0.5">{req.businessJustification}</p>
                    <span className="text-[11px] text-slate-500">Requested by: {req.requestedByUserId}</span>
                  </div>
                  <div className="flex gap-2">
                    <button className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs">
                      Approve
                    </button>
                    <button className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-semibold text-xs">
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CONNECT APPLICATION MODAL */}
      {connectModalProvider && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Connect {connectModalProvider.name}
              </h3>
              <button
                onClick={() => setConnectModalProvider(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {connectAlert && (
              <div
                className={`p-3 rounded-lg text-xs ${
                  connectAlert.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400'
                }`}
              >
                {connectAlert.message}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Account Display Name</label>
                <input
                  type="text"
                  value={modalAccountName}
                  onChange={(e) => setModalAccountName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Account Identifier (Multi-Account)</label>
                <input
                  type="text"
                  value={modalAccountIdentifier}
                  onChange={(e) => setModalAccountIdentifier(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">
                  {connectModalProvider.authType === 'api_key' ? 'API Key / Secret' : 'Access Token / OAuth Secret'}
                </label>
                <input
                  type="password"
                  value={modalApiKey}
                  onChange={(e) => setModalApiKey(e.target.value)}
                  placeholder="vault_sec_..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-500"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Encrypted at rest using AES-256-GCM hardware envelope keys.
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
              <button
                onClick={() => setConnectModalProvider(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteConnect}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold flex items-center gap-2"
              >
                {isSubmitting ? 'Validating...' : 'Authorize & Connect'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
