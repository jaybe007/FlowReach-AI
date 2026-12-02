export interface ApiClientOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

class ApiClient {
  private baseUrl = '/api/v1';

  private getAccessToken(): string | null {
    return localStorage.getItem('flowreach_access_token');
  }

  private getActiveOrgId(): string | null {
    return localStorage.getItem('flowreach_active_org_id');
  }

  async request<T>(endpoint: string, options: ApiClientOptions = {}): Promise<T> {
    const { params, headers, ...customConfig } = options;

    let url = `${this.baseUrl}${endpoint}`;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined) searchParams.append(key, String(val));
      });
      const queryString = searchParams.toString();
      if (queryString) url += `?${queryString}`;
    }

    const defaultHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    const token = this.getAccessToken();
    if (token) {
      defaultHeaders['Authorization'] = `Bearer ${token}`;
    }

    const activeOrgId = this.getActiveOrgId();
    if (activeOrgId) {
      defaultHeaders['X-Tenant-Id'] = activeOrgId;
    }

    const config: RequestInit = {
      ...customConfig,
      headers: {
        ...defaultHeaders,
        ...headers,
      },
    };

    const response = await fetch(url, config);

    if (response.status === 401 && !endpoint.includes('/auth/login')) {
      // Handle logout or session expiration
      localStorage.removeItem('flowreach_access_token');
      localStorage.removeItem('flowreach_user');
      window.dispatchEvent(new Event('flowreach:unauthorized'));
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || data.error || 'Request failed');
    }

    return data.data !== undefined ? data.data : data;
  }

  get<T>(endpoint: string, paramsOrConfig?: Record<string, any>): Promise<T> {
    if (paramsOrConfig && ('headers' in paramsOrConfig || 'params' in paramsOrConfig)) {
      return this.request<T>(endpoint, { method: 'GET', ...paramsOrConfig });
    }
    return this.request<T>(endpoint, { method: 'GET', params: paramsOrConfig });
  }

  post<T>(endpoint: string, body?: any, customConfig?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
      ...customConfig,
    });
  }

  patch<T>(endpoint: string, body?: any, customConfig?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
      ...customConfig,
    });
  }

  put<T>(endpoint: string, body?: any, customConfig?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
      ...customConfig,
    });
  }

  delete<T>(endpoint: string, customConfig?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', ...customConfig });
  }
}

export const api = new ApiClient();
export const apiClient = api;
