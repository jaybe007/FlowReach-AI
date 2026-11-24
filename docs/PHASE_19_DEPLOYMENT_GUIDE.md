# FLOWREACH AI — PHASE 19 PRODUCTION DEPLOYMENT GUIDE
## RUNBOOK, CONFIGURATION & ENVIRONMENT SETUP

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Target Infrastructure:** Amazon Web Services (AWS)  

---

## 1. Prerequisites & Environment Variables

Ensure the following environment variables are present in AWS Secrets Manager / Parameter Store:

```env
# Phase 19 AI Provider Configuration
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxxxxx
OPENAI_SUPPORT_MODEL=gpt-4o-mini # or gpt-4o

# Storage Configuration for Ticket Attachments
AWS_S3_ATTACHMENTS_BUCKET=flowreach-support-attachments-prod
AWS_S3_REGION=eu-west-1

# Support Notification Configuration
SUPPORT_ESCALATION_EMAIL=escalations@flowreach.ai
SUPPORT_DEFAULT_SLA_MINUTES=60
```

---

## 2. Database Migration Procedure

1. Generate Prisma Client:
   ```bash
   npm run prisma:generate --workspace=@flowreach/api
   ```
2. Apply schema migration to PostgreSQL:
   ```bash
   npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
   ```

---

## 3. Web & Mobile Build Verification

- **Build Shared Package:**
  ```bash
  npm run build:shared
  ```
- **Build Backend API:**
  ```bash
  npm run build --workspace=@flowreach/api
  ```
- **Build Web Dashboard:**
  ```bash
  npm run build --workspace=@flowreach/web
  ```
- **Check Mobile App Types:**
  ```bash
  npm run ts:check --workspace=@flowreach/mobile
  ```

---

## 4. Post-Deployment Smoke Test Checklist

- [ ] Verify `/api/v1/support/departments` returns 4 default seeded departments.
- [ ] Confirm `/support` route opens the Enterprise Support Command Centre.
- [ ] Verify AI autonomy mode can be toggled in settings.
- [ ] Test the emergency shutoff switch and verify instantaneous suspension of automated AI replies.
- [ ] Test website livechat widget script generation on preview tab.
