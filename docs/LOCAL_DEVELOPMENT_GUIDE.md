# FlowReach AI - Local Development Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Version:** Phase 1 Baseline  

---

## 1. System Requirements

- **Node.js:** v20+ LTS or v22+
- **Package Manager:** npm v10+
- **PostgreSQL:** v16 (Local daemon or Docker Compose)
- **Redis:** v7.2 (Local daemon or Docker Compose)
- **OS:** Windows, macOS, or Linux

---

## 2. Quick Start (Step-by-Step)

### Step 1: Clone and Inspect Workspace
```bash
git clone <repo-url> FlowReachAI
cd FlowReachAI
```

### Step 2: Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Key environment variables to check:
- `DATABASE_URL`: Connection string for PostgreSQL (default: `postgresql://flowreach_dev:flowreach_local_dev_password@localhost:5432/flowreach_db?schema=public`)
- `REDIS_HOST`: `localhost`
- `REDIS_PORT`: `6379`
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`: Secure encryption strings
- `EMAIL_PROVIDER`: Set to `development` for local testing (logs email verification links and password resets directly to console)

### Step 3: Install Dependencies
```bash
npm install
```

### Step 4: Run Database Services (Docker Compose)
If using Docker:
```bash
cd infrastructure/docker
docker compose up -d
cd ../..
```
This boots:
- PostgreSQL 16 on port `5432`
- Redis 7.2 on port `6379`
- MailHog on port `8025` (Web UI) and `1025` (SMTP)

### Step 5: Generate Prisma Client & Migrate Schema
```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```
This creates:
- 12 Relational Tables (organisations, users, members, roles, permissions, etc.)
- Default system roles: `SUPER_ADMIN`, `ORG_OWNER`, `ORG_ADMIN`, `MANAGER`, `SALES_REP`, `STAFF`
- System administrator account: `admin@cloudcurrent.com` / `FlowReachSuperAdmin2026!Secure`
- Demo organization: `Cloud Current International Demo`

### Step 6: Start Applications

#### Start NestJS REST API Server (Port 3000):
```bash
npm run dev:api
```
- API Base URL: `http://localhost:3000/api/v1`
- Interactive Swagger / OpenAPI Docs: `http://localhost:3000/api/docs`

#### Start React Frontend Workspace (Port 5173):
```bash
npm run dev:web
```
- Web Application URL: `http://localhost:5173`

#### Start Background BullMQ Worker:
```bash
npm run dev:worker
```

---

## 3. Running Automated Tests

Run all unit and integration test suites:
```bash
npm test
```

Run end-to-end (E2E) integration tests:
```bash
npm run test:e2e
```

---

## 4. Default Seed Credentials

| Account | Email | Password | Role |
|---|---|---|---|
| **Platform Super Admin** | `admin@cloudcurrent.com` | `FlowReachSuperAdmin2026!Secure` | Super Administrator |
| **Demo Organisation** | `cloud-current-demo` | Multi-Tenant Isolated Workspace | Owner |

---

## 5. Security & Multi-Tenancy Architecture

- **Tenant Isolation:** Enforced via `TenantGuard` and database scoped queries. Accessing an organisation ID outside of an active user's membership results in an immediate `403 Forbidden`.
- **Role Permissions:** Enforced via `PermissionsGuard` checking hierarchical role definitions at the controller level.
- **Session Security:** Short-lived JWTs (15m) with rotating refresh tokens (7d) stored as SHA-256 hashes in `user_sessions`.
