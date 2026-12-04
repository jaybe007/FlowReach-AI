import React from 'react';
import {
  LayoutDashboard,
  Users,
  Shield,
  Building2,
  UserCheck,
  Compass,
  Bookmark,
  BarChart3,
  Kanban,
  Bot,
  Workflow,
  Sparkles,
  Calendar,
  CopyCheck,
  Briefcase,
  Send,
  MessageSquare,
  Share2,
  DollarSign,
  Activity,
  LifeBuoy,
  BookOpen,
  ShieldAlert,
  RefreshCw,
  Brain,
  PieChart,
  FileText,
  ShieldCheck,
  Cpu,
  TrendingUp,
  CreditCard,
  Tag,
  Landmark,
  Layers,
  Code,
  Webhook,
  Server,
  Megaphone,
  KeyRound,
  LayoutGrid,
} from 'lucide-react';
import { clsx } from 'clsx';
import type { IAuthUser } from '@flowreach/shared';

type NavAccess = 'all' | 'org_admin' | 'finance_admin' | 'super_admin';

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  access?: NavAccess;
}

interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  user?: IAuthUser | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentPath, onNavigate, user }) => {
  const roleSet = new Set((user?.roles || []).map((r) => r.toUpperCase()));
  const isSuperAdmin = Boolean(user?.isSuperAdmin || roleSet.has('SUPER_ADMIN'));
  const isOrgAdmin = isSuperAdmin || roleSet.has('ORG_OWNER') || roleSet.has('ORG_ADMIN');
  const isFinanceAdmin = isOrgAdmin || roleSet.has('FINANCE_ADMIN');

  const filterByAccess = (items: NavItem[]): NavItem[] => {
    if (user === undefined) {
      return items;
    }
    return items.filter((item) => {
      const access = item.access ?? 'all';
      if (access === 'all') return true;
      if (!user) return false;
      if (access === 'super_admin') return isSuperAdmin;
      if (access === 'org_admin') return isOrgAdmin;
      if (access === 'finance_admin') return isFinanceAdmin;
      return true;
    });
  };
  const mainNav = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  ];

  const discoveryNav = [
    { label: 'Discovery Studio', path: '/discovery', icon: Compass },
    { label: 'Saved Leads', path: '/discovery/saved', icon: Bookmark },
    { label: 'Discovery Analytics', path: '/discovery/analytics', icon: BarChart3 },
  ];

  const crmNav = [
    { label: 'Sales Pipelines', path: '/crm/pipelines', icon: Kanban },
    { label: 'Lead Management', path: '/crm/leads', icon: Users },
    { label: 'Follow-ups & Tasks', path: '/crm/tasks', icon: Calendar },
    { label: 'CRM Analytics', path: '/crm/analytics', icon: BarChart3 },
    { label: 'Deduplication', path: '/crm/deduplication', icon: CopyCheck },
  ];

  const telegramNav = filterByAccess([
    { label: 'Telegram Connect', path: '/settings/telegram', icon: Bot, access: 'all' },
    { label: 'Bot Administration', path: '/admin/telegram', icon: Shield, access: 'org_admin' },
  ]);

  const aiNav = [
    { label: 'Enterprise AI (P15)', path: '/intelligence', icon: Brain },
    { label: 'AI Command Centre', path: '/ai/command', icon: Bot },
    { label: 'Specialised Agents', path: '/ai/agents', icon: Sparkles },
    { label: 'Workflow Studio (P21)', path: '/workflows', icon: Workflow },
    { label: 'Visual Designer', path: '/workflows/designer', icon: Sparkles },
    { label: 'AI Workflow Studio', path: '/workflows/ai-studio', icon: Bot },
    { label: 'Execution Monitor', path: '/workflows/executions', icon: Activity },
    { label: 'Approval Inbox', path: '/approvals', icon: Shield },
    { label: 'AI Usage & Analytics', path: '/ai/analytics', icon: BarChart3 },
  ];

  const multichannelNav = [
    { label: 'Unified Inbox', path: '/inbox', icon: MessageSquare },
    { label: 'Outreach Campaigns', path: '/campaigns', icon: Send },
    { label: 'Channel Integrations', path: '/communication/channels', icon: Share2 },
    { label: 'Engagement Analytics', path: '/communication/analytics', icon: BarChart3 },
  ];

  const marketingNav = [
    { label: 'Marketing Command Centre', path: '/marketing', icon: Megaphone },
  ];

  const salesNav = [
    { label: 'Revenue Growth (P16)', path: '/revenue', icon: DollarSign },
    { label: 'Sales Command Centre', path: '/sales/command', icon: LayoutDashboard },
    { label: 'Visual Deal Pipeline', path: '/sales/pipelines', icon: Kanban },
    { label: 'Proposals Studio', path: '/sales/proposals', icon: Briefcase },
    { label: 'Quotations & Pricing', path: '/sales/quotations', icon: DollarSign },
    { label: 'Contracts & E-Sign', path: '/sales/contracts', icon: Shield },
    { label: 'Customer Onboarding', path: '/sales/onboarding', icon: UserCheck },
    { label: 'Revenue Forecasting', path: '/sales/analytics', icon: BarChart3 },
  ];

  const csNav = [
    { label: 'CS Command Centre', path: '/cs/command', icon: Activity },
    { label: 'Customer 360', path: '/cs/customers', icon: Users },
    { label: 'Support & SLAs', path: '/cs/support', icon: LifeBuoy },
    { label: 'Knowledge Base', path: '/cs/knowledge', icon: BookOpen },
    { label: 'Retention & Churn', path: '/cs/retention', icon: ShieldAlert },
    { label: 'Contract Renewals', path: '/cs/renewals', icon: RefreshCw },
  ];

  const analyticsNav = [
    { label: 'Executive 360', path: '/analytics/executive', icon: PieChart },
    { label: 'AI BI Analyst', path: '/analytics/ai-analyst', icon: Brain },
    { label: 'Sales Funnel Analytics', path: '/analytics/sales', icon: BarChart3 },
    { label: 'Attribution & Campaigns', path: '/analytics/marketing', icon: TrendingUp },
    { label: 'Predictive Forecasting', path: '/analytics/forecasting', icon: Activity },
    { label: 'AI Operations & Cost', path: '/analytics/ai-operations', icon: Cpu },
    { label: 'Report Builder & Export', path: '/analytics/reports', icon: FileText },
    { label: 'Data Quality Observability', path: '/analytics/data-quality', icon: ShieldCheck },
  ];

  const billingNav = filterByAccess([
    { label: 'Self-Service Portal', path: '/portal', icon: LayoutGrid, access: 'all' },
    { label: 'Billing & Quotas', path: '/billing', icon: CreditCard, access: 'finance_admin' },
    { label: 'Plans & Pricing', path: '/pricing', icon: Tag, access: 'all' },
    { label: 'Enterprise Licensing', path: '/licensing', icon: KeyRound, access: 'finance_admin' },
    { label: 'Platform Revenue Admin', path: '/platform-admin', icon: Landmark, access: 'super_admin' },
    { label: 'Commercial Catalogue', path: '/admin/catalogue', icon: Layers, access: 'super_admin' },
    { label: 'Global Tax Governance', path: '/admin/tax', icon: Shield, access: 'super_admin' },
    { label: 'Licensing Governance', path: '/admin/licensing', icon: ShieldCheck, access: 'super_admin' },
    { label: 'SaaS Admin Console', path: '/admin/console', icon: Landmark, access: 'super_admin' },
    { label: 'Revenue Intelligence', path: '/admin/revenue-intelligence', icon: TrendingUp, access: 'super_admin' },
    { label: 'Renewals & Dunning', path: '/admin/collections', icon: RefreshCw, access: 'super_admin' },
    { label: 'Enterprise Contracts', path: '/admin/contracts', icon: Briefcase, access: 'super_admin' },
    { label: 'Compliance & Audit', path: '/admin/compliance-audit', icon: ShieldAlert, access: 'super_admin' },
  ]);

  const securityNav = [
    { label: 'Enterprise Security Center', path: '/security', icon: ShieldCheck },
  ];

  const integrationsNav = [
    { label: 'Integration Directory', path: '/integrations', icon: Layers },
    { label: 'Developer Portal & API', path: '/developers', icon: Code },
    { label: 'Outbound Webhooks', path: '/webhooks', icon: Webhook },
  ];

  const operationsNav = filterByAccess([
    { label: 'DevOps & Operations', path: '/operations', icon: Server, access: 'super_admin' },
  ]);

  const settingsNav = filterByAccess([
    { label: 'Organisation Settings', path: '/settings/organisation', icon: Building2, access: 'org_admin' },
    { label: 'User Management', path: '/settings/users', icon: Users, access: 'org_admin' },
    { label: 'Roles & Permissions', path: '/settings/roles', icon: Shield, access: 'org_admin' },
    { label: 'Profile Settings', path: '/settings/profile', icon: UserCheck, access: 'all' },
  ]);

  const upcomingFeatures: Array<{ label: string; icon: any; phase: string }> = [];

  return (
    <aside className="w-64 bg-surface-950 border-r border-slate-800 flex flex-col h-screen select-none">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-black text-lg shadow-md shadow-brand-600/30">
            F
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-1.5">
              FlowReach <span className="text-brand-500">AI</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-medium">A Cloud Current Product</p>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-slate-500 italic">
          Discover. Connect. Automate. Grow.
        </p>
      </div>

      {/* Nav Menu */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Platform Core
          </div>
          <nav className="space-y-1">
            {mainNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Phase 5: Autonomous AI Agents & Workflows */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>AI & Automation</span>
            <span className="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded border border-brand-500/20 font-bold">
              Active
            </span>
          </div>
          <nav className="space-y-1">
            {aiNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Phase 4: Telegram & Conversational Assistant */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Telegram Assistant</span>
            <span className="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded border border-brand-500/20 font-bold">
              Active
            </span>
          </div>
          <nav className="space-y-1">
            {telegramNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Phase 3: CRM & Sales Pipeline Module */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Sales & CRM</span>
            <span className="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded border border-brand-500/20 font-bold">
              Active
            </span>
          </div>
          <nav className="space-y-1">
            {crmNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Phase 2: Lead Discovery Module */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Lead Discovery</span>
            <span className="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded border border-brand-500/20 font-bold">
              Active
            </span>
          </div>
          <nav className="space-y-1">
            {discoveryNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Multichannel Engagement
          </div>
          <nav className="space-y-1">
            {multichannelNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Phase 20: Enterprise Marketing Automation Platform */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Enterprise Marketing</span>
            <span className="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded border border-brand-500/20 font-bold">
              Phase 20
            </span>
          </div>
          <nav className="space-y-1">
            {marketingNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Phase 7: Sales & Deal Closing Operations */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Sales &amp; Deal Operations</span>
            <span className="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded border border-brand-500/20 font-bold">
              Phase 7
            </span>
          </div>
          <nav className="space-y-1">
            {salesNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Customer Success &amp; Retention
          </div>
          <nav className="space-y-1">
            {csNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Phase 9: Enterprise BI, Advanced Analytics & Decision Intelligence */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Enterprise BI &amp; Analytics</span>
            <span className="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded border border-brand-500/20 font-bold">
              Phase 9
            </span>
          </div>
          <nav className="space-y-1">
            {analyticsNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Phase 10: SaaS Subscription Management, Billing, Licensing & Monetisation */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Billing &amp; Monetisation</span>
            <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/20 font-bold">
              Phase 10
            </span>
          </div>
          <nav className="space-y-1">
            {billingNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Phase 11: Enterprise Security, Compliance & Governance */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Security &amp; Governance</span>
            <span className="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded border border-brand-500/20 font-bold">
              Phase 11
            </span>
          </div>
          <nav className="space-y-1">
            {securityNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Phase 12: Enterprise Integrations, Open API, Developer Portal & Webhooks */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Ecosystem &amp; Open API</span>
            <span className="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded border border-brand-500/20 font-bold">
              Phase 12
            </span>
          </div>
          <nav className="space-y-1">
            {integrationsNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Phase 13: Enterprise Deployment, DevOps & Production Operations */}
        {operationsNav.length > 0 && (
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>DevOps &amp; Operations</span>
              <span className="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded border border-brand-500/20 font-bold">
                Phase 13
              </span>
            </div>
            <nav className="space-y-1">
              {operationsNav.map((item) => {
                const Icon = item.icon;
                const isActive = currentPath.startsWith(item.path);
                return (
                  <button
                    key={item.path}
                    onClick={() => onNavigate(item.path)}
                    className={clsx(
                      'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                      isActive
                        ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Administration
          </div>
          <nav className="space-y-1">
            {settingsNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-all',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-surface-900',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {upcomingFeatures.length > 0 && (
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Upcoming Modules</span>
              <span className="text-[9px] text-brand-400 bg-brand-500/10 px-1.5 py-0.5 rounded border border-brand-500/20">Roadmap</span>
            </div>
            <div className="space-y-1 opacity-60">
              {upcomingFeatures.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between px-3 py-1.5 text-xs text-slate-500 cursor-not-allowed"
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </div>
                    <span className="text-[9px] bg-surface-900 border border-slate-800 text-slate-400 px-1.5 py-0.5 rounded">
                      {item.phase}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Cloud Current Footer */}
      <div className="p-3 border-t border-slate-800/80 text-[10px] text-slate-500 text-center">
        FlowReach AI v1.5 &bull; Autonomous AI &amp; Workflows
      </div>
    </aside>
  );
};
