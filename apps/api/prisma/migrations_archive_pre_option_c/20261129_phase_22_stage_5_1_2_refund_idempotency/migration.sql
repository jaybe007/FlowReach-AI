-- Phase 22 Stage 5.1.2: Add Database-Enforced Refund Idempotency
-- Owner: Cloud Current International Limited

ALTER TABLE "payment_refunds" ADD COLUMN IF NOT EXISTS "idempotency_key" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "payment_refunds_idempotency_key_key" ON "payment_refunds"("idempotency_key");
