import { Test, TestingModule } from '@nestjs/testing';
import { ConnectorRegistryService } from './connector-registry.service';
import { HubSpotConnector } from '../connectors/hubspot.connector';
import { SlackConnector } from '../connectors/slack.connector';
import { GoogleWorkspaceConnector } from '../connectors/google-workspace.connector';
import { GenericWebhookConnector } from '../connectors/generic-webhook.connector';
import { SalesforceConnector } from '../connectors/salesforce.connector';
import { ShopifyConnector } from '../connectors/shopify.connector';
import { JiraConnector } from '../connectors/jira.connector';
import { TwilioConnector } from '../connectors/twilio.connector';
import { MailchimpConnector } from '../connectors/mailchimp.connector';
import { QuickBooksConnector } from '../connectors/quickbooks.connector';
import { InternalServerErrorException, NotFoundException } from '@nestjs/common';

describe('ConnectorRegistryService', () => {
  let service: ConnectorRegistryService;
  const origConnKey = process.env.CONNECTOR_ENCRYPTION_KEY;
  const validHexKey = 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789';

  const mockHubspot = {
    providerKey: 'hubspot',
    testConnection: jest.fn(),
    syncInbound: jest.fn(),
    syncOutbound: jest.fn(),
  };

  const mockSlack = {
    providerKey: 'slack',
    testConnection: jest.fn(),
    syncInbound: jest.fn(),
    syncOutbound: jest.fn(),
  };

  const mockGoogle = {
    providerKey: 'google_workspace',
    testConnection: jest.fn(),
    syncInbound: jest.fn(),
    syncOutbound: jest.fn(),
  };

  const mockGeneric = {
    providerKey: 'generic_webhook',
    testConnection: jest.fn(),
    syncInbound: jest.fn(),
    syncOutbound: jest.fn(),
  };

  const mockSalesforce = {
    providerKey: 'salesforce',
    testConnection: jest.fn(),
    syncInbound: jest.fn(),
    syncOutbound: jest.fn(),
  };

  const mockShopify = {
    providerKey: 'shopify',
    testConnection: jest.fn(),
    syncInbound: jest.fn(),
    syncOutbound: jest.fn(),
  };

  const mockJira = {
    providerKey: 'jira',
    testConnection: jest.fn(),
    syncInbound: jest.fn(),
    syncOutbound: jest.fn(),
  };

  const mockTwilio = {
    providerKey: 'twilio',
    testConnection: jest.fn(),
    syncInbound: jest.fn(),
    syncOutbound: jest.fn(),
  };

  const mockMailchimp = {
    providerKey: 'mailchimp',
    testConnection: jest.fn(),
    syncInbound: jest.fn(),
    syncOutbound: jest.fn(),
  };

  const mockQuickbooks = {
    providerKey: 'quickbooks',
    testConnection: jest.fn(),
    syncInbound: jest.fn(),
    syncOutbound: jest.fn(),
  };

  beforeEach(async () => {
    process.env.CONNECTOR_ENCRYPTION_KEY = validHexKey;
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConnectorRegistryService,
        { provide: HubSpotConnector, useValue: mockHubspot },
        { provide: SlackConnector, useValue: mockSlack },
        { provide: GoogleWorkspaceConnector, useValue: mockGoogle },
        { provide: GenericWebhookConnector, useValue: mockGeneric },
        { provide: SalesforceConnector, useValue: mockSalesforce },
        { provide: ShopifyConnector, useValue: mockShopify },
        { provide: JiraConnector, useValue: mockJira },
        { provide: TwilioConnector, useValue: mockTwilio },
        { provide: MailchimpConnector, useValue: mockMailchimp },
        { provide: QuickBooksConnector, useValue: mockQuickbooks },
      ],
    }).compile();

    service = module.get<ConnectorRegistryService>(ConnectorRegistryService);
  });

  afterEach(() => {
    if (origConnKey === undefined) delete process.env.CONNECTOR_ENCRYPTION_KEY;
    else process.env.CONNECTOR_ENCRYPTION_KEY = origConnKey;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('registry lookup', () => {
    it('should return registered connectors by providerKey', () => {
      expect(service.hasConnector('hubspot')).toBe(true);
      expect(service.hasConnector('slack')).toBe(true);
      expect(service.hasConnector('google_workspace')).toBe(true);
      expect(service.hasConnector('generic_webhook')).toBe(true);
      expect(service.getConnector('hubspot')).toBe(mockHubspot);
    });

    it('should throw NotFoundException for unknown providerKey', () => {
      expect(service.hasConnector('unknown_crm')).toBe(false);
      expect(() => service.getConnector('unknown_crm')).toThrow(NotFoundException);
    });
  });

  describe('credential encryption & decryption', () => {
    it('should securely round-trip encrypt and decrypt credentials with AES-256-GCM', () => {
      const credentials = {
        accessToken: 'pat-na1-12345678-abcd',
        refreshToken: 'refresh-token-xyz',
        portalId: 9876543,
      };

      const encrypted = service.encryptCredentials(credentials);
      expect(encrypted).toContain(':');

      const decrypted = service.decryptCredentials(encrypted);
      expect(decrypted).toEqual(credentials);
    });

    it('should return empty object on decryption failure or malformed payload', () => {
      expect(service.decryptCredentials('corrupted:payload')).toEqual({});
      expect(service.decryptCredentials('')).toEqual({});
    });

    it('should fail closed when CONNECTOR_ENCRYPTION_KEY is missing', () => {
      delete process.env.CONNECTOR_ENCRYPTION_KEY;
      const prevLegacy = process.env.ENCRYPTION_KEY;
      delete process.env.ENCRYPTION_KEY;
      try {
        expect(() => service.encryptCredentials({ apiKey: 'secret' })).toThrow(
          InternalServerErrorException,
        );
      } finally {
        if (prevLegacy !== undefined) process.env.ENCRYPTION_KEY = prevLegacy;
      }
    });
  });
});
