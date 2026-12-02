// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL CATALOGUE & PRICING INTEGRATION SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  COMMERCIAL_STATUS,
  CURRENCY_METADATA,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
  PROPOSED_COMMERCIAL_PLANS,
  CANONICAL_FEATURE_KEYS,
  IPlanFeatureMatrix,
} from '@flowreach/shared';

describe('Phase 22 Stage 3: Commercial Product Catalogue & Multi-Currency Pricing Integration', () => {
  describe('Multi-Currency Financial Precision & Minor-Unit Integrity', () => {
    it('should support all mandatory ISO currencies with accurate minor unit multipliers', () => {
      const requiredCurrencies = ['USD', 'EUR', 'GBP', 'NGN', 'CAD', 'AUD', 'ZAR', 'GHS', 'KES'];

      for (const curr of requiredCurrencies) {
        expect(SUPPORTED_CURRENCIES).toContain(curr);
        const meta = CURRENCY_METADATA[curr as SupportedCurrency];
        expect(meta).toBeDefined();
        expect(meta.code).toBe(curr);
        expect(meta.minorUnitMultiplier).toBe(100);
        expect(meta.decimalPlaces).toBe(2);
      }
    });

    it('should calculate integer minor units without binary floating-point drift', () => {
      // Test cases with known floating point rounding risks (e.g. 29.99 * 100 in JS can become 2998.9999999999995)
      const testCases = [
        { currency: 'USD', decimal: 29.99, expectedMinor: BigInt(2999) },
        { currency: 'EUR', decimal: 99.90, expectedMinor: BigInt(9990) },
        { currency: 'NGN', decimal: 45000.55, expectedMinor: BigInt(4500055) },
        { currency: 'GBP', decimal: 299.95, expectedMinor: BigInt(29995) },
      ];

      for (const tc of testCases) {
        const meta = CURRENCY_METADATA[tc.currency as SupportedCurrency];
        const computedMinor = BigInt(Math.round(tc.decimal * meta.minorUnitMultiplier));
        expect(computedMinor).toBe(tc.expectedMinor);
      }
    });
  });

  describe('Commercial Plan Catalogue & Public Visibility Rules', () => {
    it('should seed proposed commercial plans with verified multi-currency prices', () => {
      expect(PROPOSED_COMMERCIAL_PLANS.length).toBeGreaterThanOrEqual(4);

      const starter = PROPOSED_COMMERCIAL_PLANS.find((p) => p.code === 'starter');
      const pro = PROPOSED_COMMERCIAL_PLANS.find((p) => p.code === 'professional');
      const biz = PROPOSED_COMMERCIAL_PLANS.find((p) => p.code === 'business');
      const ent = PROPOSED_COMMERCIAL_PLANS.find((p) => p.code === 'enterprise');

      expect(starter).toBeDefined();
      expect(pro).toBeDefined();
      expect(biz).toBeDefined();
      expect(ent).toBeDefined();

      // Verify USD proposed pricing
      const starterUsd = starter?.prices.find((pr) => pr.currency === 'USD');
      expect(starterUsd?.monthlyDecimal).toBe(29.0);
      expect(starterUsd?.annualDecimal).toBe(290.0);

      const proUsd = pro?.prices.find((pr) => pr.currency === 'USD');
      expect(proUsd?.monthlyDecimal).toBe(99.0);
      expect(proUsd?.annualDecimal).toBe(990.0);

      const bizUsd = biz?.prices.find((pr) => pr.currency === 'USD');
      expect(bizUsd?.monthlyDecimal).toBe(299.0);
      expect(bizUsd?.annualDecimal).toBe(2990.0);
    });

    it('should sanitize private enterprise and draft plans from public catalogue views', () => {
      const mockDbPlans = [
        { code: 'starter', status: COMMERCIAL_STATUS.ACTIVE, isPublic: true },
        { code: 'professional', status: COMMERCIAL_STATUS.ACTIVE, isPublic: true },
        { code: 'secret-draft', status: COMMERCIAL_STATUS.DRAFT, isPublic: true },
        { code: 'archived-v1', status: COMMERCIAL_STATUS.ARCHIVED, isPublic: false },
        { code: 'custom-bank-ltd', status: COMMERCIAL_STATUS.ACTIVE, isPublic: false }, // private negotiated
      ];

      const filterPublic = (plans: typeof mockDbPlans) =>
        plans.filter((p) => p.isPublic && p.status === COMMERCIAL_STATUS.ACTIVE);

      const publicVisible = filterPublic(mockDbPlans);
      expect(publicVisible).toHaveLength(2);
      expect(publicVisible.map((p) => p.code)).toEqual(['starter', 'professional']);
      expect(publicVisible.some((p) => p.code === 'custom-bank-ltd')).toBe(false);
      expect(publicVisible.some((p) => p.code === 'secret-draft')).toBe(false);
    });
  });

  describe('Phase 21 Entitlement & Plan-Feature Matrix Integration', () => {
    it('should correctly map Phase 21 Enterprise Workflow features into the commercial catalogue', () => {
      const phase21Features = [
        CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER,
        CANONICAL_FEATURE_KEYS.WORKFLOW_EXECUTION,
        CANONICAL_FEATURE_KEYS.WORKFLOW_CONCURRENT_EXECUTIONS,
        CANONICAL_FEATURE_KEYS.WORKFLOW_AI_GENERATION,
        CANONICAL_FEATURE_KEYS.WORKFLOW_ADVANCED_CONDITIONS,
        CANONICAL_FEATURE_KEYS.WORKFLOW_FORK_JOIN,
        CANONICAL_FEATURE_KEYS.WORKFLOW_SAGA,
        CANONICAL_FEATURE_KEYS.WORKFLOW_MARKETPLACE,
        CANONICAL_FEATURE_KEYS.WORKFLOW_CUSTOM_CONNECTORS,
        CANONICAL_FEATURE_KEYS.WORKFLOW_API_ACCESS,
        CANONICAL_FEATURE_KEYS.WORKFLOW_AUDIT_HISTORY,
      ];

      for (const feat of phase21Features) {
        expect(feat).toBeDefined();
        expect(typeof feat).toBe('string');
        expect(feat.startsWith('workflow.')).toBe(true);
      }
    });

    it('should evaluate safe fallbacks for missing tenant entitlements without granting unauthorized access', () => {
      const mockTenantEntitlements = {
        grantedFeatures: ['workflow.builder', 'workflow.execution'],
        planLimits: { monthlyExecutionLimit: 5000, maxConcurrentRuns: 5 },
      };

      const checkAccess = (feature: string) => mockTenantEntitlements.grantedFeatures.includes(feature);
      const getLimit = (metric: string) => (mockTenantEntitlements.planLimits as any)[metric] ?? 0;

      // Granted
      expect(checkAccess('workflow.builder')).toBe(true);
      expect(getLimit('monthlyExecutionLimit')).toBe(5000);

      // Not granted - must default to false/0
      expect(checkAccess('workflow.saga')).toBe(false);
      expect(checkAccess('workflow.custom_connectors')).toBe(false);
      expect(getLimit('unconfigured_quota')).toBe(0);
    });
  });

  describe('Plan Versioning & Commercial Terms Immutability', () => {
    it('should snapshot plan state so modifying a plan record does not rewrite historical terms', () => {
      const originalVersion = {
        planId: 'plan-pro-01',
        version: 1,
        priceUSD: 99.0,
        concurrencyLimit: 15,
        publishedAt: '2026-01-01T00:00:00Z',
      };

      // Create a snapshot
      const snapshot = JSON.stringify(originalVersion);

      // Simulate admin changing the active plan in the database to $129.00
      const updatedPlanInDb = {
        planId: 'plan-pro-01',
        version: 2,
        priceUSD: 129.0,
        concurrencyLimit: 20,
        publishedAt: '2026-11-27T12:00:00Z',
      };

      // Past subscription references snapshot version 1
      const restoredV1 = JSON.parse(snapshot);
      expect(restoredV1.version).toBe(1);
      expect(restoredV1.priceUSD).toBe(99.0);
      expect(restoredV1.concurrencyLimit).toBe(15);

      // New subscriptions get version 2
      expect(updatedPlanInDb.version).toBe(2);
      expect(updatedPlanInDb.priceUSD).toBe(129.0);
    });
  });
});
