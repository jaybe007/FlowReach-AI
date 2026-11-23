# PHASE 10: DEPLOYMENT AND ENVIRONMENT CONFIGURATION GUIDE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  

---

## 1. Required Environment Variables

Configure the following variables in production `.env` and AWS Parameter Store / Secrets Manager:

```ini
# ==================== STRIPE CREDENTIALS ====================
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLIC_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# ==================== PAYSTACK CREDENTIALS ====================
PAYSTACK_SECRET_KEY=sk_live_...
PAYSTACK_PUBLIC_KEY=pk_live_...

# ==================== BILLING SYSTEM CONFIGURATION ====================
DEFAULT_CURRENCY=USD
DEFAULT_TAX_RATE=7.50
APP_BASE_URL=https://app.flowreach.ai
```

---

## 2. Database Migration & Prisma Generation

```bash
# 1. Generate Prisma Client
npm run prisma:generate --workspace=@flowreach/api

# 2. Apply Database Migrations
npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma

# 3. Seed Default SaaS Subscription Plans & Tax Rates
# Default plans are automatically verified and seeded on module startup.
# To trigger manually:
curl -X POST https://api.flowreach.ai/platform-admin/plans/seed \
  -H "Authorization: Bearer <SUPER_ADMIN_JWT>"
```

---

## 3. Webhook Endpoint Registration

Register the following webhook URLs in provider dashboards:

1. **Stripe Dashboard (Developers -> Webhooks):**
   - URL: `https://api.flowreach.ai/webhooks/payments/stripe`
   - Events to listen for:
     - `checkout.session.completed`
     - `payment_intent.succeeded`
     - `payment_intent.payment_failed`
     - `customer.subscription.deleted`
2. **Paystack Dashboard (Settings -> Preferences -> Webhooks):**
   - URL: `https://api.flowreach.ai/webhooks/payments/paystack`
   - Events to listen for:
     - `charge.success`
     - `subscription.disable`
     - `invoice.payment_failed`
