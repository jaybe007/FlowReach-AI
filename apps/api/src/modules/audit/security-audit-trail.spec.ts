import * as bcrypt from 'bcryptjs';
import { UnauthorizedException } from '@nestjs/common';
import {
  ApiKeyStatus,
  AUDIT_SECURITY_CATEGORY_ACTIONS,
  SAAS_ADMIN_AUDIT_ACTIONS,
  SecuritySeverity,
} from '@flowreach/shared';
import { AuditService } from './audit.service';
import { UsersService } from '../users/users.service';
import { MembersService } from '../members/members.service';
import { RolesService } from '../roles/roles.service';
import { ApiKeyService } from '../integrations/services/api-key.service';
import { EnterpriseIntegrationHubService } from '../integrations/services/enterprise-integration-hub.service';
import { WebhookManagementService } from '../integrations/services/webhook-management.service';
import { BruteForceProtectionService } from '../security/services/brute-force-protection.service';
import { SecurityIncidentService } from '../security/services/security-incident.service';
import { SaasAdminAuditService } from '../saas-admin-console/services/saas-admin-audit.service';
import { AuthService } from '../auth/auth.service';

describe('Security Audit Trail — All 8 Security Domains', () => {
  describe('AuditService core (tenant fallback, redaction, category filtering)', () => {
    it('auto-resolves organisationId from active membership and redacts sensitive fields', async () => {
      const prisma: any = {
        organisationMember: {
          findFirst: jest.fn().mockResolvedValue({ organisationId: 'org-1' }),
        },
        auditLog: {
          create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'log-1', ...data })),
        },
      };

      const service = new AuditService(prisma);
      await service.log({
        userId: 'user-1',
        action: 'auth.password_changed',
        resource: 'user',
        resourceId: 'user-1',
        details: {
          email: 'admin@acme.test',
          password: 'super-secret-password',
          rawKey: 'fr_live_should_never_leak',
          nested: { token: 'jwt-token', ok: true },
        },
      });

      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          organisationId: 'org-1',
          userId: 'user-1',
          action: 'auth.password_changed',
          details: {
            email: 'admin@acme.test',
            password: '[REDACTED]',
            rawKey: '[REDACTED]',
            nested: { token: '[REDACTED]', ok: true },
          },
        }),
      });
    });

    it('filters by security category and isolates tenant logs unless includePlatformEvents is true', async () => {
      const prisma: any = {
        auditLog: {
          findMany: jest.fn().mockResolvedValue([]),
          count: jest.fn().mockResolvedValue(0),
        },
      };

      const service = new AuditService(prisma);
      await service.findAll({ organisationId: 'org-1', category: 'suspicious', page: 1, limit: 10 });

      expect(prisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organisationId: 'org-1',
            action: { in: AUDIT_SECURITY_CATEGORY_ACTIONS.suspicious },
          },
        }),
      );

      await service.findAll({
        organisationId: 'org-1',
        category: 'login',
        includePlatformEvents: true,
      });

      expect(prisma.auditLog.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          where: {
            OR: [{ organisationId: 'org-1' }, { organisationId: null }],
            action: { in: AUDIT_SECURITY_CATEGORY_ACTIONS.login },
          },
        }),
      );
    });
  });

  describe('1 & 8. Login attempts (success, failure, lockout, new IP, revoked refresh token)', () => {
    const buildAuthService = (prisma: any, auditService: any, mfaService?: any) => {
      const jwtService: any = {
        sign: jest.fn().mockReturnValue('mock-jwt'),
        verify: jest.fn().mockReturnValue({ sub: 'user-1', organisationId: 'org-1' }),
      };
      const configService: any = {
        get: jest.fn().mockImplementation((_k: string, def?: any) => def || 'test-secret'),
      };
      const emailService: any = {
        sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
        sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
      };
      return new AuthService(prisma, jwtService, configService, emailService, auditService, mfaService);
    };

    it('captures auth.failed_attempt, auth.account_locked, and security.suspicious_activity on 5th failed login', async () => {
      const hash = await bcrypt.hash('CorrectPass123!', 4);
      const prisma: any = {
        user: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'user-1',
            email: 'owner@acme.test',
            passwordHash: hash,
            isActive: true,
            failedLoginAttempts: 4,
            lockedUntil: null,
            memberships: [{ organisationId: 'org-1', status: 'active', organisation: { id: 'org-1', name: 'Acme', slug: 'acme' } }],
            userRoles: [],
          }),
          update: jest.fn().mockResolvedValue({}),
        },
      };
      const auditService = { log: jest.fn().mockResolvedValue({}) };
      const authService = buildAuthService(prisma, auditService);

      await expect(
        authService.login({ email: 'owner@acme.test', password: 'WrongPassword!' }, '203.0.113.10', 'Chrome'),
      ).rejects.toThrow(UnauthorizedException);

      const actions = auditService.log.mock.calls.map((c: any[]) => c[0].action);
      expect(actions).toEqual(['auth.failed_attempt', 'auth.account_locked', 'security.suspicious_activity']);
      expect(auditService.log.mock.calls[0][0].organisationId).toBe('org-1');
    });

    it('captures auth.login and security.suspicious_activity (new_ip_login) when signing in from a new IP', async () => {
      const hash = await bcrypt.hash('CorrectPass123!', 4);
      const prisma: any = {
        user: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'user-1',
            email: 'owner@acme.test',
            firstName: 'Ada',
            lastName: 'Lovelace',
            passwordHash: hash,
            isActive: true,
            isSuperAdmin: false,
            isEmailVerified: true,
            failedLoginAttempts: 0,
            lockedUntil: null,
            lastLoginIp: '198.51.100.1',
            memberships: [{ organisationId: 'org-1', status: 'active', organisation: { id: 'org-1', name: 'Acme', slug: 'acme' } }],
            userRoles: [],
          }),
          update: jest.fn().mockResolvedValue({}),
        },
        userSession: {
          create: jest.fn().mockResolvedValue({ id: 'sess-1' }),
        },
      };
      const auditService = { log: jest.fn().mockResolvedValue({}) };
      const authService = buildAuthService(prisma, auditService);

      await authService.login({ email: 'owner@acme.test', password: 'CorrectPass123!' }, '203.0.113.99', 'Firefox');

      const actions = auditService.log.mock.calls.map((c: any[]) => c[0].action);
      expect(actions).toContain('auth.login');
      expect(actions).toContain('security.suspicious_activity');
      const suspiciousCall = auditService.log.mock.calls.find(
        (c: any[]) => c[0].action === 'security.suspicious_activity',
      );
      expect(suspiciousCall[0].details.signal).toBe('new_ip_login');
    });

    it('captures security.suspicious_activity on revoked refresh token reuse', async () => {
      const prisma: any = {
        userSession: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'sess-revoked',
            userId: 'user-1',
            isRevoked: true,
            expiresAt: new Date(Date.now() + 60000),
            user: { email: 'owner@acme.test' },
          }),
        },
      };
      const auditService = { log: jest.fn().mockResolvedValue({}) };
      const authService = buildAuthService(prisma, auditService);

      await expect(authService.refreshToken('replayed-token', '198.51.100.77', 'curl')).rejects.toThrow(
        UnauthorizedException,
      );

      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'security.suspicious_activity',
          details: expect.objectContaining({ signal: 'revoked_refresh_token_reuse' }),
        }),
      );
    });
  });

  describe('2. Password changes (UsersService)', () => {
    it('logs auth.password_change_failed on invalid current password and auth.password_changed on success', async () => {
      const hash = await bcrypt.hash('OldPass123!', 4);
      const prisma: any = {
        user: {
          findUnique: jest.fn().mockResolvedValue({ id: 'user-1', email: 'u@acme.test', passwordHash: hash }),
          update: jest.fn().mockResolvedValue({}),
        },
        userSession: { updateMany: jest.fn().mockResolvedValue({ count: 2 }) },
      };
      const auditService: any = { log: jest.fn().mockResolvedValue({}) };
      const usersService = new UsersService(prisma, auditService);

      await expect(
        usersService.changePassword('user-1', { currentPassword: 'Wrong!', newPassword: 'NewPass456!' }, '10.0.0.1', 'UA'),
      ).rejects.toThrow(UnauthorizedException);
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'auth.password_change_failed', userId: 'user-1', ipAddress: '10.0.0.1' }),
      );

      await usersService.changePassword('user-1', { currentPassword: 'OldPass123!', newPassword: 'NewPass456!' }, '10.0.0.1', 'UA');
      expect(auditService.log).toHaveBeenLastCalledWith(
        expect.objectContaining({
          action: 'auth.password_changed',
          userId: 'user-1',
          details: expect.objectContaining({ sessionsRevoked: true }),
        }),
      );
    });
  });

  describe('3 & 4. User invitations & Role/permission changes (MembersService & RolesService)', () => {
    it('logs member.invited, member.invitation_cancelled, role.assigned (with previousRoles), and role.created (with permissionCodes)', async () => {
      const prisma: any = {
        organisation: { findUnique: jest.fn().mockResolvedValue({ id: 'org-1', name: 'Acme' }) },
        role: {
          findFirst: jest
            .fn()
            .mockResolvedValueOnce({ id: 'role-sales', name: 'Sales Rep', code: 'SALES_REP' })
            .mockResolvedValueOnce({ id: 'role-admin', name: 'Org Admin', code: 'ORG_ADMIN' })
            .mockResolvedValueOnce(null),
          findMany: jest.fn().mockResolvedValue([]),
        },
        user: {
          findUnique: jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ firstName: 'Boss', lastName: 'User' }),
        },
        organisationInvitation: {
          findFirst: jest
            .fn()
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce({ id: 'inv-1', email: 'new@acme.test', organisationId: 'org-1' }),
          create: jest.fn().mockResolvedValue({
            id: 'inv-1',
            email: 'new@acme.test',
            status: 'pending',
            expiresAt: new Date(),
            createdAt: new Date(),
          }),
          update: jest.fn().mockResolvedValue({}),
        },
        organisationMember: {
          findUnique: jest.fn().mockResolvedValue({ id: 'mem-1', organisationId: 'org-1', userId: 'user-2' }),
        },
        userRole: {
          findMany: jest.fn().mockResolvedValue([{ role: { code: 'STAFF', name: 'Staff' } }]),
          deleteMany: jest.fn().mockResolvedValue({}),
          create: jest.fn().mockResolvedValue({}),
        },
        permission: {
          findMany: jest.fn().mockResolvedValue([
            { id: 'p1', code: 'leads:read' },
            { id: 'p2', code: 'leads:write' },
          ]),
        },
        $transaction: jest.fn().mockImplementation(async (arg: any) => {
          if (typeof arg === 'function') {
            return arg({
              role: { create: jest.fn().mockResolvedValue({ id: 'role-custom', name: 'Growth Ops', code: 'GROWTH_OPS' }) },
              rolePermission: { create: jest.fn().mockResolvedValue({}) },
            });
          }
          return Promise.all(arg);
        }),
      };

      const emailService: any = { sendInvitationEmail: jest.fn().mockResolvedValue(undefined) };
      const auditService: any = { log: jest.fn().mockResolvedValue({}) };

      const membersService = new MembersService(prisma, emailService, auditService);
      await membersService.inviteMember('org-1', 'actor-1', { email: 'new@acme.test', roleId: 'role-sales' });
      await membersService.cancelInvitation('org-1', 'inv-1', 'actor-1');
      await membersService.updateMemberRole('org-1', 'user-2', 'role-admin', 'actor-1');

      const rolesService = new RolesService(prisma, auditService);
      await rolesService.createRole(
        'org-1',
        { name: 'Growth Ops', code: 'GROWTH_OPS', permissionCodes: ['leads:read', 'leads:write'] },
        'actor-1',
      );

      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'member.invited', details: expect.objectContaining({ roleCode: 'SALES_REP' }) }),
      );
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'member.invitation_cancelled', resourceId: 'inv-1' }),
      );
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'role.assigned',
          details: expect.objectContaining({ previousRoles: ['STAFF'], roleCode: 'ORG_ADMIN' }),
        }),
      );
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'role.created',
          details: expect.objectContaining({ permissionCodes: ['leads:read', 'leads:write'], permissionCount: 2 }),
        }),
      );
    });
  });

  describe('5. API key creation, revocation & suspicious revoked-key use (ApiKeyService)', () => {
    it('logs api_key.created, api_key.revoked, and suspicious revoked key attempts', async () => {
      const prisma: any = {
        integrationApiKey: {
          create: jest.fn().mockResolvedValue({
            id: 'key-1',
            name: 'CRM Sync Key',
            keyPrefix: 'fr_live_abcdef',
            scopes: ['leads:read'],
            rateLimitPerMinute: 120,
            expiresAt: null,
            createdAt: new Date(),
          }),
          findFirst: jest.fn().mockResolvedValue({ id: 'key-1', name: 'CRM Sync Key', keyPrefix: 'fr_live_abcdef' }),
          update: jest.fn().mockResolvedValue({ id: 'key-1', status: ApiKeyStatus.REVOKED }),
          findUnique: jest.fn().mockResolvedValue({
            id: 'key-1',
            organisationId: 'org-1',
            keyPrefix: 'fr_live_abcdef',
            status: ApiKeyStatus.REVOKED,
          }),
        },
      };
      const auditService: any = { log: jest.fn().mockResolvedValue({}) };
      const apiKeyService = new ApiKeyService(prisma, auditService);

      await apiKeyService.createApiKey('org-1', 'user-1', { name: 'CRM Sync Key', scopes: ['leads:read'] } as any);
      await apiKeyService.revokeApiKey('org-1', 'key-1', 'user-1');
      await expect(apiKeyService.validateApiKey('fr_live_deadbeef', '198.51.100.5')).rejects.toThrow(
        UnauthorizedException,
      );

      const actions = auditService.log.mock.calls.map((c: any[]) => c[0].action);
      expect(actions).toEqual(['api_key.created', 'api_key.revoked', 'api_key.auth_failed', 'security.suspicious_activity']);
    });
  });

  describe('6. Integration & webhook connections', () => {
    it('logs integration.connected, integration.disconnected, and integration.webhook_deleted', async () => {
      const prisma: any = {
        enterpriseIntegrationAccount: {
          upsert: jest.fn().mockResolvedValue({
            id: 'acc-1',
            organisationId: 'org-1',
            providerKey: 'slack',
            accountIdentifier: 'slack-team-1',
            accountDisplayName: 'Acme Slack',
            authType: 'oauth2',
            status: 'active',
            scopes: ['chat:write'],
            createdAt: new Date(),
            updatedAt: new Date(),
          }),
          findFirst: jest.fn().mockResolvedValue({
            id: 'acc-1',
            organisationId: 'org-1',
            providerKey: 'slack',
            accountIdentifier: 'slack-team-1',
          }),
          update: jest.fn().mockResolvedValue({}),
        },
        integrationHealthMetric: { create: jest.fn().mockResolvedValue({}) },
        integrationWebhookEndpoint: {
          findFirst: jest.fn().mockResolvedValue({ id: 'wh-1', name: 'Deals Hook', targetUrl: 'https://hooks.acme.test/deals' }),
          delete: jest.fn().mockResolvedValue({}),
        },
      };
      const registry: any = {
        getConnector: jest.fn().mockReturnValue({ testConnection: jest.fn().mockResolvedValue({ success: true }) }),
        encryptCredentials: jest.fn().mockReturnValue('enc:payload'),
      };
      const auditService: any = { log: jest.fn().mockResolvedValue({}) };

      const hub = new EnterpriseIntegrationHubService(prisma, registry, auditService);
      await hub.connectAccount(
        'org-1',
        { providerKey: 'slack', accountIdentifier: 'slack-team-1', authType: 'oauth2', credentials: { token: 'xoxb' } } as any,
        'user-1',
      );
      await hub.disconnectAccount('org-1', 'acc-1', 'user-1');

      const webhooks = new WebhookManagementService(prisma, auditService);
      await webhooks.deleteEndpoint('org-1', 'wh-1', 'user-1');

      const actions = auditService.log.mock.calls.map((c: any[]) => c[0].action);
      expect(actions).toEqual(['integration.connected', 'integration.disconnected', 'integration.webhook_deleted']);
    });
  });

  describe('7 & 8. Sensitive admin operations & high-severity security incidents', () => {
    it('mirrors SaaS admin impersonation/maker-checker, admin account unlock, and high-severity security incidents into AuditService', async () => {
      const prisma: any = {
        saasAdminAuditEvent: { create: jest.fn().mockResolvedValue({ id: 'sa-1' }) },
        user: { update: jest.fn().mockResolvedValue({ id: 'user-2', email: 'locked@acme.test' }) },
        securityEvent: { create: jest.fn().mockResolvedValue({}) },
        securityIncident: {
          create: jest.fn().mockResolvedValue({
            id: 'inc-1',
            referenceNumber: 'INC-202612-1001',
            organisationId: 'org-1',
            title: 'Credential stuffing detected',
            category: 'ACCOUNT_TAKEOVER',
            severity: SecuritySeverity.HIGH,
          }),
        },
        securityIncidentAction: { create: jest.fn().mockResolvedValue({}) },
      };
      const auditService: any = { log: jest.fn().mockResolvedValue({}) };

      const saasAudit = new SaasAdminAuditService(prisma, auditService);
      await saasAudit.record({
        organisationId: 'org-1',
        actorUserId: 'super-1',
        category: 'IMPERSONATION',
        action: SAAS_ADMIN_AUDIT_ACTIONS.IMPERSONATION_STARTED,
        targetEntityType: 'AdminImpersonationSession',
        targetEntityId: 'imp-1',
      });
      await saasAudit.record({
        organisationId: 'org-1',
        actorUserId: 'super-2',
        category: 'APPROVAL',
        action: SAAS_ADMIN_AUDIT_ACTIONS.APPROVAL_APPROVED,
        targetEntityType: 'MakerCheckerApproval',
        targetEntityId: 'mc-1',
      });

      const bruteForce = new BruteForceProtectionService(prisma, auditService);
      await bruteForce.adminUnlockAccount('user-2', 'admin-1');

      const incidents = new SecurityIncidentService(prisma, auditService);
      await incidents.createIncident(
        {
          title: 'Credential stuffing detected',
          category: 'ACCOUNT_TAKEOVER' as any,
          severity: SecuritySeverity.HIGH,
        } as any,
        'org-1',
      );

      const actions = auditService.log.mock.calls.map((c: any[]) => c[0].action);
      expect(actions).toEqual([
        'admin.impersonation_started',
        'admin.maker_checker_approved',
        'auth.account_unlocked',
        'security.incident_created',
        'security.suspicious_activity',
      ]);
    });
  });
});
