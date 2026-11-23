import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { AuditService } from '../audit/audit.service';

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
});
