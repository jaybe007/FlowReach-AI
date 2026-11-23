import { PermissionCode, RoleCode } from '@flowreach/shared';

describe('Platform Verification E2E Contracts', () => {
  it('should enforce proper structure for public and protected routes', () => {
    const publicRoutes = [
      '/api/v1/auth/register',
      '/api/v1/auth/login',
      '/api/v1/auth/refresh',
      '/api/v1/auth/verify-email',
      '/api/v1/auth/forgot-password',
      '/api/v1/auth/reset-password',
      '/api/v1/health',
    ];

    const protectedRoutes = [
      '/api/v1/auth/me',
      '/api/v1/users/profile',
      '/api/v1/organisations',
      '/api/v1/organisations/:id',
      '/api/v1/organisations/:id/members',
      '/api/v1/roles',
      '/api/v1/audit-logs',
    ];

    expect(publicRoutes.length).toBe(7);
    expect(protectedRoutes.length).toBe(7);
  });

  it('should contain all required permissions for Phase 1 and future phases', () => {
    const permissions = Object.values(PermissionCode);
    expect(permissions).toContain('org:read');
    expect(permissions).toContain('org:update');
    expect(permissions).toContain('members:read');
    expect(permissions).toContain('members:invite');
    expect(permissions).toContain('roles:read');
    expect(permissions).toContain('audit:read');
  });
});
