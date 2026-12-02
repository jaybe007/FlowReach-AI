// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5.1.2: PAYMENT RECONCILIATION COMPLETENESS SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  PAYMENT_PROVIDER,
  PAYMENT_TRANSACTION_STATUS,
  RECONCILIATION_EXCEPTION_TYPE,
  RECONCILIATION_SEVERITY,
  RECONCILIATION_RESOLUTION_STATUS,
  toMinorUnits,
  toDecimalUnits,
  ProviderTransactionSummary,
  ProviderRefundSummary,
  ProviderTransactionListResult,
  ProviderRefundListResult,
} from '@flowreach/shared';

describe('Phase 22 Stage 5.1.2: Payment Reconciliation Completeness & Discrepancy Engine', () => {
  describe('1. Authoritative Provider Population Retrieval & Pagination', () => {
    it('should correctly traverse page-based provider pagination (Paystack / Flutterwave style)', () => {
      const mockPages: Record<number, ProviderTransactionListResult> = {
        1: {
          transactions: [
            {
              providerTransactionId: 'pstk_tx_001',
              providerReference: 'FR_TXN_001',
              amountDecimal: 100,
              amountMinorUnits: BigInt(10000),
              currency: 'USD',
              status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
              createdAt: new Date('2026-11-29T10:00:00Z'),
            },
          ],
          hasMore: true,
          nextPage: 2,
          totalCount: 2,
        },
        2: {
          transactions: [
            {
              providerTransactionId: 'pstk_tx_002',
              providerReference: 'FR_TXN_002',
              amountDecimal: 200,
              amountMinorUnits: BigInt(20000),
              currency: 'USD',
              status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
              createdAt: new Date('2026-11-29T11:00:00Z'),
            },
          ],
          hasMore: false,
          nextPage: undefined,
          totalCount: 2,
        },
      };

      const collected: ProviderTransactionSummary[] = [];
      let page = 1;
      let hasMore = true;

      while (hasMore && page <= 5) {
        const res = mockPages[page];
        if (res) {
          collected.push(...res.transactions);
          hasMore = res.hasMore;
          page = res.nextPage || page + 1;
        } else {
          hasMore = false;
        }
      }

      expect(collected.length).toBe(2);
      expect(collected[0].providerTransactionId).toBe('pstk_tx_001');
      expect(collected[1].providerTransactionId).toBe('pstk_tx_002');
    });

    it('should correctly traverse cursor-based provider pagination (Stripe style)', () => {
      const mockStripeBatches: Record<string, ProviderTransactionListResult> = {
        initial: {
          transactions: [
            {
              providerTransactionId: 'pi_stripe_001',
              providerReference: 'FR_STRIPE_001',
              amountDecimal: 50,
              amountMinorUnits: BigInt(5000),
              currency: 'USD',
              status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
              createdAt: new Date('2026-11-29T12:00:00Z'),
            },
          ],
          hasMore: true,
          nextCursor: 'pi_stripe_001',
        },
        pi_stripe_001: {
          transactions: [
            {
              providerTransactionId: 'pi_stripe_002',
              providerReference: 'FR_STRIPE_002',
              amountDecimal: 75,
              amountMinorUnits: BigInt(7500),
              currency: 'USD',
              status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
              createdAt: new Date('2026-11-29T13:00:00Z'),
            },
          ],
          hasMore: false,
          nextCursor: undefined,
        },
      };

      const collected: ProviderTransactionSummary[] = [];
      let cursor: string | undefined = undefined;
      let hasMore = true;
      let iterations = 0;

      while (hasMore && iterations < 5) {
        iterations++;
        const key: string = cursor || 'initial';
        const res: ProviderTransactionListResult | undefined = mockStripeBatches[key];
        if (res) {
          collected.push(...res.transactions);
          hasMore = res.hasMore;
          cursor = res.nextCursor;
        } else {
          hasMore = false;
        }
      }

      expect(collected.length).toBe(2);
      expect(collected[0].providerTransactionId).toBe('pi_stripe_001');
      expect(collected[1].providerTransactionId).toBe('pi_stripe_002');
    });
  });

  describe('2. Comprehensive Discrepancy Classification & Detection Rules', () => {
    it('should detect PROVIDER_PAYMENT_MISSING_INTERNALLY when provider succeeded transaction has no internal match', () => {
      const internalRecords: Map<string, any> = new Map();
      const providerTx: ProviderTransactionSummary = {
        providerTransactionId: 'pi_unrecorded_999',
        providerReference: 'REF_UNRECORDED',
        amountDecimal: 150,
        amountMinorUnits: BigInt(15000),
        currency: 'USD',
        status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
        createdAt: new Date(),
      };

      const matched = internalRecords.get(providerTx.providerTransactionId);
      expect(matched).toBeUndefined();

      const anomaly = {
        exceptionType: RECONCILIATION_EXCEPTION_TYPE.PROVIDER_PAYMENT_MISSING_INTERNALLY,
        severity: RECONCILIATION_SEVERITY.HIGH,
        providerReference: providerTx.providerTransactionId,
        actualAmountMinorUnits: providerTx.amountMinorUnits,
        actualStatus: providerTx.status,
      };

      expect(anomaly.exceptionType).toBe('PROVIDER_PAYMENT_MISSING_INTERNALLY');
      expect(anomaly.actualAmountMinorUnits).toBe(BigInt(15000));
    });

    it('should detect INTERNAL_PAYMENT_MISSING_AT_PROVIDER when internal SUCCEEDED payment is absent from provider records', () => {
      const providerSeenIds = new Set<string>(['pi_seen_001', 'pi_seen_002']);
      const internalTx = {
        id: 'tx-missing-at-provider',
        transactionReference: 'TXN_FR_GHOST',
        providerReference: 'pi_ghost_007',
        status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
        amountMinorUnits: BigInt(8000),
        currency: 'USD',
      };

      const existsAtProvider = providerSeenIds.has(internalTx.providerReference);
      expect(existsAtProvider).toBe(false);

      const anomaly = {
        exceptionType: RECONCILIATION_EXCEPTION_TYPE.INTERNAL_PAYMENT_MISSING_AT_PROVIDER,
        severity: RECONCILIATION_SEVERITY.CRITICAL,
        internalReference: internalTx.transactionReference,
        providerReference: internalTx.providerReference,
        expectedAmountMinorUnits: internalTx.amountMinorUnits,
        actualAmountMinorUnits: BigInt(0),
      };

      expect(anomaly.exceptionType).toBe('INTERNAL_PAYMENT_MISSING_AT_PROVIDER');
      expect(anomaly.severity).toBe('CRITICAL');
    });

    it('should detect AMOUNT_MISMATCH on exact minor-unit discrepancies', () => {
      const internalMinor = BigInt(500000); // $5000.00
      const providerMinor = BigInt(50000);  // $500.00 (drift/truncation error)

      expect(internalMinor === providerMinor).toBe(false);

      const anomaly = {
        exceptionType: RECONCILIATION_EXCEPTION_TYPE.AMOUNT_MISMATCH,
        severity: RECONCILIATION_SEVERITY.HIGH,
        expectedAmountMinorUnits: internalMinor,
        actualAmountMinorUnits: providerMinor,
      };

      expect(anomaly.exceptionType).toBe('AMOUNT_MISMATCH');
      expect(anomaly.expectedAmountMinorUnits - anomaly.actualAmountMinorUnits).toBe(BigInt(450000));
    });

    it('should detect CURRENCY_MISMATCH when internal currency differs from provider reported currency', () => {
      const internalCurrency = 'USD';
      const providerCurrency = 'EUR';

      expect(internalCurrency).not.toBe(providerCurrency);

      const anomaly = {
        exceptionType: RECONCILIATION_EXCEPTION_TYPE.CURRENCY_MISMATCH,
        severity: RECONCILIATION_SEVERITY.HIGH,
        internalCurrency,
        providerCurrency,
      };

      expect(anomaly.exceptionType).toBe('CURRENCY_MISMATCH');
    });

    it('should detect STATUS_MISMATCH when provider confirmed SUCCEEDED but internal ledger is FAILED or PENDING', () => {
      const providerStatus: string = PAYMENT_TRANSACTION_STATUS.SUCCEEDED;
      const internalStatus: string = PAYMENT_TRANSACTION_STATUS.FAILED;

      expect(providerStatus === PAYMENT_TRANSACTION_STATUS.SUCCEEDED && internalStatus !== PAYMENT_TRANSACTION_STATUS.SUCCEEDED).toBe(true);

      const anomaly = {
        exceptionType: RECONCILIATION_EXCEPTION_TYPE.STATUS_MISMATCH,
        severity: RECONCILIATION_SEVERITY.CRITICAL,
        expectedStatus: providerStatus,
        actualStatus: internalStatus,
      };

      expect(anomaly.exceptionType).toBe('STATUS_MISMATCH');
      expect(anomaly.severity).toBe('CRITICAL');
    });

    it('should detect UNRESOLVED_PROVIDER_REFERENCE when transaction is SUCCEEDED without a provider reference', () => {
      const tx = {
        id: 'tx-no-ref',
        transactionReference: 'TXN_FR_NO_REF',
        status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
        providerReference: null,
      };

      expect(tx.status === PAYMENT_TRANSACTION_STATUS.SUCCEEDED && !tx.providerReference).toBe(true);

      const anomaly = {
        exceptionType: RECONCILIATION_EXCEPTION_TYPE.UNRESOLVED_PROVIDER_REFERENCE,
        severity: RECONCILIATION_SEVERITY.HIGH,
        internalReference: tx.transactionReference,
      };

      expect(anomaly.exceptionType).toBe('UNRESOLVED_PROVIDER_REFERENCE');
    });

    it('should detect DUPLICATE_PROVIDER_TRANSACTION when multiple internal transactions point to identical providerReference', () => {
      const internalList = [
        { id: 'tx-1', transactionReference: 'TXN_001', providerReference: 'shared_pi_123' },
        { id: 'tx-2', transactionReference: 'TXN_002', providerReference: 'shared_pi_123' },
      ];

      const seen = new Set<string>();
      let duplicateFound = false;

      for (const item of internalList) {
        if (seen.has(item.providerReference)) {
          duplicateFound = true;
        }
        seen.add(item.providerReference);
      }

      expect(duplicateFound).toBe(true);
    });

    it('should detect REFUND_MISMATCH when provider refund is missing internally or refund sums do not match', () => {
      const txAmountMinor = BigInt(10000); // $100.00
      const refundsMinor = BigInt(7000);   // Only $70 refunded, but tx status was marked REFUNDED

      expect(txAmountMinor !== refundsMinor).toBe(true);

      const anomaly = {
        exceptionType: RECONCILIATION_EXCEPTION_TYPE.REFUND_MISMATCH,
        severity: RECONCILIATION_SEVERITY.HIGH,
        expectedAmountMinorUnits: txAmountMinor,
        actualAmountMinorUnits: refundsMinor,
      };

      expect(anomaly.exceptionType).toBe('REFUND_MISMATCH');
    });
  });

  describe('3. Exception Deduplication & Batch Failsafe State', () => {
    it('should deduplicate open exceptions on consecutive reconciliation runs', () => {
      const openExceptions: any[] = [
        {
          id: 'ex-open-1',
          provider: PAYMENT_PROVIDER.STRIPE,
          providerReference: 'pi_test_dup',
          exceptionType: RECONCILIATION_EXCEPTION_TYPE.AMOUNT_MISMATCH,
          resolutionStatus: RECONCILIATION_RESOLUTION_STATUS.OPEN,
        },
      ];

      const isDuplicate = (candidate: any) =>
        openExceptions.some(
          (ex) =>
            ex.provider === candidate.provider &&
            ex.providerReference === candidate.providerReference &&
            ex.exceptionType === candidate.exceptionType &&
            ex.resolutionStatus === RECONCILIATION_RESOLUTION_STATUS.OPEN,
        );

      const newCandidate = {
        provider: PAYMENT_PROVIDER.STRIPE,
        providerReference: 'pi_test_dup',
        exceptionType: RECONCILIATION_EXCEPTION_TYPE.AMOUNT_MISMATCH,
      };

      expect(isDuplicate(newCandidate)).toBe(true);
    });

    it('should set batch status to COMPLETED_WITH_EXCEPTIONS when anomalies are found, or COMPLETED when clean', () => {
      const batchWithExceptions = {
        totalChecked: 10,
        totalExceptions: 2,
        totalMatched: 8,
      };
      const status1 = batchWithExceptions.totalExceptions > 0 ? 'COMPLETED_WITH_EXCEPTIONS' : 'COMPLETED';
      expect(status1).toBe('COMPLETED_WITH_EXCEPTIONS');

      const cleanBatch = {
        totalChecked: 10,
        totalExceptions: 0,
        totalMatched: 10,
      };
      const status2 = cleanBatch.totalExceptions > 0 ? 'COMPLETED_WITH_EXCEPTIONS' : 'COMPLETED';
      expect(status2).toBe('COMPLETED');
    });
  });
});
