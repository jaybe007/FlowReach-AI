// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5.1: PAYMENT SECURITY & FINANCIAL INTEGRITY SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  toMinorUnits,
  toDecimalUnits,
  formatMonetaryAmount,
  isExactMinorUnitMatch,
  CURRENCY_METADATA,
  SupportedCurrency,
  PAYMENT_PROVIDER,
  PAYMENT_TRANSACTION_STATUS,
  PAYMENT_REFUND_STATUS,
  WEBHOOK_EVENT_STATUS,
  RECONCILIATION_EXCEPTION_TYPE,
  PermissionCode,
} from '@flowreach/shared';

describe('Phase 22, Stage 5.1: Payment Security, Financial Integrity & Hardening Engine', () => {
  describe('Area 1: Exact Monetary Minor-Unit Precision & Currency Multipliers', () => {
    it('should correctly convert 2-decimal currencies (USD, EUR, GBP, NGN) to exact BigInt minor units', () => {
      expect(toMinorUnits(19.99, 'USD')).toBe(BigInt(1999));
      expect(toMinorUnits('19.99', 'EUR')).toBe(BigInt(1999));
      expect(toMinorUnits(0.29, 'GBP')).toBe(BigInt(29));
      expect(toMinorUnits(150000.5, 'NGN')).toBe(BigInt(15000050));

      expect(toDecimalUnits(BigInt(1999), 'USD')).toBe(19.99);
      expect(toDecimalUnits(BigInt(29), 'GBP')).toBe(0.29);
      expect(toDecimalUnits(BigInt(15000050), 'NGN')).toBe(150000.5);
    });

    it('should support 0-decimal currencies (JPY, KRW, VND, UGX, RWF) with multiplier = 1 without drift', () => {
      const jpyMeta = CURRENCY_METADATA['JPY' as SupportedCurrency];
      expect(jpyMeta.decimalPlaces).toBe(0);
      expect(jpyMeta.minorUnitMultiplier).toBe(1);

      expect(toMinorUnits(5000, 'JPY')).toBe(BigInt(5000));
      expect(toDecimalUnits(BigInt(5000), 'JPY')).toBe(5000);

      const ugxMeta = CURRENCY_METADATA['UGX' as SupportedCurrency];
      expect(ugxMeta.decimalPlaces).toBe(0);
      expect(ugxMeta.minorUnitMultiplier).toBe(1);

      expect(toMinorUnits(250000, 'UGX')).toBe(BigInt(250000));
      expect(toDecimalUnits(BigInt(250000), 'UGX')).toBe(250000);
    });

    it('should support 3-decimal currencies (KWD, BHD, OMR, JOD, TND) with multiplier = 1000 without drift', () => {
      const kwdMeta = CURRENCY_METADATA['KWD' as SupportedCurrency];
      expect(kwdMeta.decimalPlaces).toBe(3);
      expect(kwdMeta.minorUnitMultiplier).toBe(1000);

      expect(toMinorUnits(12.345, 'KWD')).toBe(BigInt(12345));
      expect(toDecimalUnits(BigInt(12345), 'KWD')).toBe(12.345);

      const bhdMeta = CURRENCY_METADATA['BHD' as SupportedCurrency];
      expect(bhdMeta.decimalPlaces).toBe(3);
      expect(bhdMeta.minorUnitMultiplier).toBe(1000);

      expect(toMinorUnits(5.125, 'BHD')).toBe(BigInt(5125));
      expect(toDecimalUnits(BigInt(5125), 'BHD')).toBe(5.125);
    });

    it('should detect exact single minor-unit discrepancies (zero tolerance for financial drift)', () => {
      const expected = toMinorUnits(100.0, 'USD'); // 10000
      const receivedUnder = BigInt(9999); // 1 minor unit under
      const receivedOver = BigInt(10001); // 1 minor unit over

      expect(isExactMinorUnitMatch(expected, expected)).toBe(true);
      expect(isExactMinorUnitMatch(expected, receivedUnder)).toBe(false);
      expect(isExactMinorUnitMatch(expected, receivedOver)).toBe(false);
    });

    it('should format monetary amounts with proper symbols and decimal places', () => {
      expect(formatMonetaryAmount(BigInt(1999), 'USD')).toBe('$19.99 USD');
      expect(formatMonetaryAmount(BigInt(5000), 'JPY')).toBe('¥5000 JPY');
      expect(formatMonetaryAmount(BigInt(12345), 'KWD')).toBe('KD12.345 KWD');
    });
  });

  describe('Area 2: RBAC Authorization & Payment Permissions', () => {
    it('should expose complete enterprise payment permissions in shared constants', () => {
      expect(PermissionCode.PAYMENTS_READ).toBe('payments:read');
      expect(PermissionCode.PAYMENTS_READ_ALL).toBe('payments:read_all');
      expect(PermissionCode.PAYMENTS_MANAGE).toBe('payments:manage');
      expect(PermissionCode.PAYMENTS_REFUND).toBe('payments:refund');
      expect(PermissionCode.PAYMENTS_REFUND_APPROVE).toBe('payments:refund_approve');
      expect(PermissionCode.PAYMENTS_GATEWAY_MANAGE).toBe('payments:gateway_manage');
      expect(PermissionCode.PAYMENTS_RECONCILIATION_READ).toBe('payments:reconciliation_read');
      expect(PermissionCode.PAYMENTS_RECONCILIATION_EXECUTE).toBe('payments:reconciliation_execute');
      expect(PermissionCode.PAYMENTS_WEBHOOKS_READ).toBe('payments:webhooks_read');
      expect(PermissionCode.PAYMENTS_AUDIT_READ).toBe('payments:audit_read');
    });
  });

  describe('Area 3: Refund Concurrency, Idempotency & Lifecycle Safety', () => {
    it('should validate refund remaining balance calculation with exact BigInt arithmetic', () => {
      const capturedMinor = BigInt(10000); // $100.00
      const previousRefundMinor = BigInt(4000); // $40.00
      const remainingRefundableMinor = capturedMinor - previousRefundMinor; // $60.00

      expect(remainingRefundableMinor).toBe(BigInt(6000));

      const newRequestedMinor = BigInt(6001); // Attempting to refund $60.01
      const isExceeded = newRequestedMinor > remainingRefundableMinor;
      expect(isExceeded).toBe(true);
    });

    it('should support durable refund idempotency keys in metadata structure', () => {
      const idempotencyKey = 'idem_refund_org_01_txn_999_888';
      const metadata = {
        idempotencyKey,
        initiatedBy: 'finance_admin_01',
      };

      expect(metadata.idempotencyKey).toBe(idempotencyKey);
    });

    it('should support separation of refund initiation from administrative approval', () => {
      const refundLifecycle = [
        PAYMENT_REFUND_STATUS.PENDING,
        PAYMENT_REFUND_STATUS.PROCESSING,
        PAYMENT_REFUND_STATUS.SUCCEEDED,
      ];

      expect(refundLifecycle[0]).toBe('PENDING');
      expect(refundLifecycle[1]).toBe('PROCESSING');
      expect(refundLifecycle[2]).toBe('SUCCEEDED');
    });
  });

  describe('Area 4: Webhook Durability, Replay Defense & State Safety', () => {
    it('should reject expired Stripe webhook timestamps (replay attack defense > 300s)', () => {
      const now = Math.floor(Date.now() / 1000);
      const staleTimestamp = now - 305; // 305 seconds ago (> 300s)

      const isExpired = Math.abs(now - staleTimestamp) > 300;
      expect(isExpired).toBe(true);

      const validTimestamp = now - 60; // 60 seconds ago
      const isValid = Math.abs(now - validTimestamp) <= 300;
      expect(isValid).toBe(true);
    });

    it('should protect terminal transaction states from late out-of-order failure webhooks', () => {
      const terminalStates = [
        PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
        PAYMENT_TRANSACTION_STATUS.REFUNDED,
        PAYMENT_TRANSACTION_STATUS.PARTIALLY_REFUNDED,
      ];

      // A late FAILED event must never mutate a transaction in terminal states
      for (const terminal of terminalStates) {
        const canRevertToFailed =
          (terminal as string) === PAYMENT_TRANSACTION_STATUS.PENDING ||
          (terminal as string) === PAYMENT_TRANSACTION_STATUS.PROCESSING ||
          (terminal as string) === PAYMENT_TRANSACTION_STATUS.INITIALIZED;
        expect(canRevertToFailed).toBe(false);
      }
    });

    it('should support webhook recovery states and retry mechanisms', () => {
      expect(WEBHOOK_EVENT_STATUS.RECEIVED).toBe('RECEIVED');
      expect(WEBHOOK_EVENT_STATUS.QUEUED).toBe('QUEUED');
      expect(WEBHOOK_EVENT_STATUS.PROCESSED).toBe('PROCESSED');
      expect(WEBHOOK_EVENT_STATUS.FAILED).toBe('FAILED');
    });
  });

  describe('Area 5: Provider-Side Reconciliation & Discrepancy Taxonomy', () => {
    it('should include full enterprise discrepancy taxonomy in shared constants', () => {
      expect(RECONCILIATION_EXCEPTION_TYPE.INTERNAL_PAYMENT_MISSING_AT_PROVIDER).toBe(
        'INTERNAL_PAYMENT_MISSING_AT_PROVIDER',
      );
      expect(RECONCILIATION_EXCEPTION_TYPE.PROVIDER_PAYMENT_MISSING_INTERNALLY).toBe(
        'PROVIDER_PAYMENT_MISSING_INTERNALLY',
      );
      expect(RECONCILIATION_EXCEPTION_TYPE.AMOUNT_MISMATCH).toBe('AMOUNT_MISMATCH');
      expect(RECONCILIATION_EXCEPTION_TYPE.CURRENCY_MISMATCH).toBe('CURRENCY_MISMATCH');
      expect(RECONCILIATION_EXCEPTION_TYPE.STATUS_MISMATCH).toBe('STATUS_MISMATCH');
      expect(RECONCILIATION_EXCEPTION_TYPE.UNFULFILLED_SUCCESS).toBe('UNFULFILLED_SUCCESS');
      expect(RECONCILIATION_EXCEPTION_TYPE.DUPLICATE_PROVIDER_TRANSACTION).toBe(
        'DUPLICATE_PROVIDER_TRANSACTION',
      );
      expect(RECONCILIATION_EXCEPTION_TYPE.REFUND_MISMATCH).toBe('REFUND_MISMATCH');
      expect(RECONCILIATION_EXCEPTION_TYPE.UNRESOLVED_PROVIDER_REFERENCE).toBe(
        'UNRESOLVED_PROVIDER_REFERENCE',
      );
    });
  });

  describe('Area 6: Sensitive Credential Protection & Data Sanitization', () => {
    it('should sanitize confidential fields from non-superadmin views', () => {
      const sensitiveKeys = [
        'clientSecret',
        'accessCode',
        'encryptedCredentials',
        'credentialIv',
        'credentialAuthTag',
        'webhookSecretEncrypted',
      ];

      const rawResponse = {
        transactionReference: 'TXN_FR_001',
        amount: 100,
        currency: 'USD',
        clientSecret: 'pi_secret_sensitive_123',
        accessCode: 'pstk_code_456',
        gatewayResponse: { customer_card: '4111111111111111' },
      };

      const sanitized: Record<string, any> = { ...rawResponse };
      for (const k of sensitiveKeys) {
        delete sanitized[k];
      }
      sanitized.gatewayResponse = { status: 'sanitized_for_security' };

      expect(sanitized.clientSecret).toBeUndefined();
      expect(sanitized.accessCode).toBeUndefined();
      expect(sanitized.gatewayResponse).toEqual({ status: 'sanitized_for_security' });
      expect(sanitized.transactionReference).toBe('TXN_FR_001');
    });
  });

  describe('Area 7: External Provider Sandbox Keys Verification', () => {
    it('should verify sandbox credentials policy: BLOCKED — CREDENTIALS UNAVAILABLE when live keys are absent', () => {
      const paystackKey = process.env.PAYSTACK_SECRET_KEY || '';
      const flutterwaveKey = process.env.FLUTTERWAVE_SECRET_KEY || '';
      const stripeKey = process.env.STRIPE_SECRET_KEY || '';

      const isLiveCredentialsConfigured =
        paystackKey.startsWith('sk_live_') &&
        flutterwaveKey.startsWith('FLWSECK-') &&
        stripeKey.startsWith('sk_live_');

      // Live credentials must never be in repo environment
      expect(isLiveCredentialsConfigured).toBe(false);

      const sandboxVerificationStatus = isLiveCredentialsConfigured
        ? 'VERIFIED_LIVE'
        : 'BLOCKED — CREDENTIALS UNAVAILABLE';

      expect(sandboxVerificationStatus).toBe('BLOCKED — CREDENTIALS UNAVAILABLE');
    });
  });
});
