import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Shield, Plus, Check, CheckCircle2, AlertCircle } from 'lucide-react';

interface RoleManagementPageProps {
  onNavigate: (path: string) => void;
}

export const RoleManagementPage: React.FC<RoleManagementPageProps> = () => {
  const { activeOrganisationId } = useAuth();
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [selectedRole, setSelectedRole] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleCode, setNewRoleCode] = useState('');
  const [newRoleDescription, setNewRoleDescription] = useState('');
  const [selectedPermissionCodes, setSelectedPermissionCodes] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [rolesData, permsData] = await Promise.all([
        api.get<any[]>('/roles'),
        api.get<any[]>('/roles/permissions'),
      ]);
      setRoles(rolesData);
      setPermissions(permsData);
      if (rolesData.length > 0) {
        setSelectedRole(rolesData[0]);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load roles and permissions');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeOrganisationId]);

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const updatedRoles = await api.post<any[]>('/roles', {
        name: newRoleName,
        code: newRoleCode,
        description: newRoleDescription || undefined,
        permissionCodes: selectedPermissionCodes,
      });

      setRoles(updatedRoles);
      setIsCreateModalOpen(false);
      setNewRoleName('');
      setNewRoleCode('');
      setNewRoleDescription('');
      setSelectedPermissionCodes([]);
      setSuccessMessage('Custom role created successfully');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create role');
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePermission = (code: string) => {
    if (selectedPermissionCodes.includes(code)) {
      setSelectedPermissionCodes(selectedPermissionCodes.filter((c) => c !== code));
    } else {
      setSelectedPermissionCodes([...selectedPermissionCodes, code]);
    }
  };

  if (isLoading) {
    return (
      <div className="py-12 text-center text-slate-400 text-xs">
        Loading role-based access matrix...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Shield className="w-6 h-6 text-brand-500" />
            Roles & Permissions Matrix
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Backend-enforced hierarchical RBAC controls ensuring strict privilege boundaries.
          </p>
        </div>

        <Button size="sm" onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Create Custom Role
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

      {/* Two Column Layout: Roles List vs Permission Details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Roles Roster */}
        <div className="bg-surface-900 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Available Roles ({roles.length})
          </div>
          <div className="space-y-1">
            {roles.map((r) => {
              const isSelected = selectedRole?.id === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedRole(r)}
                  className={`w-full text-left p-3 rounded-lg border transition-all text-xs ${
                    isSelected
                      ? 'border-brand-500 bg-brand-500/10 text-white font-semibold'
                      : 'border-slate-800/80 bg-surface-950/40 text-slate-300 hover:border-slate-700 hover:bg-surface-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-slate-100">{r.name}</span>
                    <Badge variant={r.isSystemRole ? 'info' : 'warning'} size="sm">
                      {r.isSystemRole ? 'System' : 'Custom'}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{r.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Role Permissions Matrix */}
        <div className="md:col-span-2 bg-surface-900 border border-slate-800 rounded-xl p-6">
          {selectedRole ? (
            <div>
              <div className="flex items-start justify-between pb-4 border-b border-slate-800 mb-6">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    {selectedRole.name}
                    <code className="text-[11px] bg-surface-950 px-2 py-0.5 rounded border border-slate-800 text-brand-400 font-mono">
                      {selectedRole.code}
                    </code>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">{selectedRole.description}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-slate-300">
                    {selectedRole.permissions?.length || 0} Permissions Granted
                  </span>
                </div>
              </div>

              {/* Permissions list grouped by category */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {permissions.map((perm) => {
                    const isGranted = selectedRole.permissions?.some(
                      (rp: any) => rp.code === perm.code,
                    );
                    return (
                      <div
                        key={perm.id}
                        className={`p-3 rounded-lg border text-xs flex items-start gap-2.5 transition-colors ${
                          isGranted
                            ? 'bg-surface-950 border-slate-700/80 text-slate-200'
                            : 'bg-surface-950/30 border-slate-850 text-slate-500 opacity-60'
                        }`}
                      >
                        <div
                          className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 text-[10px] ${
                            isGranted
                              ? 'bg-brand-600 text-white font-bold'
                              : 'border border-slate-700 text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </div>
                        <div>
                          <div className="font-semibold text-slate-200 font-mono text-[11px]">
                            {perm.code}
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">{perm.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-xs">
              Select a role on the left to inspect its permissions.
            </div>
          )}
        </div>
      </div>

      {/* Create Custom Role Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Custom Workspace Role"
        description="Configure a tailor-made role with specific granular permission grants."
        maxWidth="lg"
      >
        <form onSubmit={handleCreateRole} className="space-y-4">
          <Input
            label="Role Name"
            required
            placeholder="e.g. Inbound Sales Lead"
            value={newRoleName}
            onChange={(e) => {
              setNewRoleName(e.target.value);
              setNewRoleCode(e.target.value.toUpperCase().replace(/\s+/g, '_'));
            }}
          />

          <Input
            label="Role Code (Uppercase)"
            required
            placeholder="e.g. INBOUND_SALES_LEAD"
            value={newRoleCode}
            onChange={(e) => setNewRoleCode(e.target.value.toUpperCase())}
          />

          <Input
            label="Description (Optional)"
            placeholder="Brief explanation of responsibilities"
            value={newRoleDescription}
            onChange={(e) => setNewRoleDescription(e.target.value)}
          />

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Select Permissions ({selectedPermissionCodes.length} selected)
            </label>
            <div className="max-h-56 overflow-y-auto space-y-1.5 p-2 bg-surface-950 border border-slate-800 rounded-lg">
              {permissions.map((perm) => {
                const isSelected = selectedPermissionCodes.includes(perm.code);
                return (
                  <label
                    key={perm.id}
                    className="flex items-center gap-2.5 p-1.5 hover:bg-surface-900 rounded cursor-pointer text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => togglePermission(perm.code)}
                      className="rounded bg-surface-900 border-slate-700 text-brand-600 focus:ring-brand-500"
                    />
                    <div>
                      <span className="font-mono text-slate-200 text-[11px] font-semibold">
                        {perm.code}
                      </span>
                      <span className="text-slate-400 text-[10px] ml-2">
                        {perm.description}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              Create Role
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
