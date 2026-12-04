import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { AuditSecurityCategory } from '@flowreach/shared';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import {
  Users,
  ShieldCheck,
  Building2,
  Clock,
  Sparkles,
  ArrowRight,
  Activity,
  Bot,
  Compass,
} from 'lucide-react';

interface DashboardPageProps {
  onNavigate: (path: string) => void;
}

const AUDIT_FILTER_TABS: Array<{ key: AuditSecurityCategory; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'login', label: 'Logins' },
  { key: 'password', label: 'Passwords' },
  { key: 'invitation', label: 'Invites' },
  { key: 'rbac', label: 'Roles' },
  { key: 'api_key', label: 'API Keys' },
  { key: 'integration', label: 'Integrations' },
  { key: 'admin', label: 'Admin' },
  { key: 'suspicious', label: 'Suspicious' },
];

function getAuditToneClass(action: string): string {
  if (
    action.includes('suspicious') ||
    action.includes('failed') ||
    action.includes('locked') ||
    action.includes('incident')
  ) {
    return 'text-rose-400';
  }
  if (
    action.includes('password') ||
    action.includes('revoked') ||
    action.includes('disconnected') ||
    action.includes('suspended') ||
    action.includes('impersonation') ||
    action.includes('maker_checker') ||
    action.startsWith('admin.')
  ) {
    return 'text-amber-400';
  }
  if (
    action === 'auth.login' ||
    action.includes('connected') ||
    action.includes('created') ||
    action.includes('enabled')
  ) {
    return 'text-emerald-400';
  }
  return 'text-brand-400';
}

