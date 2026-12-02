// ==============================================================================
// FLOWREACH AI — WEB API CLIENT UNIT TESTS
// Owner: Cloud Current International Limited
// ==============================================================================

import { apiClient } from '../api/client';

describe('@flowreach/web ApiClient', () => {
  const originalFetch = global.fetch;
  const originalLocalStorage = (global as any).localStorage;
  const originalWindow = (global as any).window;
  let storageMap: Map<string, string>;
  let dispatchedEvents: string[];

  beforeEach(() => {
    storageMap = new Map<string, string>([
      ['flowreach_access_token', 'jwt-token-xyz'],
      ['flowreach_active_org_id', 'org-tenant-001'],
      ['flowreach_user', '{"id":"u1"}'],
    ]);
    dispatchedEvents = [];

    (global as any).localStorage = {
      getItem: jest.fn((key: string) => storageMap.get(key) ?? null),
      setItem: jest.fn((key: string, val: string) => storageMap.set(key, val)),
      removeItem: jest.fn((key: string) => storageMap.delete(key)),
    };

    (global as any).window = {
      dispatchEvent: jest.fn((ev: { type: string }) => {
        dispatchedEvents.push(ev.type);
        return true;
      }),
    };
  });

  afterEach(() => {
    global.fetch = originalFetch;
    (global as any).localStorage = originalLocalStorage;
    (global as any).window = originalWindow;
  });

  it('attaches Authorization and X-Tenant-Id headers, serializes defined params, and unwraps envelope data', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: { items: ['a', 'b'] },
      }),
    });
    global.fetch = fetchMock as any;

    const result = await apiClient.get('/admin/contracts', {
      status: 'ACTIVE',
      currency: undefined,
      limit: 25,
    });

    expect(result).toEqual({ items: ['a', 'b'] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/admin/contracts?status=ACTIVE&limit=25');
    expect(options.method).toBe('GET');
    expect(options.headers['Authorization']).toBe('Bearer jwt-token-xyz');
    expect(options.headers['X-Tenant-Id']).toBe('org-tenant-001');
  });

  it('returns raw JSON payload when response does not use a .data wrapper', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ healthy: true, count: 4 }),
    }) as any;

    const result = await apiClient.post('/admin/compliance-audit/runs', { scope: 'LEDGER' });
    expect(result).toEqual({ healthy: true, count: 4 });
  });

  it('clears auth storage and dispatches flowreach:unauthorized on 401 responses for protected routes', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Session expired' }),
    }) as any;

    await expect(apiClient.get('/portal/overview')).rejects.toThrow('Session expired');
    expect(storageMap.has('flowreach_access_token')).toBe(false);
    expect(storageMap.has('flowreach_user')).toBe(false);
    expect(dispatchedEvents).toContain('flowreach:unauthorized');
  });

  it('does not clear auth storage on 401 from /auth/login endpoint', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Invalid credentials' }),
    }) as any;

    await expect(apiClient.post('/auth/login', { email: 'a@b.com' })).rejects.toThrow('Invalid credentials');
    expect(storageMap.has('flowreach_access_token')).toBe(true);
    expect(dispatchedEvents).toHaveLength(0);
  });
});
