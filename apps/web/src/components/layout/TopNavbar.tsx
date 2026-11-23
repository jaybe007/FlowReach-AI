import React, { useState } from 'react';
import {
  Building2,
  ChevronDown,
  Bell,
  LogOut,
  UserCheck,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../common/Badge';

interface TopNavbarProps {
  onNavigate: (path: string) => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({ onNavigate }) => {
  const { user, activeOrganisationId, organisations, switchOrganisation, logout } = useAuth();
  const [isOrgDropdownOpen, setIsOrgDropdownOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);

  const activeOrg = organisations.find((o) => o.id === activeOrganisationId);

  return (
    <header className="h-14 border-b border-slate-800 bg-surface-950 px-6 flex items-center justify-between z-20">
      {/* Left: Organisation Selector */}
      <div className="relative">
        <button
          onClick={() => setIsOrgDropdownOpen(!isOrgDropdownOpen)}
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-surface-900 hover:border-slate-700 transition-colors text-xs font-semibold text-slate-200"
        >
          <Building2 className="w-4 h-4 text-brand-400" />
          <span className="max-w-[180px] truncate">
            {activeOrg ? activeOrg.name : 'Select Organisation'}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>

        {isOrgDropdownOpen && (
          <div className="absolute left-0 mt-1.5 w-60 bg-surface-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-30 animate-in fade-in zoom-in-95 duration-100">
            <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
              Workspaces ({organisations.length})
            </div>
            <div className="max-h-48 overflow-y-auto py-1">
              {organisations.map((org) => (
                <button
                  key={org.id}
                  onClick={() => {
                    switchOrganisation(org.id);
                    setIsOrgDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-surface-800 transition-colors ${
                    org.id === activeOrganisationId
                      ? 'text-brand-400 font-semibold bg-surface-800/40'
                      : 'text-slate-300'
                  }`}
                >
                  <span className="truncate">{org.name}</span>
                  {org.id === activeOrganisationId && (
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                  )}
                </button>
              ))}
            </div>
            <div className="border-t border-slate-800 pt-1 mt-1">
              <button
                onClick={() => {
                  setIsOrgDropdownOpen(false);
                  onNavigate('/onboarding');
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-brand-400 hover:bg-surface-800 flex items-center gap-2 font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                Create New Organisation
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right: Actions, Notifications, User Menu */}
      <div className="flex items-center gap-3">
        {/* Verification Alert Banner if unverified */}
        {user && !user.isEmailVerified && (
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs rounded-lg">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Email verification pending</span>
          </div>
        )}

        {/* Notifications Icon */}
        <button
          className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-surface-900 transition-colors relative"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-500" />
        </button>

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
            className="flex items-center gap-2.5 pl-2 pr-1.5 py-1 rounded-lg hover:bg-surface-900 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-xs uppercase shadow">
              {user?.firstName?.[0] || 'U'}
            </div>
            <div className="text-left hidden md:block">
              <div className="text-xs font-semibold text-slate-200">
                {user?.firstName} {user?.lastName}
              </div>
              <div className="text-[10px] text-slate-400 truncate max-w-[120px]">
                {user?.email}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {isUserDropdownOpen && (
            <div className="absolute right-0 mt-1.5 w-52 bg-surface-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-30 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-2 border-b border-slate-800">
                <p className="text-xs font-semibold text-slate-200">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
                {user?.roles?.[0] && (
                  <div className="mt-1">
                    <Badge variant="info" size="sm">
                      {user.roles[0]}
                    </Badge>
                  </div>
                )}
              </div>

              <div className="py-1">
                <button
                  onClick={() => {
                    setIsUserDropdownOpen(false);
                    onNavigate('/settings/profile');
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-300 hover:bg-surface-800 hover:text-white flex items-center gap-2"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Profile Settings
                </button>
              </div>

              <div className="border-t border-slate-800 pt-1">
                <button
                  onClick={() => {
                    setIsUserDropdownOpen(false);
                    logout();
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 font-medium"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
