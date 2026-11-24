import { Test, TestingModule } from '@nestjs/testing';
import { OAuthServerService } from './oauth-server.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';
import { OAuthClientType } from '@flowreach/shared';

describe('OAuthServerService', () => {
  let service: OAuthServerService;

  const mockPrisma = {
    integrationOAuthClient: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    integrationOAuthToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthServerService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<OAuthServerService>(OAuthServerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('registerClient', () => {
    it('should register a new OAuth client and return the plaintext secret once', async () => {
      mockPrisma.integrationOAuthClient.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'client-1',
          ...data,
          createdAt: new Date(),
        }),
      );

      const result = await service.registerClient('org-1', 'user-1', {
        clientName: 'Slack Integration App',
        redirectUris: ['https://example.com/oauth/callback'],
        allowedScopes: ['leads:read', 'webhooks:manage'],
        clientType: OAuthClientType.CONFIDENTIAL,
      });

      expect(mockPrisma.integrationOAuthClient.create).toHaveBeenCalled();
      expect(result.client.clientId).toMatch(/^fr_app_/);
      expect(result.clientSecret).toMatch(/^fr_sec_/);
      expect(result.client.clientName).toBe('Slack Integration App');
    });
  });

  describe('authorize', () => {
    it('should reject invalid or unapproved client', async () => {
      mockPrisma.integrationOAuthClient.findUnique.mockResolvedValue(null);

      await expect(
        service.authorize('user-1', {
          clientId: 'fr_app_invalid',
          redirectUri: 'https://example.com/callback',
          responseType: 'code',
          scope: 'leads:read',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject unregistered redirectUri', async () => {
      mockPrisma.integrationOAuthClient.findUnique.mockResolvedValue({
        id: 'client-1',
        clientId: 'fr_app_test',
        isApproved: true,
        redirectUris: ['https://legit.com/callback'],
        allowedScopes: ['leads:read'],
      });

      await expect(
        service.authorize('user-1', {
          clientId: 'fr_app_test',
          redirectUri: 'https://attacker.com/callback',
          responseType: 'code',
          scope: 'leads:read',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should issue authorization code for valid request', async () => {
      mockPrisma.integrationOAuthClient.findUnique.mockResolvedValue({
        id: 'client-1',
        clientId: 'fr_app_test',
        organisationId: 'org-1',
        isApproved: true,
        redirectUris: ['https://example.com/callback'],
        allowedScopes: ['leads:read', 'leads:write'],
      });

      const res = await service.authorize('user-1', {
        clientId: 'fr_app_test',
        redirectUri: 'https://example.com/callback',
        responseType: 'code',
        scope: 'leads:read',
        state: 'xyz123',
      });

      expect(res.code).toMatch(/^fr_code_/);
      expect(res.redirectUrl).toContain('code=');
      expect(res.redirectUrl).toContain('state=xyz123');
    });
  });

  describe('exchangeToken - authorization_code', () => {
    it('should exchange a valid authorization code for tokens', async () => {
      mockPrisma.integrationOAuthClient.findUnique.mockResolvedValue({
        id: 'client-1',
        clientId: 'fr_app_test',
        organisationId: 'org-1',
        isApproved: true,
        redirectUris: ['https://example.com/callback'],
        allowedScopes: ['leads:read'],
      });

      const authRes = await service.authorize('user-1', {
        clientId: 'fr_app_test',
        redirectUri: 'https://example.com/callback',
        responseType: 'code',
        scope: 'leads:read',
      });

      mockPrisma.integrationOAuthToken.create.mockResolvedValue({
        id: 'token-1',
      });

      const tokenRes = await service.exchangeToken({
        grantType: 'authorization_code',
        code: authRes.code,
        clientId: 'fr_app_test',
        redirectUri: 'https://example.com/callback',
      });

      expect(tokenRes.token_type).toBe('Bearer');
      expect(tokenRes.access_token).toMatch(/^fr_tok_/);
      expect(tokenRes.refresh_token).toMatch(/^fr_ref_/);
      expect(tokenRes.expires_in).toBe(3600);
    });
  });

  describe('introspectToken', () => {
    it('should return active false for nonexistent token', async () => {
      mockPrisma.integrationOAuthToken.findUnique.mockResolvedValue(null);
      const res = await service.introspectToken('fr_tok_unknown');
      expect(res.active).toBe(false);
    });

    it('should return token metadata for active token', async () => {
      mockPrisma.integrationOAuthToken.findUnique.mockResolvedValue({
        id: 'tok-1',
        clientId: 'fr_app_test',
        userId: 'user-1',
        organisationId: 'org-1',
        scopes: ['leads:read'],
        isRevoked: false,
        expiresAt: new Date(Date.now() + 3600000),
      });

      const res = await service.introspectToken('fr_tok_valid123');
      expect(res.active).toBe(true);
      expect(res.scope).toBe('leads:read');
      expect(res.client_id).toBe('fr_app_test');
    });
  });
});
