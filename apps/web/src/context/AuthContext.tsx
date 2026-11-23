import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';
import { IAuthUser } from '@flowreach/shared';

interface AuthContextType {
  user: IAuthUser | null;
  activeOrganisationId: string | null;
  organisations: any[];
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (data: any) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  switchOrganisation: (orgId: string) => void;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<IAuthUser | null>(null);
  const [activeOrganisationId, setActiveOrganisationId] = useState<string | null>(
    localStorage.getItem('flowreach_active_org_id'),
  );
  const [organisations, setOrganisations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUserData = async () => {
    try {
      const token = localStorage.getItem('flowreach_access_token');
      if (!token) {
        setIsLoading(false);
        return;
      }

      const userData = await api.get<IAuthUser>('/auth/me');
      setUser(userData);

      // Fetch user's organisations
      const orgsData = await api.get<any[]>('/organisations');
      setOrganisations(orgsData);

      if (orgsData.length > 0) {
        const storedOrgId = localStorage.getItem('flowreach_active_org_id');
        const validOrg = orgsData.find((o) => o.id === storedOrgId);
        const orgToSet = validOrg ? validOrg.id : orgsData[0].id;
        setActiveOrganisationId(orgToSet);
        localStorage.setItem('flowreach_active_org_id', orgToSet);
      }
    } catch (err) {
      console.error('Failed to load user session:', err);
      localStorage.removeItem('flowreach_access_token');
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();

    const handleUnauthorized = () => {
      setUser(null);
      setActiveOrganisationId(null);
    };

    window.addEventListener('flowreach:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('flowreach:unauthorized', handleUnauthorized);
  }, []);

  const login = async (credentials: any) => {
    const res = await api.post<any>('/auth/login', credentials);
    localStorage.setItem('flowreach_access_token', res.tokens.accessToken);
    localStorage.setItem('flowreach_refresh_token', res.tokens.refreshToken);
    setUser(res.user);

    if (res.organisation) {
      setActiveOrganisationId(res.organisation.id);
      localStorage.setItem('flowreach_active_org_id', res.organisation.id);
    }

    await fetchUserData();
  };

  const register = async (data: any) => {
    const res = await api.post<any>('/auth/register', data);
    localStorage.setItem('flowreach_access_token', res.tokens.accessToken);
    localStorage.setItem('flowreach_refresh_token', res.tokens.refreshToken);
    setUser(res.user);

    if (res.organisation) {
      setActiveOrganisationId(res.organisation.id);
      localStorage.setItem('flowreach_active_org_id', res.organisation.id);
    }

    await fetchUserData();
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('flowreach_refresh_token');
      await api.post('/auth/logout', { refreshToken });
    } catch (e) {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('flowreach_access_token');
      localStorage.removeItem('flowreach_refresh_token');
      localStorage.removeItem('flowreach_active_org_id');
      setUser(null);
      setActiveOrganisationId(null);
      setOrganisations([]);
    }
  };

  const switchOrganisation = (orgId: string) => {
    setActiveOrganisationId(orgId);
    localStorage.setItem('flowreach_active_org_id', orgId);
    window.location.reload();
  };

  const refreshUserData = async () => {
    await fetchUserData();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        activeOrganisationId,
        organisations,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        switchOrganisation,
        refreshUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