function summarizeAuditDetails(details?: Record<string, any>): string | null {
  if (!details || typeof details !== 'object') return null;
  const parts: string[] = [];
  if (details.signal) parts.push(String(details.signal).replace(/_/g, ' '));
  if (details.reason) parts.push(String(details.reason).replace(/_/g, ' '));
  if (details.email) parts.push(String(details.email));
  if (details.roleCode) parts.push(`role: ${details.roleCode}`);
  if (details.keyPrefix) parts.push(`key: ${details.keyPrefix}…`);
  if (details.providerKey) parts.push(`provider: ${details.providerKey}`);
  if (details.saasAdminAction) parts.push(String(details.saasAdminAction));
  return parts.length > 0 ? parts.slice(0, 2).join(' · ') : null;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { user, activeOrganisationId, organisations } = useAuth();
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditCategory, setAuditCategory] = useState<AuditSecurityCategory>('all');
  const [membersCount, setMembersCount] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(true);

  const activeOrg = organisations.find((o) => o.id === activeOrganisationId);

  useEffect(() => {
    const loadMembers = async () => {
      setIsLoading(false);
      try {
        if (activeOrganisationId) {
          const members = await api.get<any[]>(`/organisations/${activeOrganisationId}/members`);
          setMembersCount(members.length);
        }
      } catch (err) {
        // Fallback gracefully
      }
    };

    loadMembers();
  }, [activeOrganisationId]);

  useEffect(() => {
    const loadAuditLogs = async () => {
      try {
        if (activeOrganisationId) {
          const params: Record<string, any> = { limit: 10 };
          if (auditCategory !== 'all') {
            params.category = auditCategory;
          }
          const logs = await api.get<any>('/audit-logs', params);
          setAuditLogs(logs.items || []);
        }
      } catch (err) {
        // Fallback gracefully
      }
    };

    loadAuditLogs();
  }, [activeOrganisationId, auditCategory]);

  return (
    <div className="space-y-8">
      {/* Executive Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {activeOrg ? activeOrg.name : 'Workspace Overview'}
            </h1>
            <Badge variant="success" size="sm">
              Live Workspace
            </Badge>
          </div>
          <p className="text-xs text-slate-400">
            Welcome back, <span className="text-slate-200 font-medium">{user?.firstName}</span>. Manage your team, roles, and automated channels.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate('/settings/users')}
          >
            <Users className="w-3.5 h-3.5 mr-1.5" />
            Invite Members
          </Button>
          <Button
            size="sm"
            onClick={() => onNavigate('/settings/organisation')}
          >
            <Building2 className="w-3.5 h-3.5 mr-1.5" />
            Workspace Settings
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards - Real Data & Clean Placeholders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Team Members */}
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Team Members</span>
            <Users className="w-4 h-4 text-brand-400" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white">{membersCount}</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Active assigned seats</p>
          </div>
        </div>

        {/* Card 2: Tenant Security & RLS */}
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Tenant Isolation</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3">
            <div className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Sovereign & Isolated
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">Row-level security active</p>
          </div>
        </div>

        {/* Card 3: Lead Discovery Pipeline (Roadmap) */}
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl relative overflow-hidden opacity-80">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Leads Discovered</span>
            <Compass className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-slate-400">0</div>
            <div className="inline-block mt-0.5 text-[10px] text-brand-400 bg-brand-500/10 px-1.5 py-0.2 rounded border border-brand-500/20">
              Unlocks in Phase 2
            </div>
          </div>
        </div>

        {/* Card 4: Telegram Connected Bots (Roadmap) */}
        <div className="p-5 bg-surface-900 border border-slate-800 rounded-xl relative overflow-hidden opacity-80">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Active Telegram Bots</span>
            <Bot className="w-4 h-4 text-brand-400" />
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-slate-400">0</div>
            <div className="inline-block mt-0.5 text-[10px] text-brand-400 bg-brand-500/10 px-1.5 py-0.2 rounded border border-brand-500/20">
              Unlocks in Phase 2
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Onboarding Checklist & Recent Audit Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Onboarding Journey */}
        <div className="lg:col-span-2 bg-surface-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-400" />
              Phase 1 Onboarding & Setup Steps
            </h2>
            <span className="text-xs text-slate-400">Foundation Milestone</span>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-lg border border-slate-800 bg-surface-950/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs">
                  ✓
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-200">
                    Organisation Workspace Provisioned
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Sovereign tenant schema initialized for {activeOrg?.name || 'your team'}.
                  </p>
                </div>
              </div>
              <Badge variant="success" size="sm">
                Completed
              </Badge>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-800 bg-surface-950/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-brand-500/10 text-brand-400 flex items-center justify-center font-bold text-xs">
                  2
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-200">
                    Invite Teammates & Assign Roles
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Add colleagues as Managers, Sales Reps, or Organisation Admins.
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigate('/settings/users')}
              >
                Invite
              </Button>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-800 bg-surface-950/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center font-bold text-xs">
                  3
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-300">
                    Telegram Bot & AI Engine Setup
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Connect BotFather tokens and OpenAI agents for autonomous conversations.
                  </p>
                </div>
              </div>
              <span className="text-[10px] text-slate-400 font-medium bg-surface-900 border border-slate-800 px-2 py-1 rounded">
                Coming in Phase 2
              </span>
            </div>
          </div>
        </div>

        {/* Security Audit Feed */}
        <div className="bg-surface-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand-400" />
              Security Audit Trail
            </h2>
            <span className="text-[10px] text-slate-500 font-medium">
              {auditLogs.length} recent
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-4">
            {AUDIT_FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setAuditCategory(tab.key)}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                  auditCategory === tab.key
                    ? 'bg-brand-600/20 text-brand-300 border-brand-500/40'
                    : 'bg-surface-950/60 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {auditLogs.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No Audit Logs Yet"
              description="Security events and user actions will be recorded here in real-time."
              className="p-4"
            />
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {auditLogs.map((log) => {
                const summary = summarizeAuditDetails(log.details);
                return (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-lg bg-surface-950/80 border border-slate-800/80 text-xs"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 gap-2">
                      <span className={`font-semibold truncate ${getAuditToneClass(log.action)}`}>
                        {log.action}
                      </span>
                      <span className="shrink-0">
                        {new Date(log.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">
                      {log.user
                        ? `${log.user.firstName} ${log.user.lastName}`
                        : log.details?.email || 'System Agent'}
                      {log.ipAddress ? ` · ${log.ipAddress}` : ''}
                    </div>
                    {summary && (
                      <div className="text-[10px] text-slate-500 truncate mt-0.5">{summary}</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
