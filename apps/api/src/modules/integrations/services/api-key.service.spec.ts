import { Test, TestingModule } from '@nestjs/testing';
import { ApiKeyService } from './api-key.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { UnauthorizedException, NotFoundException } from '@nestjs/common';
import { ApiKeyStatus } from '@flowreach/shared';

describe('ApiKeyService', () => {
  let service: ApiKeyService;

  const mockPrisma = {
    integrationApiKey: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApiKeyService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ApiKeyService>(ApiKeyService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('hashKey', () => {
    it('should generate a 64-char sha256 hex digest', () => {
      const hash = service.hashKey('fr_live_test123');
      expect(hash).toHaveLength(64);
      expect(service.hashKey('fr_live_test123')).toBe(hash);
    });
  });

  describe('createApiKey', () => {
    it('should create and persist a new scoped API key with fr_live_ prefix', async () => {
      const mockCreated = {
        id: 'key-123',
        name: 'Zapier Ingestion Key',
        keyPrefix: 'fr_live_123456',
        keyHash: 'dummyhash',
        scopes: ['leads:read', 'leads:write'],
        rateLimitPerMinute: 120,
        expiresAt: null,
        createdAt: new Date(),
        status: ApiKeyStatus.ACTIVE,
      };
      mockPrisma.integrationApiKey.create.mockResolvedValue(mockCreated);

      const result = await service.createApiKey('org-1', 'user-1', {
        name: 'Zapier Ingestion Key',
        scopes: ['leads:read', 'leads:write'],
        rateLimitPerMinute: 120,
      });

      expect(mockPrisma.integrationApiKey.create).toHaveBeenCalled();
      expect(result.rawKey).toMatch(/^fr_live_/);
      expect(result.apiKey.id).toBe('key-123');
      expect(result.apiKey.scopes).toEqual(['leads:read', 'leads:write']);
    });
  });

  describe('validateApiKey', () => {
    it('should reject keys without fr_live_ prefix', async () => {
      await expect(service.validateApiKey('invalid_prefix_key')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should reject unknown keys not present in database', async () => {
      mockPrisma.integrationApiKey.findUnique.mockResolvedValue(null);
      await expect(service.validateApiKey('fr_live_nonexistent')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should reject inactive/revoked keys', async () => {
      mockPrisma.integrationApiKey.findUnique.mockResolvedValue({
        id: 'key-123',
        status: ApiKeyStatus.REVOKED,
      });
      await expect(service.validateApiKey('fr_live_revoked')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should reject expired keys and update status to EXPIRED', async () => {
      const expiredDate = new Date(Date.now() - 3600000);
      mockPrisma.integrationApiKey.findUnique.mockResolvedValue({
        id: 'key-123',
        status: ApiKeyStatus.ACTIVE,
        expiresAt: expiredDate,
      });
      mockPrisma.integrationApiKey.update.mockResolvedValue({});

      await expect(service.validateApiKey('fr_live_expired')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(mockPrisma.integrationApiKey.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'key-123' },
          data: { status: ApiKeyStatus.EXPIRED },
        }),
      );
    });

    it('should successfully validate an active, non-expired key', async () => {
      mockPrisma.integrationApiKey.findUnique.mockResolvedValue({
        id: 'key-valid',
        organisationId: 'org-1',
        name: 'Production Key',
        scopes: ['leads:read'],
        rateLimitPerMinute: 60,
        status: ApiKeyStatus.ACTIVE,
        expiresAt: null,
      });
      mockPrisma.integrationApiKey.update.mockResolvedValue({});

      const validated = await service.validateApiKey('fr_live_validkey123', '1.2.3.4');
      expect(validated.id).toBe('key-valid');
      expect(validated.organisationId).toBe('org-1');
      expect(validated.scopes).toEqual(['leads:read']);
    });
  });

  describe('listApiKeys', () => {
    it('should return list of keys for organisation', async () => {
      mockPrisma.integrationApiKey.findMany.mockResolvedValue([
        { id: 'k1', name: 'Key 1' },
        { id: 'k2', name: 'Key 2' },
      ]);

      const keys = await service.listApiKeys('org-1');
      expect(keys).toHaveLength(2);
      expect(mockPrisma.integrationApiKey.findMany).toHaveBeenCalledWith({
        where: { organisationId: 'org-1' },
        orderBy: { createdAt: 'desc' },
        select: expect.any(Object),
      });
    });
  });

  describe('revokeApiKey', () => {
    it('should throw NotFoundException if key does not exist', async () => {
      mockPrisma.integrationApiKey.findFirst.mockResolvedValue(null);
      await expect(service.revokeApiKey('org-1', 'bad-id')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should set status to REVOKED for valid key', async () => {
      mockPrisma.integrationApiKey.findFirst.mockResolvedValue({
        id: 'k1',
        keyPrefix: 'fr_live_123',
      });
      mockPrisma.integrationApiKey.update.mockResolvedValue({
        id: 'k1',
        status: ApiKeyStatus.REVOKED,
      });

      const res = await service.revokeApiKey('org-1', 'k1');
      expect(res.success).toBe(true);
      expect(res.status).toBe(ApiKeyStatus.REVOKED);
    });
  });
});
