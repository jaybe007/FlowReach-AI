/**
 * FLOWREACH AI — PHASE 21, STAGE 6
 * SSRF Security, Rate Limiting & Version Compatibility Integration Test Suite
 * Product of Cloud Current International Limited
 */

import {
  ACTION_ERROR_CODE,
  IActionExecutionContext,
} from '@flowreach/shared';

import { CustomApiDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/custom-api-domain.adapter';
import { EnterpriseWorkflowRateLimiterService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-rate-limiter.service';
import { EnterpriseWorkflowAdapterRegistryService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-adapter-registry.service';

import { CrmDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/crm-domain.adapter';
import { SalesDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/sales-domain.adapter';
import { MarketingDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/marketing-domain.adapter';
import { FinanceDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/finance-domain.adapter';
import { SupportDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/support-domain.adapter';
import { OperationsDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/operations-domain.adapter';
import { HrDomainAdapter } from '../../apps/api/src/modules/enterprise-workflows/adapters/hr-domain.adapter';

describe('Phase 21 Stage 6: SSRF Security, Rate Limiting & Action Versioning', () => {
  const TENANT_ID = 'org-tenant-security-stage6';

  let customApiAdapter: CustomApiDomainAdapter;
  let rateLimiter: EnterpriseWorkflowRateLimiterService;
  let adapterRegistry: EnterpriseWorkflowAdapterRegistryService;

  const context: IActionExecutionContext = {
    organisationId: TENANT_ID,
    executionId: 'exec_security_test_01',
    nodeKey: 'security_step',
    contextData: {},
  };

  beforeEach(() => {
    rateLimiter = new EnterpriseWorkflowRateLimiterService();
    customApiAdapter = new CustomApiDomainAdapter(undefined, undefined, rateLimiter);

    const mockPrisma: any = {};
    const crm = new CrmDomainAdapter(mockPrisma);
    const sales = new SalesDomainAdapter(mockPrisma);
    const marketing = new MarketingDomainAdapter(mockPrisma);
    const finance = new FinanceDomainAdapter(mockPrisma);
    const support = new SupportDomainAdapter(mockPrisma);
    const operations = new OperationsDomainAdapter(mockPrisma);
    const hr = new HrDomainAdapter(mockPrisma);

    adapterRegistry = new EnterpriseWorkflowAdapterRegistryService(
      crm,
      sales,
      marketing,
      finance,
      support,
      operations,
      customApiAdapter,
      hr,
    );
    adapterRegistry.onModuleInit();
  });

  describe('1. Comprehensive SSRF Protection & Private CIDR Blocking', () => {
    it('blocks AWS metadata endpoint 169.254.169.254', async () => {
      const result = await customApiAdapter.executeAction(
        'http_request',
        { url: 'http://169.254.169.254/latest/meta-data/' },
        context,
      );
      expect(result.success).toBe(false);
      expect(result.errorCode).toBe(ACTION_ERROR_CODE.SSRF_RESTRICTION);
      expect(result.error).toContain('SSRF protection policy');
    });

    it('blocks Google Cloud metadata endpoint metadata.google.internal', async () => {
      const result = await customApiAdapter.executeAction(
        'http_request',
        { url: 'http://metadata.google.internal/computeMetadata/v1/' },
        context,
      );
      expect(result.success).toBe(false);
      expect(result.errorCode).toBe(ACTION_ERROR_CODE.SSRF_RESTRICTION);
    });

    it('blocks loopback IP addresses (127.0.0.0/8, localhost)', async () => {
      const loopbacks = [
        'http://127.0.0.1:8080/admin',
        'http://127.20.10.5/api',
        'http://localhost:3000/metrics',
        'http://app.localhost:5000',
        'http://0.0.0.0:8000',
      ];

      for (const targetUrl of loopbacks) {
        const result = await customApiAdapter.executeAction(
          'http_request',
          { url: targetUrl },
          context,
        );
        expect(result.success).toBe(false);
        expect(result.errorCode).toBe(ACTION_ERROR_CODE.SSRF_RESTRICTION);
      }
    });

    it('blocks private network RFC 1918 subnets (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16)', async () => {
      const privateIps = [
        'http://10.0.0.1/internal',
        'http://10.254.10.99:9200',
        'http://172.16.0.1/dashboard',
        'http://172.24.100.5/db',
        'http://172.31.255.254/status',
        'http://192.168.1.1/router',
        'http://192.168.100.200:5432',
      ];

      for (const targetUrl of privateIps) {
        const result = await customApiAdapter.executeAction(
          'http_request',
          { url: targetUrl },
          context,
        );
        expect(result.success).toBe(false);
        expect(result.errorCode).toBe(ACTION_ERROR_CODE.SSRF_RESTRICTION);
      }
    });

    it('allows valid public external API endpoints', async () => {
      const publicUrls = [
        'https://api.stripe.com/v1/charges',
        'https://api.sendgrid.com/v3/mail/send',
        'https://api.hubapi.com/crm/v3/objects/contacts',
      ];

      for (const targetUrl of publicUrls) {
        const result = await customApiAdapter.executeAction(
          'http_request',
          { url: targetUrl, method: 'POST', body: { test: true } },
          context,
        );
        expect(result.success).toBe(true);
        expect(result.data!.statusCode).toBe(200);
      }
    });
  });

  describe('2. Rate Limiting Token Bucket Subsystem', () => {
    it('allows requests within capacity and blocks bursts exceeding rate limit', () => {
      const key = `test_rate_bucket_${Date.now()}`;
      const maxTokens = 5;

      // Consume all 5 tokens
      for (let i = 0; i < maxTokens; i++) {
        const check = rateLimiter.checkLimit(key, maxTokens, 60);
        expect(check.allowed).toBe(true);
      }

      // 6th request must be rejected
      const blocked = rateLimiter.checkLimit(key, maxTokens, 60);
      expect(blocked.allowed).toBe(false);
      expect(blocked.remaining).toBe(0);
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    });

    it('integrates rate limiting into CustomApiDomainAdapter', async () => {
      const rateLimitKey = `org:${TENANT_ID}:custom_api:http_request`;
      // Artificially deplete bucket
      for (let i = 0; i < 120; i++) {
        rateLimiter.checkLimit(rateLimitKey, 120, 60);
      }

      const result = await customApiAdapter.executeAction(
        'http_request',
        { url: 'https://api.stripe.com/v1/customers' },
        context,
      );
      expect(result.success).toBe(false);
      expect(result.errorCode).toBe(ACTION_ERROR_CODE.RATE_LIMIT_ERROR);
      expect(result.error).toContain('Rate limit exceeded');
    });
  });

  describe('3. Action Versioning, Compatibility & Deprecation', () => {
    it('validates compatible action version requirements', () => {
      const compat = adapterRegistry.validateVersionCompatibility('crm', 'update_lead_score', '1.0.0');
      expect(compat.compatible).toBe(true);
      expect(compat.currentVersion).toBe('1.0.0');
    });

    it('rejects incompatible major version requests', () => {
      const incompat = adapterRegistry.validateVersionCompatibility('crm', 'update_lead_score', '2.0.0');
      expect(incompat.compatible).toBe(false);
      expect(incompat.message).toContain('incompatible');
    });

    it('validates action output schema conformity and reports missing fields', () => {
      // Good output
      const valid = adapterRegistry.validateActionOutput('sales', 'create_quotation', {
        quoteId: 'qt_1',
        quoteNumber: 'QT-2026-001',
        amount: 5000,
        status: 'draft',
      });
      expect(valid.valid).toBe(true);
      expect(valid.warnings).toHaveLength(0);

      // Missing expected field
      const invalid = adapterRegistry.validateActionOutput('sales', 'create_quotation', {
        amount: 5000,
        // quoteId and quoteNumber missing
      });
      expect(invalid.valid).toBe(false);
      expect(invalid.warnings.length).toBeGreaterThan(0);
    });

    it('enforces role-based action permission checks', () => {
      // Finance actions require 'finance.write'
      const unauth = adapterRegistry.checkActionPermissions('finance', 'create_invoice', ['sales.read']);
      expect(unauth.permitted).toBe(false);
      expect(unauth.missingPermissions).toContain('finance.write');

      const auth = adapterRegistry.checkActionPermissions('finance', 'create_invoice', ['finance.write']);
      expect(auth.permitted).toBe(true);

      // Admin wildcard always permitted
      const adminAuth = adapterRegistry.checkActionPermissions('finance', 'create_invoice', ['admin']);
      expect(adminAuth.permitted).toBe(true);
    });
  });
});
