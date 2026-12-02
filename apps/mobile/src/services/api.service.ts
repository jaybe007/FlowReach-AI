/**
 * FLOWREACH AI — MOBILE API CLIENT
 * Phase 14: Mobile API Integration & Error Resilience
 */

import { secureStorage } from './storage.service';

const DEFAULT_API_URL = 'http://localhost:3000/api/v1';

class MobileApiClient {
  private baseUrl: string = DEFAULT_API_URL;
  private isOnline: boolean = true;

  setBaseUrl(url: string) {
    this.baseUrl = url;
  }

  setOnlineStatus(online: boolean) {
    this.isOnline = online;
  }

  getOnlineStatus(): boolean {
    return this.isOnline;
  }

  private async request<T = any>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<T> {
    const token = await secureStorage.getAuthToken();
    const activeOrgId = await secureStorage.getActiveOrgId();
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Client-Platform': 'mobile',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (activeOrgId) {
      headers['X-Tenant-Id'] = activeOrgId;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        if (response.status === 401) {
          await secureStorage.clearAuthToken();
        }
        const errorBody: any = await response.json().catch(() => ({}));
        throw new Error(errorBody.message || `HTTP error ${response.status}`);
      }

      return (await response.json()) as T;
    } catch (err: any) {
      if (err.message && err.message.includes('Network request failed')) {
        this.isOnline = false;
      }
      throw err;
    }
  }

  // HTTP Method Wrappers
  async get<T = any>(endpoint: string, query?: Record<string, any>): Promise<T> {
    let url = endpoint;
    if (query) {
      const qs = Object.entries(query)
        .filter(([_, v]) => v !== undefined && v !== null)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join('&');
      if (qs) url += `?${qs}`;
    }
    return this.request<T>(url, { method: 'GET' });
  }

  async post<T = any>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(urlSanitize(endpoint), {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async put<T = any>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(urlSanitize(endpoint), {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async patch<T = any>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(urlSanitize(endpoint), {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T = any>(endpoint: string): Promise<T> {
    return this.request<T>(urlSanitize(endpoint), { method: 'DELETE' });
  }
}

function urlSanitize(endpoint: string): string {
  return endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
}

export const mobileApi = new MobileApiClient();
