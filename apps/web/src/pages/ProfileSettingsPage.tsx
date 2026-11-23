import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import {
  UserCheck,
  Save,
  KeyRound,
  Shield,
  Laptop,
  CheckCircle2,
  AlertCircle,
  Trash2,
} from 'lucide-react';

interface ProfileSettingsPageProps {
  onNavigate: (path: string) => void;
}

export const ProfileSettingsPage: React.FC<ProfileSettingsPageProps> = () => {
  const { user, refreshUserData, logout } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [isProfileSaving, setIsProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPasswordSaving, setIsPasswordSaving] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Sessions state
  const [sessions, setSessions] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName);
      setLastName(user.lastName);
      setPhone(user.phone || '');
    }

    const loadSessions = async () => {
      try {
        const data = await api.get<any[]>('/users/sessions');
        setSessions(data);
      } catch (err) {
        // Ignore
      }
    };
    loadSessions();
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProfileSaving(true);
    setProfileSuccess(false);

    try {
      await api.patch('/users/profile', {
        firstName,
        lastName,
        phone,
      });
      setProfileSuccess(true);
      await refreshUserData();
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err) {
      // Handle error
    } finally {
      setIsProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    setIsPasswordSaving(true);
    try {
      await api.post('/users/change-password', {
        currentPassword,
        newPassword,
      });
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to update password');
    } finally {
      setIsPasswordSaving(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      await api.delete(`/users/sessions/${sessionId}`);
      setSessions(sessions.filter((s) => s.id !== sessionId));
    } catch (err) {
      // Ignore
    }
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <UserCheck className="w-6 h-6 text-brand-500" />
          Personal Profile & Security
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Manage your identity details, credentials, and active browser sessions.
        </p>
      </div>

      {/* Personal Information */}
      <form onSubmit={handleUpdateProfile} className="p-6 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
        <h3 className="text-sm font-semibold text-white">Personal Information</h3>

        {profileSuccess && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Profile details saved successfully.</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="First Name"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />

          <Input
            label="Last Name"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <Input
            label="Email Address"
            disabled
            value={user?.email || ''}
            helperText="Permanent authentication email."
          />

          <Input
            label="Phone Number"
            value={phone}
            placeholder="+234 803 123 4567"
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" size="sm" isLoading={isProfileSaving}>
            <Save className="w-3.5 h-3.5 mr-1.5" />
            Update Profile
          </Button>
        </div>
      </form>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="p-6 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-brand-400" />
          Change Password
        </h3>

        {passwordSuccess && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Password updated successfully. Other sessions have been revoked.</span>
          </div>
        )}

        {passwordError && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{passwordError}</span>
          </div>
        )}

        <div className="space-y-4 max-w-md">
          <Input
            label="Current Password"
            type="password"
            required
            placeholder="••••••••"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />

          <Input
            label="New Password"
            type="password"
            required
            placeholder="••••••••"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />

          <Input
            label="Confirm New Password"
            type="password"
            required
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" size="sm" isLoading={isPasswordSaving}>
            Update Password
          </Button>
        </div>
      </form>

      {/* Active Login Sessions */}
      <div className="p-6 bg-surface-900 border border-slate-800 rounded-xl space-y-4">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Laptop className="w-4 h-4 text-brand-400" />
          Active Login Sessions ({sessions.length})
        </h3>
        <p className="text-xs text-slate-400">
          These browsers or devices are currently authenticated to your account.
        </p>

        <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg overflow-hidden">
          {sessions.map((sess) => (
            <div
              key={sess.id}
              className="p-3.5 bg-surface-950/60 flex items-center justify-between text-xs"
            >
              <div>
                <div className="font-semibold text-slate-200">
                  {sess.userAgent ? sess.userAgent.split(' ')[0] : 'Browser Session'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  IP: {sess.ipAddress || '127.0.0.1'} • Started {new Date(sess.createdAt).toLocaleDateString()}
                </div>
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="text-rose-400 hover:text-rose-300"
                onClick={() => handleRevokeSession(sess.id)}
              >
                Revoke
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
