import { Test, TestingModule } from '@nestjs/testing';
import { TelegramAuthService } from './telegram-auth.service';
import { TelegramCryptoService } from './telegram-crypto.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('TelegramAuthService', () => {
  let service: TelegramAuthService;
  let prisma: any;

  const mockUserId = 'user-owner-1';
  const mockOrgId1 = 'org-current-cloud-1';
  const mockOrgId2 = 'org-subsidiary-2';
  const mockTelegramUserId = '984128501';

  const mockUser = {
    id: mockUserId,
    email: 'amara@cloudcurrent.com',
    firstName: 'Amara',
    lastName: 'Okeke',
    memberships: [
      {
        organisationId: mockOrgId1,
        organisation: { id: mockOrgId1, name: 'Cloud Current Ltd', slug: 'cloud-current', status: 'active' },
      },
      {
        organisationId: mockOrgId2,
        organisation: { id: mockOrgId2, name: 'Apex Logistics', slug: 'apex-logistics', status: 'active' },
      },
    ],
  };

  const mockTokenRecord = {
    id: 'tok-1',
    token: 'valid-test-token-1234',
    userId: mockUserId,
    isConsumed: false,
    expiresAt: new Date(Date.now() + 100000),
    user: mockUser,
  };

  const mockLink = {
    id: 'link-1',
    telegramUserId: mockTelegramUserId,
    userId: mockUserId,
    isVerified: true,
    user: mockUser,
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.id === mockUserId) return Promise.resolve(mockUser);
          return Promise.resolve(null);
        }),
      },
      telegramLinkingToken: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'tok-new', ...data })),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.token === 'valid-test-token-1234' && !where.isConsumed) {
            return Promise.resolve(mockTokenRecord);
          }
          return Promise.resolve(null);
        }),
        update: jest.fn().mockResolvedValue({ ...mockTokenRecord, isConsumed: true }),
      },
      telegramUserLink: {
        upsert: jest.fn().mockResolvedValue(mockLink),
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.telegramUserId === mockTelegramUserId) return Promise.resolve(mockLink);
          return Promise.resolve(null);
        }),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      telegramOrganisationContext: {
        upsert: jest.fn().mockResolvedValue({
          id: 'ctx-1',
          telegramUserId: mockTelegramUserId,
          userId: mockUserId,
          activeOrganisationId: mockOrgId1,
        }),
        findUnique: jest.fn().mockResolvedValue({
          id: 'ctx-1',
          telegramUserId: mockTelegramUserId,
          userId: mockUserId,
          activeOrganisationId: mockOrgId1,
          activeOrganisation: mockUser.memberships[0].organisation,
        }),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      telegramConversationState: {
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: jest.fn().mockImplementation(async (cb) => {
        if (Array.isArray(cb)) return Promise.all(cb);
        return cb(prisma);
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TelegramAuthService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: TelegramCryptoService,
          useValue: {
            generateLinkingToken: jest.fn().mockReturnValue('valid-test-token-1234'),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('FlowReachAIBot'),
          },
        },
      ],
    }).compile();

    service = module.get<TelegramAuthService>(TelegramAuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateLinkingToken', () => {
    it('should generate a short-lived linking token with deep-link URL', async () => {
      const res = await service.generateLinkingToken(mockUserId);

      expect(res).toBeDefined();
      expect(res.token).toBe('valid-test-token-1234');
      expect(res.deepLink).toContain('FlowReachAIBot');
      expect(prisma.telegramLinkingToken.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException if user does not exist', async () => {
      await expect(service.generateLinkingToken('user-unknown')).rejects.toThrow(NotFoundException);
    });
  });

  describe('confirmLink', () => {
    it('should confirm account link and bind numeric Telegram ID to User', async () => {
      const res = await service.confirmLink({
        token: 'valid-test-token-1234',
        telegramUserId: mockTelegramUserId,
        telegramUsername: 'amara_tg',
        telegramFirstName: 'Amara',
      });

      expect(res.success).toBe(true);
      expect(res.user.email).toBe('amara@cloudcurrent.com');
      expect(res.activeOrganisation.id).toBe(mockOrgId1);
      expect(prisma.telegramLinkingToken.update).toHaveBeenCalled();
      expect(prisma.telegramUserLink.upsert).toHaveBeenCalled();
    });

    it('should throw BadRequestException if linking token is invalid or expired', async () => {
      await expect(
        service.confirmLink({
          token: 'invalid-token',
          telegramUserId: mockTelegramUserId,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('switchActiveOrganisation', () => {
    it('should switch active organisation when user is verified member', async () => {
      const res = await service.switchActiveOrganisation(mockTelegramUserId, mockOrgId2);

      expect(res.success).toBe(true);
      expect(res.switchedOrganisation.id).toBe(mockOrgId2);
      expect(prisma.telegramOrganisationContext.upsert).toHaveBeenCalled();
    });

    it('should reject organization switch if user is not a member of target organisation', async () => {
      await expect(
        service.switchActiveOrganisation(mockTelegramUserId, 'org-competitor-99'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('unlinkAccount', () => {
    it('should cleanly remove Telegram link and context records', async () => {
      const res = await service.unlinkAccount(mockTelegramUserId);
      expect(res.success).toBe(true);
    });
  });
});
