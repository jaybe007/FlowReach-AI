import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { AuditService } from '../audit/audit.service';

import { MfaService } from '../security/services/mfa.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: any;
  let emailService: any;
  let jwtService: any;

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      userSession: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      emailVerificationToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
      },
      passwordResetToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn((callback) => {
        if (typeof callback === 'function') {
          return callback(prisma);
        }
        return Promise.all(callback);
      }),
    };

    emailService = {
      sendVerificationEmail: jest.fn().mockResolvedValue({ success: true }),
      sendPasswordResetEmail: jest.fn().mockResolvedValue({ success: true }),
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('mock_token'),
      verify: jest.fn().mockReturnValue({ sub: 'user-123', email: 'test@example.com' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, def: any) => def),
          },
        },
        { provide: EmailService, useValue: emailService },
        {
          provide: AuditService,
          useValue: { log: jest.fn().mockResolvedValue(true) },
        },
        {
          provide: MfaService,
          useValue: { verifyMfaCode: jest.fn().mockResolvedValue(true) },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('Registration', () => {
    it('should register a new user successfully and issue tokens', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'user-1',
        email: 'tunde@example.com',
        firstName: 'Tunde',
        lastName: 'Adeleke',
        phone: null,
      });
      prisma.emailVerificationToken.create.mockResolvedValue({ id: 'tok-1' });
      prisma.userSession.create.mockResolvedValue({ id: 'sess-1' });

      const res = await service.register({
        email: 'tunde@example.com',
        password: 'Password123!',
        firstName: 'Tunde',
        lastName: 'Adeleke',
      });

      expect(res.user.email).toBe('tunde@example.com');
      expect(res.tokens.accessToken).toBe('mock_token');
      expect(emailService.sendVerificationEmail).toHaveBeenCalled();
    });

    it('should reject registration if email is already registered', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'existing-user' });

      await expect(
        service.register({
          email: 'tunde@example.com',
          password: 'Password123!',
          firstName: 'Tunde',
          lastName: 'Adeleke',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('Login & Invalid Login', () => {
    it('should authenticate valid credentials and update last login', async () => {
      const passwordHash = await bcrypt.hash('Secret123!', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'tunde@example.com',
        passwordHash,
        firstName: 'Tunde',
        lastName: 'Adeleke',
        isActive: true,
        isSuperAdmin: false,
        memberships: [],
        userRoles: [],
      });
      prisma.user.update.mockResolvedValue({});
      prisma.userSession.create.mockResolvedValue({});

      const res = await service.login({
        email: 'tunde@example.com',
        password: 'Secret123!',
      });

      expect(res.user.email).toBe('tunde@example.com');
      expect(res.tokens.accessToken).toBe('mock_token');
      expect(prisma.user.update).toHaveBeenCalled();
    });

    it('should reject invalid password with UnauthorizedException', async () => {
      const passwordHash = await bcrypt.hash('CorrectPassword!', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'tunde@example.com',
        passwordHash,
        isActive: true,
      });

      await expect(
        service.login({
          email: 'tunde@example.com',
          password: 'WrongPassword!',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should reject unknown user with UnauthorizedException', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'unknown@example.com',
          password: 'Password123!',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('Email Verification', () => {
    it('should mark user as verified when token is valid', async () => {
      const futureDate = new Date(Date.now() + 10000);
      prisma.emailVerificationToken.findUnique.mockResolvedValue({
        id: 'tok-1',
        userId: 'user-1',
        expiresAt: futureDate,
      });
      prisma.user.update.mockResolvedValue({ id: 'user-1', isEmailVerified: true });
      prisma.emailVerificationToken.delete.mockResolvedValue({});

      const res = await service.verifyEmail('valid_token');
      expect(res.message).toContain('successfully verified');
    });

    it('should reject invalid verification tokens', async () => {
      prisma.emailVerificationToken.findUnique.mockResolvedValue(null);
      await expect(service.verifyEmail('invalid_token')).rejects.toThrow(BadRequestException);
    });
  });

  describe('Refresh Token Rotation', () => {
    it('should rotate refresh token and issue new token pair', async () => {
      const futureDate = new Date(Date.now() + 500000);
      prisma.userSession.findUnique.mockResolvedValue({
        id: 'sess-1',
        userId: 'user-1',
        isRevoked: false,
        expiresAt: futureDate,
        user: { email: 'user@example.com', isSuperAdmin: false },
      });
      prisma.userSession.update.mockResolvedValue({});
      prisma.userSession.create.mockResolvedValue({});

      const tokens = await service.refreshToken('mock_refresh_token');
      expect(tokens.accessToken).toBe('mock_token');
      expect(prisma.userSession.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'sess-1' },
          data: { isRevoked: true },
        }),
      );
    });
  });

  describe('Organisation Switching Security', () => {
    it('should switch organisation successfully if active membership exists', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'director@enterprise.com',
        firstName: 'Jane',
        lastName: 'Doe',
        isActive: true,
        isSuperAdmin: false,
        memberships: [
          {
            organisationId: 'org-ng-01',
            status: 'active',
            organisation: { id: 'org-ng-01', name: 'FlowReach WA', slug: 'flowreach-wa', status: 'active' },
          },
          {
            organisationId: 'org-uk-02',
            status: 'active',
            organisation: { id: 'org-uk-02', name: 'FlowReach UK', slug: 'flowreach-uk', status: 'active' },
          },
        ],
        userRoles: [
          {
            organisationId: 'org-uk-02',
            role: { code: 'ORG_ADMIN', rolePermissions: [] },
          },
        ],
      });
      prisma.userSession.create.mockResolvedValue({});

      const response = await service.switchOrganisation('user-1', 'org-uk-02');
      expect(response.user.activeOrganisationId).toBe('org-uk-02');
      expect(response.organisation?.id).toBe('org-uk-02');
      expect(response.tokens.accessToken).toBe('mock_token');
    });

    it('should reject switching to an organisation where user is not an active member', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'director@enterprise.com',
        isActive: true,
        isSuperAdmin: false,
        memberships: [
          {
            organisationId: 'org-ng-01',
            status: 'active',
            organisation: { id: 'org-ng-01', name: 'FlowReach WA', slug: 'flowreach-wa', status: 'active' },
          },
        ],
        userRoles: [],
      });

      await expect(
        service.switchOrganisation('user-1', 'org-foreign-victim-999'),
      ).rejects.toThrow();
    });
  });
});
