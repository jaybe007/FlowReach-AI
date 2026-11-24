import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EnterpriseIntegrationHubService } from './enterprise-integration-hub.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConnectorRegistryService } from './connector-registry.service';

describe('EnterpriseIntegrationHubService', () => {
  let service: EnterpriseIntegrationHubService;

  const mockPrisma = {
    enterpriseIntegrationAccount: {
      upsert: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    integrationHealthMetric: {
      create: jest.fn(),
    },
  };

  const mockConnector = {
    testConnection: jest.fn(),
  };

  const mockConnectorRegistry = {
    getConnector: jest.fn().mockReturnValue(mockConnector),
    encryptCredentials: jest.fn().mockReturnValue('encrypted_iv:authTag:cipher'),
    decryptCredentials: jest.fn().mockReturnValue({ accessToken: 'valid_token' }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnterpriseIntegrationHubService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConnectorRegistryService, useValue: mockConnectorRegistry },
      ],
    }).compile();

    service = module.get<EnterpriseIntegrationHubService>(EnterpriseIntegrationHubService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('connectAccount', () => {
    it('should validate connection, encrypt credentials, and create integration account', async () => {
      mockConnector.testConnection.mockResolvedValue({
        success: true,
        message: 'Successfully authenticated.',
        externalAccountId: 'ext-salesforce-01',
        externalAccountName: 'Salesforce Enterprise',
      });

      mockPrisma.enterpriseIntegrationAccount.upsert.mockResolvedValue({
        id: 'acc-sf-1',
        organisationId: 'org-1',
        providerKey: 'salesforce',
        accountIdentifier: 'primary-sf',
        accountDisplayName: 'Salesforce Enterprise',
        authType: 'oauth2_pkce',
        status: 'active',
        scopes: ['api', 'refresh_token'],
        externalAccountId: 'ext-salesforce-01',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      mockPrisma.integrationHealthMetric.create.mockResolvedValue({ id: 'metric-1' });

      const result = await service.connectAccount('org-1', {
        providerKey: 'salesforce',
        accountIdentifier: 'primary-sf',
        accountDisplayName: 'Salesforce Enterprise',
        authType: 'oauth2_pkce',
        credentials: { accessToken: 'valid_token' },
      });

      expect(result).toBeDefined();
      expect(result.providerKey).toBe('salesforce');
      expect(result.status).toBe('active');
      expect(mockConnectorRegistry.encryptCredentials).toHaveBeenCalled();
      expect(mockPrisma.integrationHealthMetric.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException if external provider validation fails', async () => {
      mockConnector.testConnection.mockResolvedValue({
        success: false,
        message: 'Invalid client credentials.',
      });

      await expect(
        service.connectAccount('org-1', {
          providerKey: 'salesforce',
          accountIdentifier: 'bad-sf',
          accountDisplayName: 'Salesforce Bad',
          authType: 'oauth2_pkce',
          credentials: { accessToken: 'invalid_token' },
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('disconnectAccount', () => {
    it('should revoke account and erase stored credentials', async () => {
      mockPrisma.enterpriseIntegrationAccount.findFirst.mockResolvedValue({
        id: 'acc-1',
        organisationId: 'org-1',
        status: 'active',
      });

      mockPrisma.enterpriseIntegrationAccount.update.mockResolvedValue({
        id: 'acc-1',
        status: 'revoked',
      });

      const res = await service.disconnectAccount('org-1', 'acc-1');

      expect(res.success).toBe(true);
      expect(mockPrisma.enterpriseIntegrationAccount.update).toHaveBeenCalledWith({
        where: { id: 'acc-1' },
        data: {
          status: 'revoked',
          encryptedCredentials: '',
        },
      });
    });

    it('should throw NotFoundException if account does not exist', async () => {
      mockPrisma.enterpriseIntegrationAccount.findFirst.mockResolvedValue(null);

      await expect(service.disconnectAccount('org-1', 'missing-acc')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
