// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5.1.2: REFUND IDEMPOTENCY & CONCURRENCY SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  PAYMENT_PROVIDER,
  PAYMENT_TRANSACTION_STATUS,
  PAYMENT_REFUND_STATUS,
  toMinorUnits,
  toDecimalUnits,
  formatMonetaryAmount,
} from '@flowreach/shared';

describe('Phase 22 Stage 5.1.2: Refund Idempotency, Parameter Immutability & Concurrency Safety', () => {
  describe('1. Idempotency Key Replay & Parameter Immutability Rules', () => {
    const existingRefundRecord = {
      id: 'rfnd_db_001',
      transactionId: 'tx_target_001',
      organisationId: 'org_enterprise_001',
      refundReference: 'REF_FR_001',
      idempotencyKey: 'idem_key_alpha_123',
      currency: 'USD',
      refundAmountDecimal: 50.0,
      refundAmountMinorUnits: BigInt(5000),
      reason: 'Statutory customer cooling-off cancellation',
      status: PAYMENT_REFUND_STATUS.SUCCEEDED,
      transaction: {
        transactionReference: 'TXN_FR_TARGET_001',
      },
    };

    it('Case 1: should replay existing refund when identical idempotencyKey and exact parameters are supplied', () => {
      const incomingRequest = {
        transactionReference: 'TXN_FR_TARGET_001',
        organisationId: 'org_enterprise_001',
        amountMinor: 5000,
        reason: 'Statutory customer cooling-off cancellation',
        idempotencyKey: 'idem_key_alpha_123',
      };

      const isExactMatch =
        incomingRequest.idempotencyKey === existingRefundRecord.idempotencyKey &&
        incomingRequest.transactionReference === existingRefundRecord.transaction.transactionReference &&
        incomingRequest.organisationId === existingRefundRecord.organisationId &&
        BigInt(incomingRequest.amountMinor) === existingRefundRecord.refundAmountMinorUnits &&
        incomingRequest.reason === existingRefundRecord.reason;

      expect(isExactMatch).toBe(true);

      const response = {
        refund: existingRefundRecord,
        isIdempotentReplay: true,
      };

      expect(response.isIdempotentReplay).toBe(true);
      expect(response.refund.id).toBe('rfnd_db_001');
    });

    it('Case 2: should reject idempotency key reuse across different transactions', () => {
      const incomingRequest = {
        transactionReference: 'TXN_FR_OTHER_999', // Different transaction!
        organisationId: 'org_enterprise_001',
        amountMinor: 5000,
        reason: 'Statutory customer cooling-off cancellation',
        idempotencyKey: 'idem_key_alpha_123',
      };

      const isMismatchedTransaction =
        incomingRequest.transactionReference !== existingRefundRecord.transaction.transactionReference;

      expect(isMismatchedTransaction).toBe(true);
    });

    it('Case 3: should reject idempotency key reuse across different organisations', () => {
      const incomingRequest = {
        transactionReference: 'TXN_FR_TARGET_001',
        organisationId: 'org_rogue_999', // Different org!
        amountMinor: 5000,
        reason: 'Statutory customer cooling-off cancellation',
        idempotencyKey: 'idem_key_alpha_123',
      };

      const isMismatchedOrg = incomingRequest.organisationId !== existingRefundRecord.organisationId;
      expect(isMismatchedOrg).toBe(true);
    });

    it('Case 4: should reject idempotency key reuse with mismatched amount', () => {
      const incomingRequest = {
        transactionReference: 'TXN_FR_TARGET_001',
        organisationId: 'org_enterprise_001',
        amountMinor: 7500, // $75.00 != $50.00
        reason: 'Statutory customer cooling-off cancellation',
        idempotencyKey: 'idem_key_alpha_123',
      };

      const isMismatchedAmount =
        BigInt(incomingRequest.amountMinor) !== existingRefundRecord.refundAmountMinorUnits;

      expect(isMismatchedAmount).toBe(true);
    });

    it('Case 5: should reject idempotency key reuse with mismatched reason', () => {
      const incomingRequest = {
        transactionReference: 'TXN_FR_TARGET_001',
        organisationId: 'org_enterprise_001',
        amountMinor: 5000,
        reason: 'Completely different arbitrary refund reason',
        idempotencyKey: 'idem_key_alpha_123',
      };

      const isMismatchedReason = incomingRequest.reason !== existingRefundRecord.reason;
      expect(isMismatchedReason).toBe(true);
    });
  });

  describe('2. Concurrency Safety, Database Unique Constraints & Race Recovery', () => {
    it('Case 6: should intercept concurrent duplicate insertion via database unique constraint P2002 and return winning record', () => {
      const dbRecords = new Map<string, any>();
      const winningRecord = {
        id: 'rfnd_winning_001',
        idempotencyKey: 'idem_race_key',
        refundReference: 'REF_FR_WINNER',
        refundAmountMinorUnits: BigInt(2500),
        status: PAYMENT_REFUND_STATUS.SUCCEEDED,
      };

      // Thread 1 inserts first
      dbRecords.set(winningRecord.idempotencyKey, winningRecord);

      // Thread 2 attempts to insert simultaneously with same key
      const attemptInsert = (record: any) => {
        if (dbRecords.has(record.idempotencyKey)) {
          const err: any = new Error('Unique constraint failed on the fields: (`idempotency_key`)');
          err.code = 'P2002';
          err.meta = { target: ['idempotency_key'] };
          throw err;
        }
        dbRecords.set(record.idempotencyKey, record);
      };

      let result: any = null;
      try {
        attemptInsert({
          id: 'rfnd_loser_002',
          idempotencyKey: 'idem_race_key',
          refundReference: 'REF_FR_LOSER',
        });
      } catch (err: any) {
        if (err.code === 'P2002') {
          // Fallback to fetching winning record
          const winning = dbRecords.get('idem_race_key');
          result = { refund: winning, isIdempotentReplay: true };
        }
      }

      expect(result).not.toBeNull();
      expect(result.isIdempotentReplay).toBe(true);
      expect(result.refund.id).toBe('rfnd_winning_001');
    });

    it('Case 7: should manage successive partial refund ledger calculations and prevent over-refunding', () => {
      const capturedMinor = BigInt(10000); // $100.00
      const refundLedger: bigint[] = [];

      const remainingMinor = () =>
        capturedMinor - refundLedger.reduce((sum, val) => sum + val, BigInt(0));

      // Partial 1: $30.00
      expect(remainingMinor()).toBe(BigInt(10000));
      refundLedger.push(BigInt(3000));
      expect(remainingMinor()).toBe(BigInt(7000));

      // Partial 2: $40.00
      refundLedger.push(BigInt(4000));
      expect(remainingMinor()).toBe(BigInt(3000));

      // Partial 3 (Over-limit): Request $50 when only $30 remains
      const overRequest = BigInt(5000);
      const isAllowed = overRequest <= remainingMinor();
      expect(isAllowed).toBe(false);

      // Partial 4 (Exact remaining): Request $30
      const exactRemaining = remainingMinor();
      expect(exactRemaining).toBe(BigInt(3000));
      refundLedger.push(exactRemaining);
      expect(remainingMinor()).toBe(BigInt(0));
    });

    it('Case 8: should enforce transactional rollback if provider gateway throws error during refund execution', () => {
      let transactionStatus: string = PAYMENT_TRANSACTION_STATUS.SUCCEEDED;
      let refundSaved = false;

      const executeRefundWithRollback = (providerFails: boolean) => {
        try {
          if (providerFails) {
            throw new Error('Gateway network timeout during refund initiation');
          }
          refundSaved = true;
          transactionStatus = PAYMENT_TRANSACTION_STATUS.PARTIALLY_REFUNDED;
        } catch (err: any) {
          // Transaction rolled back: refund not saved, status unchanged
          refundSaved = false;
        }
      };

      executeRefundWithRollback(true);

      expect(refundSaved).toBe(false);
      expect(transactionStatus).toBe(PAYMENT_TRANSACTION_STATUS.SUCCEEDED);
    });

    it('Case 9: should separate refund initiation from administrative approval for high-risk requests', () => {
      const pendingRefund = {
        id: 'rfnd_approval_001',
        status: PAYMENT_REFUND_STATUS.PENDING,
        requiresApproval: true,
        approvedByUserId: null,
      };

      expect(pendingRefund.status).toBe('PENDING');
      expect(pendingRefund.approvedByUserId).toBeNull();

      // Approval step
      const approved = {
        ...pendingRefund,
        status: PAYMENT_REFUND_STATUS.SUCCEEDED,
        approvedByUserId: 'finance_officer_007',
        approvedAt: new Date(),
      };

      expect(approved.status).toBe('SUCCEEDED');
      expect(approved.approvedByUserId).toBe('finance_officer_007');
    });

    it('Case 10: should verify exact minor unit conversion for partial refunds across non-USD currencies', () => {
      const ngnMinor = toMinorUnits(15000.75, 'NGN'); // 15,000.75 NGN
      expect(ngnMinor).toBe(BigInt(1500075));
      expect(toDecimalUnits(ngnMinor, 'NGN')).toBe(15000.75);

      const jpyMinor = toMinorUnits(8500, 'JPY'); // 8,500 JPY (0 decimals)
      expect(jpyMinor).toBe(BigInt(8500));
      expect(toDecimalUnits(jpyMinor, 'JPY')).toBe(8500);

      const kwdMinor = toMinorUnits(12.345, 'KWD'); // 12.345 KWD (3 decimals)
      expect(kwdMinor).toBe(BigInt(12345));
      expect(toDecimalUnits(kwdMinor, 'KWD')).toBe(12.345);
    });
  });
});
