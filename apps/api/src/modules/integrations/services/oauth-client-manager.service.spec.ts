import { Test, TestingModule } from '@nestjs/testing';
import { OAuthClientManagerService } from './oauth-client-manager.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConnectorRegistryService } from './connector-registry.service';

describe('OAuthClientManagerService', () => {
  let service: OAuthClientManagerService;

  const mockPrisma = {
    enterpriseIntegrationAccount: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockConnectorRegistry = {
    decryptCredentials: jest.fn(),
    encryptCredentials: jest.fn().mockReturnValue('encrypted_rotated_key'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthClientManagerService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConnectorRegistryService, useValue: mockConnectorRegistry },
      ],
    }).compile();

    service = module.get<OAuthClientManagerService>(OAuthClientManagerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generatePkce', () => {
    it('should generate code_verifier, code_challenge, and state', () => {
      const pkce = service.generatePkce();

      expect(pkce).toBeDefined();
      expect(pkce.codeVerifier).toBeDefined();
      expect(pkce.codeChallenge).toBeDefined();
      expect(pkce.state).toBeDefined();
      expect(pkce.codeVerifier.length).toBeGreaterThanOrEqual(32);
      expect(pkce.codeChallenge.length).toBeGreaterThanOrEqual(32);
    });
  });

  describe('buildAuthorizationUrl', () => {
    it('should construct valid authorization URL with scopes and PKCE parameters', () => {
      const url = service.buildAuthorizationUrl({
        providerKey: 'salesforce',
        clientId: 'sf-client-id-123',
        redirectUri: 'https://app.flowreach.ai/callback',
        scopes: ['api', 'refresh_token'],
        state: 'csrf-state-99',
        codeChallenge: 'pkce-challenge-456',
      });

      expect(url).toContain('https://login.salesforce.com/services/oauth2/authorize');
      expect(url).toContain('client_id=sf-client-id-123');
      expect(url).toContain('code_challenge=pkce-challenge-456');
      expect(url).toContain('code_challenge_method=S256');
    });
  });

  describe('exchangeCode', () => {
    it('should exchange authorization code for access and refresh tokens', async () => {
      const tokens = await service.exchangeCode({
        providerKey: 'hubspot',
        code: 'mock_code_test_123',
        redirectUri: 'https://app.flowreach.ai/callback',
        clientId: 'client-1',
        clientSecret: 'secret-1',
      });

      expect(tokens).toBeDefined();
      expect(tokens.accessToken).toBeDefined();
      expect(tokens.tokenType).toBe('Bearer');
    });
  });

  describe('refreshAccessToken', () => {
    it('should rotate access token and persist new expiration date', async () => {
      mockPrisma.enterpriseIntegrationAccount.findFirst.mockResolvedValue({
        id: 'acc-1',
        organisationId: 'org-1',
        encryptedCredentials: 'enc_data',
      });

      mockConnectorRegistry.decryptCredentials.mockReturnValue({
        refreshToken: 'valid_refresh_token',
      });

      mockPrisma.enterpriseIntegrationAccount.update.mockResolvedValue({ id: 'acc-1' });

      const success = await service.refreshAccessToken('org-1', 'acc-1');

      expect(success).toBe(true);
      expect(mockPrisma.enterpriseIntegrationAccount.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'acc-1' },
          data: expect.objectContaining({ status: 'active' }),
        }),
      );
    });
  });
});
