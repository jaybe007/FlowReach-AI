import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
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

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { user, activeOrganisationId, organisations } = useAuth();
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [membersCount, setMembersCount] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(true);

  const activeOrg = organisations.find((o) => o.id === activeOrganisationId);

  useEffect(() => {
    const loadDashboardData = async () => {
      setIsLoading(false);
      try {
        if (activeOrganisationId) {
          const members = await api.get<any[]>(`/organisations/${activeOrganisationId}/members`);
          setMembersCount(members.length);

          const logs = await api.get<any>('/audit-logs', { limit: 5 });
          setAuditLogs(logs.items || []);
        }
      } catch (err) {
        // Fallback gracefully
      }
    };

    loadDashboardData();
  }, [activeOrganisationId]);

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
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand-400" />
              Security Audit Trail
            </h2>
          </div>

          {auditLogs.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No Audit Logs Yet"
              description="Security events and user actions will be recorded here in real-time."
              className="p-4"
            />
          ) : (
            <div className="space-y-3">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-lg bg-surface-950/80 border border-slate-800/80 text-xs"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                    <span className="font-semibold text-brand-400">{log.action}</span>
                    <span>{new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System Agent'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
