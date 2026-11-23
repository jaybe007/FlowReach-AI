import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { EmptyState } from '../components/common/EmptyState';
import {
  Users,
  UserPlus,
  Mail,
  Trash2,
  Shield,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface UserManagementPageProps {
  onNavigate: (path: string) => void;
}

export const UserManagementPage: React.FC<UserManagementPageProps> = () => {
  const { activeOrganisationId } = useAuth();
  const [members, setMembers] = useState<any[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRoleId, setInviteRoleId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = async () => {
    if (!activeOrganisationId) return;
    try {
      const [membersData, invitesData, rolesData] = await Promise.all([
        api.get<any[]>(`/organisations/${activeOrganisationId}/members`),
        api.get<any[]>(`/organisations/${activeOrganisationId}/members/invitations`),
        api.get<any[]>('/roles'),
      ]);

      setMembers(membersData);
      setInvitations(invitesData);
      setRoles(rolesData);
      if (rolesData.length > 0 && !inviteRoleId) {
        // Default to Staff or Sales Rep
        const defaultRole = rolesData.find((r) => r.code === 'SALES_REP') || rolesData[0];
        setInviteRoleId(defaultRole.id);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load team data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeOrganisationId]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrganisationId) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await api.post(`/organisations/${activeOrganisationId}/members/invite`, {
        email: inviteEmail,
        roleId: inviteRoleId,
      });

      setSuccessMessage(`Invitation dispatched to ${inviteEmail}`);
      setIsInviteModalOpen(false);
      setInviteEmail('');
      await loadData();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to send invitation');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveMember = async (userId: string, userName: string) => {
    if (!activeOrganisationId) return;
    if (!confirm(`Are you sure you want to remove ${userName} from the organisation?`)) return;

    try {
      await api.delete(`/organisations/${activeOrganisationId}/members/${userId}`);
      setSuccessMessage(`${userName} removed from organisation`);
      await loadData();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to remove member');
    }
  };

  const handleCancelInvite = async (inviteId: string) => {
    if (!activeOrganisationId) return;
    try {
      await api.delete(`/organisations/${activeOrganisationId}/members/invitations/${inviteId}`);
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to cancel invitation');
    }
  };

  if (isLoading) {
    return (
      <div className="py-12 text-center text-slate-400 text-xs">
        Loading team members and permissions...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-brand-500" />
            User & Member Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage your team seats, send invitations, and configure role assignments.
          </p>
        </div>

        <Button size="sm" onClick={() => setIsInviteModalOpen(true)}>
          <UserPlus className="w-3.5 h-3.5 mr-1.5" />
          Invite Team Member
        </Button>
      </div>

      {successMessage && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Active Members Table */}
      <div className="bg-surface-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Active Members ({members.length})</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-950/60 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="px-5 py-3">Member</th>
                <th className="px-5 py-3">Assigned Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Joined Date</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-surface-800/30 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-xs uppercase">
                        {m.user.firstName?.[0] || 'U'}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-200">
                          {m.user.firstName} {m.user.lastName}
                        </div>
                        <div className="text-[11px] text-slate-400">{m.user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="font-medium text-slate-300">
                      {m.roles?.[0]?.name || 'Member'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant={m.status === 'active' ? 'success' : 'neutral'}>
                      {m.status.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-slate-400">
                    {new Date(m.joinedAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => handleRemoveMember(m.userId, `${m.user.firstName} ${m.user.lastName}`)}
                      className="text-slate-500 hover:text-rose-400 p-1 rounded transition-colors"
                      title="Remove Member"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending Invitations Table */}
      <div className="bg-surface-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Pending Invitations ({invitations.length})</h3>
        </div>

        {invitations.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No Pending Invitations"
            description="All invited members have joined the workspace or no invitations are currently open."
            className="p-6"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-950/60 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3">Invitee Email</th>
                  <th className="px-5 py-3">Designated Role</th>
                  <th className="px-5 py-3">Invited By</th>
                  <th className="px-5 py-3">Expires At</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {invitations.map((inv) => (
                  <tr key={inv.id} className="hover:bg-surface-800/30 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-slate-200">
                      {inv.email}
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">
                      {inv.role?.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">
                      {inv.invitedBy?.firstName} {inv.invitedBy?.lastName}
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">
                      {new Date(inv.expiresAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-400 hover:text-rose-300"
                        onClick={() => handleCancelInvite(inv.id)}
                      >
                        Cancel
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invite Modal */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Invite New Team Member"
        description="Dispatches a tokenized invitation email granting access to this workspace."
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <Input
            label="Work Email Address"
            type="email"
            required
            placeholder="colleague@company.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-brand-400" />
              Assign Role
            </label>
            <select
              value={inviteRoleId}
              onChange={(e) => setInviteRoleId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-surface-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-brand-500"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} {r.isSystemRole ? '(Default System)' : '(Custom)'}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsInviteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              <Mail className="w-3.5 h-3.5 mr-1.5" />
              Send Invitation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
