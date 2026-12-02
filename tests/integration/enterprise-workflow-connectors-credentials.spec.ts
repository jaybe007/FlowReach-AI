/**
 * FLOWREACH AI — PHASE 21, STAGE 6
 * Enterprise Connectors & Credential Security Integration Test Suite
 * Product of Cloud Current International Limited
 */

import {
  WORKFLOW_CONNECTOR_TYPE,
  WORKFLOW_CONNECTOR_AUTH_TYPE,
} from '@flowreach/shared';

import { EnterpriseWorkflowCredentialService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-credential.service';
import { EnterpriseWorkflowConnectorService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-connector.service';

describe('Phase 21 Stage 6: Enterprise Connectors & Credential Security', () => {
  const TENANT_ALPHA = 'org-tenant-alpha-stage6';
  const TENANT_BETA = 'org-tenant-beta-stage6';

  let credentialService: EnterpriseWorkflowCredentialService;
  let connectorService: EnterpriseWorkflowConnectorService;
  const origWorkflowKey = process.env.WORKFLOW_CREDENTIAL_KEY;

  // In-memory mock database store
  let connectorsStore: Map<string, any>;
  let auditLogsStore: any[];
  let mockPrisma: any;

  beforeEach(() => {
    process.env.WORKFLOW_CREDENTIAL_KEY =
      '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    connectorsStore = new Map();
    auditLogsStore = [];

    mockPrisma = {
      enterpriseWorkflowConnector: {
        create: jest.fn().mockImplementation(async ({ data }) => {
          const id = `conn_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
          const record = { id, createdAt: new Date(), ...data };
          connectorsStore.set(id, record);
          return record;
        }),
        findMany: jest.fn().mockImplementation(async ({ where }) => {
          return Array.from(connectorsStore.values()).filter((c) => {
            if (where.organisationId && c.organisationId !== where.organisationId) return false;
            if (where.connectorType && c.connectorType !== where.connectorType) return false;
            return true;
          });
        }),
        findFirst: jest.fn().mockImplementation(async ({ where }) => {
          for (const c of connectorsStore.values()) {
            if (where.id && c.id !== where.id) continue;
            if (where.organisationId && c.organisationId !== where.organisationId) continue;
            if (where.isActive !== undefined && c.isActive !== where.isActive) continue;
            return c;
          }
          return null;
        }),
        update: jest.fn().mockImplementation(async ({ where, data }) => {
          const existing = connectorsStore.get(where.id);
          if (!existing) throw new Error('Not found');
          Object.assign(existing, data);
          return existing;
        }),
      },
      enterpriseWorkflowAuditLog: {
        create: jest.fn().mockImplementation(async ({ data }) => {
          auditLogsStore.push({ id: `audit_${Date.now()}`, timestamp: new Date(), ...data });
          return auditLogsStore[auditLogsStore.length - 1];
        }),
      },
    };

    credentialService = new EnterpriseWorkflowCredentialService();
    connectorService = new EnterpriseWorkflowConnectorService(mockPrisma, credentialService);
  });

  afterAll(() => {
    if (origWorkflowKey === undefined) delete process.env.WORKFLOW_CREDENTIAL_KEY;
    else process.env.WORKFLOW_CREDENTIAL_KEY = origWorkflowKey;
  });

  describe('1. AES-256-GCM Credential Encryption & Decryption', () => {
    it('encrypts plaintext credentials and decrypts back to exact JSON structure', () => {
      const plaintextCredentials = {
        apiKey: 'flw_live_99881122334455',
        clientSecret: 'secret_live_a1b2c3d4e5f6',
        token: 'eyJh...token',
        subdomain: 'acme-corp',
      };

      const encrypted = credentialService.encryptCredentials(plaintextCredentials);
      expect(encrypted.encryptedCredentials).toBeDefined();
      expect(encrypted.iv).toHaveLength(32); // 16 bytes in hex = 32 chars
      expect(encrypted.authTag).toHaveLength(32); // 16 bytes in hex = 32 chars

      // Must not contain plaintext secrets
      expect(encrypted.encryptedCredentials).not.toContain('flw_live_99881122334455');
      expect(encrypted.encryptedCredentials).not.toContain('secret_live_a1b2c3d4e5f6');

      const decrypted = credentialService.decryptCredentials(
        encrypted.encryptedCredentials,
        encrypted.iv,
      );
      expect(decrypted).toEqual(plaintextCredentials);
    });

    it('rejects tampered ciphertext or wrong auth tag', () => {
      const encrypted = credentialService.encryptCredentials({ apiKey: 'my-secret-key' });
      const tampered = '00' + encrypted.encryptedCredentials.substring(2);

      expect(() => {
        credentialService.decryptCredentials(tampered, encrypted.iv);
      }).toThrow('Invalid or corrupted credentials payload');
    });

    it('recursively masks sensitive keys for public serialization and execution logs', () => {
      const payload = {
        name: 'Stripe Connector',
        apiKey: 'sk_live_123456789abcdef',
        clientSecret: 'shhh',
        password: 'SuperSecretPassword',
        nested: {
          accessToken: 'oauth_bearer_secret',
          publicInfo: 'visible data',
        },
        list: [
          { token: 'token1' },
          { nonSecret: 'safe' },
        ],
      };

      const masked = credentialService.maskSensitiveData(payload);
      expect(masked.apiKey).toContain('(REDACTED)');
      expect(masked.clientSecret).toBe('********');
      expect(masked.password).toContain('(REDACTED)');
      expect(masked.nested.accessToken).toContain('(REDACTED)');
      expect(masked.nested.publicInfo).toBe('visible data');
      expect(masked.list[0].token).toBe('********');
      expect(masked.list[1].nonSecret).toBe('safe');
    });

    it('evaluates OAuth token expiration and buffer margins', () => {
      const pastDate = new Date(Date.now() - 3600000).toISOString();
      const futureDate = new Date(Date.now() + 3600000).toISOString();
      const soonExpiring = new Date(Date.now() + 30000).toISOString();

      expect(credentialService.isTokenExpired(pastDate)).toBe(true);
      expect(credentialService.isTokenExpired(futureDate)).toBe(false);
      // Expiring within 60s buffer margin evaluates to expired
      expect(credentialService.isTokenExpired(soonExpiring, 60)).toBe(true);
    });
  });

  describe('2. Enterprise Connector Lifecycle & Multi-Tenancy', () => {
    it('creates connector with encrypted credentials and returns masked response', async () => {
      const connector = await connectorService.createConnector(
        TENANT_ALPHA,
        {
          connectorType: WORKFLOW_CONNECTOR_TYPE.SALESFORCE,
          name: 'Alpha Salesforce Production',
          baseUrl: 'https://alpha.salesforce.com',
          authType: WORKFLOW_CONNECTOR_AUTH_TYPE.OAUTH2,
          credentials: {
            clientId: 'sf_client_1',
            clientSecret: 'sf_secret_abc',
            accessToken: 'sf_token_xyz',
            refreshToken: 'sf_refresh_123',
          },
        },
        'user_admin_01',
      );

      expect(connector.id).toBeDefined();
      expect(connector.organisationId).toBe(TENANT_ALPHA);
      expect(connector.encryptedCredentials).toBe('********');

      // Verify audit log entry
      expect(auditLogsStore).toHaveLength(1);
      expect(auditLogsStore[0].action).toBe('connector.created');
      expect(auditLogsStore[0].organisationId).toBe(TENANT_ALPHA);
    });

    it('enforces tenant isolation preventing Tenant Beta from querying Tenant Alpha connectors', async () => {
      const alphaConnector = await connectorService.createConnector(
        TENANT_ALPHA,
        {
          connectorType: WORKFLOW_CONNECTOR_TYPE.STRIPE,
          name: 'Alpha Stripe',
          authType: WORKFLOW_CONNECTOR_AUTH_TYPE.BEARER_TOKEN,
          credentials: { token: 'sk_live_alpha' },
        },
      );

      // Tenant Beta listing should be empty
      const betaList = await connectorService.listConnectors(TENANT_BETA);
      expect(betaList).toHaveLength(0);

      // Tenant Beta attempting to get Alpha connector must throw NotFoundException
      await expect(connectorService.getConnector(TENANT_BETA, alphaConnector.id)).rejects.toThrow(
        'not found for this organisation',
      );

      // Decryption attempt by Tenant Beta must fail
      await expect(
        connectorService.getDecryptedCredentials(TENANT_BETA, alphaConnector.id),
      ).rejects.toThrow('not found for organisation');
    });

    it('rotates credentials for existing connector without altering connector ID', async () => {
      const connector = await connectorService.createConnector(
        TENANT_ALPHA,
        {
          connectorType: WORKFLOW_CONNECTOR_TYPE.REST_API,
          name: 'Partner Webhook',
          authType: WORKFLOW_CONNECTOR_AUTH_TYPE.API_KEY,
          credentials: { apiKey: 'key_v1_old' },
        },
      );

      const rotated = await connectorService.rotateCredentials(
        TENANT_ALPHA,
        connector.id,
        { newCredentials: { apiKey: 'key_v2_new_secure' } },
        'user_security_officer',
      );

      expect(rotated.id).toBe(connector.id);
      expect(rotated.encryptedCredentials).toBe('********');

      // Verify decrypted credentials reflect new rotated key
      const { credentials } = await connectorService.getDecryptedCredentials(
        TENANT_ALPHA,
        connector.id,
      );
      expect(credentials.apiKey).toBe('key_v2_new_secure');

      // Verify rotation audit trail
      const rotAudit = auditLogsStore.find((a) => a.action === 'connector.credentials_rotated');
      expect(rotAudit).toBeDefined();
    });

    it('tests connector connectivity and validates auth credentials', async () => {
      const connector = await connectorService.createConnector(
        TENANT_ALPHA,
        {
          connectorType: WORKFLOW_CONNECTOR_TYPE.HUBSPOT,
          name: 'HubSpot Inbound',
          authType: WORKFLOW_CONNECTOR_AUTH_TYPE.BEARER_TOKEN,
          credentials: { token: 'hubspot_bearer_token' },
        },
      );

      const testResult = await connectorService.testConnector(TENANT_ALPHA, connector.id);
      expect(testResult.success).toBe(true);
      expect(testResult.message).toContain('HubSpot Inbound');
      expect(testResult.latencyMs).toBeGreaterThanOrEqual(1);
    });

    it('provides connector catalog items across enterprise categories', () => {
      const catalog = connectorService.getConnectorCatalog();
      expect(catalog.length).toBeGreaterThanOrEqual(8);
      const types = catalog.map((c) => c.connectorType);
      expect(types).toContain('salesforce');
      expect(types).toContain('hubspot');
      expect(types).toContain('stripe');
      expect(types).toContain('sendgrid');
      expect(types).toContain('slack');
      expect(types).toContain('jira');
      expect(types).toContain('sap_erp');
      expect(types).toContain('rest_api');
    });
  });
});
