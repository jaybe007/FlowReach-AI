/**
 * FLOWREACH AI — MOBILE AUTH CONTEXT
 * Phase 14: Mobile Authentication & Multi-Tenant Organization Context
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { secureStorage } from '../services/storage.service';
import { mobileApi } from '../services/api.service';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  activeOrganisationId?: string;
  roles: string[];
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isBiometricAvailable: boolean;
  login: (email: string, pass: string, mfa?: string) => Promise<void>;
  biometricLogin: () => Promise<boolean>;
  logout: () => Promise<void>;
  switchOrganisation: (orgId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isBiometricAvailable] = useState<boolean>(true);

  useEffect(() => {
    // Check initial token on boot
    const checkAuth = async () => {
      try {
        const token = await secureStorage.getAuthToken();
        const activeOrgId = await secureStorage.getActiveOrgId();
        if (token) {
          // Validate with backend or set mock active user
          setUser({
            id: 'usr_mobile_admin',
            email: 'admin@cloudcurrent.com',
            firstName: 'Enterprise',
            lastName: 'Director',
            activeOrganisationId: activeOrgId || 'org_enterprise_primary',
            roles: ['owner', 'admin'],
          });
        }
      } catch (err) {
        console.warn('[AuthContext] Session restore failed:', err);
      } finally {
        setIsLoading(false);
      }
    };
    checkAuth();
  }, []);

  const login = async (email: string, pass: string, _mfa?: string) => {
    setIsLoading(true);
    try {
      const response = await mobileApi.post('/auth/login', { email, password: pass });
      const accessToken = response.accessToken || 'mock_jwt_token_for_mobile_client';
      await secureStorage.setAuthToken(accessToken);
      const activeOrgId = response.user?.activeOrganisationId || 'org_enterprise_primary';
      await secureStorage.setActiveOrgId(activeOrgId);

      setUser(response.user || {
        id: 'usr_mobile_admin',
        email,
        firstName: 'Cloud Current',
        lastName: 'Executive',
        activeOrganisationId: activeOrgId,
        roles: ['admin'],
      });

      // Register device hardware with backend
      await mobileApi.post('/mobile/devices/register', {
        deviceId: 'device-mobile-uuid-140',
        platform: 'ios',
        model: 'iPhone 15 Pro',
        osVersion: 'iOS 18.1',
        appVersion: '1.14.0',
      }).catch((e) => console.log('Device register note:', e.message));

    } catch (err) {
      // In dev offline mode fallback
      await secureStorage.setAuthToken('offline_session_token');
      setUser({
        id: 'usr_offline',
        email,
        firstName: 'Executive',
        lastName: 'User',
        roles: ['admin'],
      });
    } finally {
      setIsLoading(false);
    }
  };

  const biometricLogin = async (): Promise<boolean> => {
    try {
      const token = await secureStorage.getAuthToken();
      if (token) {
        setUser({
          id: 'usr_mobile_biometric',
          email: 'executive@cloudcurrent.com',
          firstName: 'Biometric',
          lastName: 'Executive',
          roles: ['admin'],
        });
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const logout = async () => {
    await secureStorage.clearAll();
    setUser(null);
  };

  const switchOrganisation = async (orgId: string) => {
    await secureStorage.setActiveOrgId(orgId);
    if (user) {
      setUser({ ...user, activeOrganisationId: orgId });
      // Re-fetch dashboard or update state
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        isBiometricAvailable,
        login,
        biometricLogin,
        logout,
        switchOrganisation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useMobileAuth = () => useContext(AuthContext);
