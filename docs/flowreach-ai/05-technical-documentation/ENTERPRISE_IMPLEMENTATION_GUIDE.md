# FlowReach AI — Enterprise Implementation Guide

> **Document Reference:** `FR-DOC-TEC-001` | **Version:** `1.0.0-stage6` | **Status:** `Draft — Stage 6 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Classification:** Restricted — Cloud Current Internal & Enterprise Deployment Engineers  
> **Canonical Source:** `docs/flowreach-ai/05-technical-documentation/ENTERPRISE_IMPLEMENTATION_GUIDE.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Deployment Topology Selection Matrix](#2-deployment-topology-selection-matrix)
3. [Environment Variable & Fail-Closed Secret Specification](#3-environment-variable--fail-closed-secret-specification)
4. [Topology 1 — Local Development Stack (Windows + WSL 2 Docker)](#4-topology-1--local-development-stack-windows--wsl-2-docker)
5. [Topology 2 — Single-VPS Production Kit (`infrastructure/vps/`)](#5-topology-2--single-vps-production-kit-infrastructurevps)
6. [Topology 3 — AWS Multi-AZ Enterprise Architecture (`infrastructure/terraform/`)](#6-topology-3--aws-multi-az-enterprise-architecture-infrastructureterraform)
7. [Database Migrations (`Option C` 9-Migration Chain), Seeding & Backups](#7-database-migrations-option-c-9-migration-chain-seeding--backups)
8. [Production Cutover & Health Verification Checklist](#8-production-cutover--health-verification-checklist)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-TEC-001` |
| Publication Track | `05-technical-documentation/` (Stage 6 Deliverable 1 of 3) |
| Secret Policy | Contains environment variable names and formats only — **zero** real passwords, tokens, or encryption keys. |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage6` | 2026-12-04 | DevOps & Systems Architecture Audit | Initial Stage 6 implementation guide verified against live WSL 2 Docker setup, VPS kit, and Terraform IaC audit. |

---

## 2. Deployment Topology Selection Matrix

| Topology | Source Directory | Best Fit | Current Readiness | Key Caveats |
| :--- | :--- | :--- | :---: | :--- |
| **Local Workstation (WSL 2 / Docker)** | `infrastructure/docker/docker-compose.yml` | Engineering, QA, Local Demo | **A (Verified Live)** | WSL 2 Ubuntu auto-suspends ~10s after last Linux shell exits unless a keepalive/terminal stays open or `vmIdleTimeout=-1`. |
| **Single-VPS Production Kit** | `infrastructure/vps/` + `.github/workflows/cd-vps.yml` | Early pilots, SME self-hosting, cost-optimised staging | **B (Internally Complete)** | Single-node (no Multi-AZ HA); requires manual trigger (`workflow_dispatch`) or SSH deployment. |
| **AWS Multi-AZ ECS + RDS + ElastiCache** | `infrastructure/terraform/` + `cd-{staging,production}.yml` | Enterprise Multi-AZ production | **C (Pre-Rollout IaC Fixes Required)** | Must remediate `LIM-INF-02` (ECS env/secrets, VPC migration runner, HTTP-only ALB `/api/*` rule, full rollback) before `terraform apply`. |
| **Local Prod Simulation (`docker-compose.prod.yml`)** | `infrastructure/docker/docker-compose.prod.yml` | Deprecated for prod simulation | **C (Do Not Use Unmodified)** | Mounts `init.sql` (`flowreach_dev`) on `flowreach_prod`, lacks a `migrate` service, and omits the 6 mandatory keys — prefer `infrastructure/vps/docker-compose.vps.yml`. |

---

## 3. Environment Variable & Fail-Closed Secret Specification

### Core Runtime Variables (`.env.example` & `infrastructure/vps/.env.vps.example`)
| Category | Variable Names | Notes / Format |
| :--- | :--- | :--- |
| **App & URLs** | `NODE_ENV`, `PORT` (`3000`), `FRONTEND_PORT` (`5173`), `WORKER_PORT` (`3001`), `APP_NAME`, `APP_URL`, `API_URL`, `CORS_ORIGIN` | Set `NODE_ENV=production` in live deployments. |
| **Database** | `DATABASE_URL` | PostgreSQL connection URI targeting `<host>:5432/<db>?schema=public` with dedicated least-privilege DB credentials |
| **Redis** | `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_DB`, `REDIS_TLS` | Redis `7.2` with `--appendonly yes` / `noeviction` in VPS kit. |
| **Auth & Hashing** | `JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRATION` (`15m`), `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRATION` (`7d`), `JWT_ISSUER`, `JWT_AUDIENCE`, `BCRYPT_SALT_ROUNDS` (`12`) | Generate high-entropy secrets (`>= 32` bytes). |
| **Email / SMTP** | `EMAIL_PROVIDER` (`development` or `smtp`), `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURE` | Use `EMAIL_PROVIDER=smtp` + `localhost:1025` for local MailHog; real SMTP relay in staging/production. |
| **Seed & Tax Identity** | `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`, `SELLER_TAX_REGISTRATION_NUMBER`, `SELLER_TAX_REGISTRATION_TYPE` | Never fabricate seller tax numbers; leave blank until verified by tax counsel. |
| **Legacy Webhook Key** | `ENCRYPTION_KEY`, `ENCRYPTION_KEY_SECRET` | Always set a 32-byte secret so `WebhookManagementService` never hits its legacy fallback literal (`LIM-SEC-04`). |
| **Optional External APIs** | `OPENAI_API_KEY`, `OPENAI_MODEL`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_PLACES_API_KEY`, `PAYSTACK_SECRET_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FLUTTERWAVE_SECRET_KEY`, `META_WA_PHONE_NUMBER_ID`, `META_WA_ACCESS_TOKEN` | All degrade gracefully to deterministic/sandbox fallback when omitted. |

### Six Mandatory Fail-Closed 32-Byte AES-256-GCM Encryption Keys
Validated strictly by `resolveValidated32ByteKey()` (`apps/api/src/common/crypto/encryption-key.util.ts`) — **must be exact 32 bytes** encoded as **64 hexadecimal characters** or **44-character canonical base64**, generated independently via CSPRNG (`openssl rand -hex 32` or `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`):
1. `TAX_PROVIDER_ENCRYPTION_KEY`
2. `LICENCE_SIGNING_MASTER_KEY`
3. `PAYMENT_ENCRYPTION_KEY`
4. `WORKFLOW_CREDENTIAL_KEY`
5. `CONNECTOR_ENCRYPTION_KEY`
6. `TELEGRAM_CRYPTO_KEY`

---

## 4. Topology 1 — Local Development Stack (Windows + WSL 2 Docker)

### Procedure 4.1 — Boot Verified Local Stack
1. **Who Can Perform:** Developer / QA Engineer.
2. **Prerequisites:** Node.js 20+, WSL 2 Ubuntu (`systemd` enabled) with Docker Engine + Docker Compose v2 (or Docker Desktop).
3. **Step-by-Step Instructions:**
   1. Copy `.env.example` to `.env` (verified git-ignored via `.gitignore:14`) and populate all 6 independent 64-char hex encryption keys.
   2. Start `postgres:16-alpine`, `redis:7.2-alpine`, and `mailhog/mailhog:v1.0.1` via Docker Compose:
      ```bash
      docker compose -f infrastructure/docker/docker-compose.yml up -d
      docker compose -f infrastructure/docker/docker-compose.yml ps
      ```
   3. Confirm containers report `healthy` (ports `5432`, `6379`, `1025`, `8025`) and keep one WSL terminal active (or set `vmIdleTimeout=-1` in `%USERPROFILE%\.wslconfig`).
   4. Apply migrations and seed:
      ```bash
      npm run prisma:generate
      npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
      npm run prisma:seed
      ```
   5. Build and launch API (`:3000`) and Web (`:5173`):
      ```bash
      npm run build --workspace=@flowreach/shared
      npm run build --workspace=@flowreach/api
      npm run start:prod --workspace=@flowreach/api
      # Second terminal:
      npm run dev --workspace=@flowreach/web
      ```
4. **Expected Result:** `http://localhost:5173/api/v1/health/readiness` returns `{"status":"ready","database":"ready"}`, `http://localhost:3000/api/docs` loads Swagger UI, and `http://localhost:8025/` shows MailHog `Connected`.

---

## 5. Topology 2 — Single-VPS Production Kit (`infrastructure/vps/`)

The turnkey VPS kit provides automatic Let's Encrypt HTTPS via Caddy, containerised builds, automated migrations, and backup/restore scripts:
1. **Bootstrap Ubuntu 22.04/24.04 VPS:** Run `infrastructure/vps/scripts/bootstrap-vps.sh` (installs Docker Engine, Compose v2, UFW firewall allowing `22/80/443`, Fail2ban, and `deploy` user).
2. **Generate Production Environment File:** Run `infrastructure/vps/scripts/generate-env.sh` -> creates `infrastructure/vps/.env.vps` (git-ignored at `.gitignore:20`) with freshly generated PostgreSQL/Redis passwords, JWT secrets, and all `6 / 6` 32-byte encryption keys.
3. **Configure DNS:** Point your application domain (`A` record) to the VPS public IP so `Caddyfile` issues automatic TLS certificates and routes `/api/*` + `/oauth/*` to `api:3000` and `/` to `web:80`.
4. **Deploy Stack:** Run `infrastructure/vps/scripts/deploy.sh` (or trigger `.github/workflows/cd-vps.yml` via `workflow_dispatch` with `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`). The `migrate` one-shot service executes `prisma migrate deploy` before `api` and `worker` start.
5. **Backups & Restores:** Schedule `infrastructure/vps/scripts/backup.sh` via host cron for timestamped `pg_dump` archives and test recovery regularly with `restore.sh`.

---

## 6. Topology 3 — AWS Multi-AZ Enterprise Architecture (`infrastructure/terraform/`)

Both `infrastructure/terraform/environments/staging/main.tf` and `production/main.tf` instantiate all 9 modules (`vpc`, `security`, `s3`, `iam`, `rds`, `elasticache`, `alb`, `ecs`, `monitoring`), validated cleanly by `terraform validate` in `.github/workflows/ci.yml`.

### Mandatory Pre-Rollout IaC Remediation Checklist (`LIM-INF-02`)
Before executing `terraform apply` or running `cd-staging.yml` / `cd-production.yml` against live AWS:
1. **Wire ECS Container Env & Secrets (`modules/ecs/main.tf`):** Populate `environment` and `secrets` blocks (referencing AWS Secrets Manager ARNs) for `DATABASE_URL`, `REDIS_*`, `JWT_*`, and all `6` fail-closed encryption keys, and parameterise `awslogs-region` (currently hardcoded to `us-east-1`).
2. **Run Migrations Inside Private VPC:** RDS sits in `private_data` subnets (`publicly_accessible = false`, port `5432` open strictly to `ecs_sg`). Replace direct GitHub-hosted runner `prisma migrate deploy` in `cd-{staging,production}.yml` with an ECS one-off migration task (`aws ecs run-task`) inside the private VPC.
3. **Fix HTTP-Only ALB Routing (`modules/alb/main.tf`):** Always attach an `/api/*` + `/oauth/*` listener rule even when `acm_certificate_arn == ""`, or enforce mandatory ACM certs in both staging and production.
4. **Harden Production CD Gates (`cd-production.yml`):** Switch Trivy vulnerability scanning from advisory (`exit-code: '0'`) to blocking on `CRITICAL`, scan `worker` and `web` images alongside `api`, and coordinate rollback across all 3 ECS services rather than reverting `api` alone.
5. **Enable Remote State Backend:** Uncomment the S3 + DynamoDB state locking backend block in `staging/main.tf` and `production/main.tf`.

![FlowReach AI DevOps and Production Operations Console](../08-screenshots-and-media/web-devops-operations.png)
*Figure 1 — Authentic live capture of Enterprise DevOps & Production Operations (`/operations`). Note: Baseline subsystem metrics (`160 Tables`, `3 Fargate Tasks`, `17 QUEUES`) represent Phase 13 seeded reference telemetry until connected to live AWS CloudWatch / VPS monitoring endpoints.*

---

## 7. Database Migrations (`Option C` 9-Migration Chain), Seeding & Backups

- **Never Run Destructive Commands:** Never run `prisma migrate reset`, `--force-reset`, or `prisma db push` on staging or production. Always apply additive migrations using `npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma`.
- **Active Chain:** `9` sequential migrations in `apps/api/prisma/migrations/` starting from consolidated baseline `20261129235959_phase_22_stage_6_consolidated_baseline` (366 tables) through `20261207_phase_22_stage_14_security_compliance_audit` (`402` domain tables + `_prisma_migrations` = `403`, `822` indexes, `495` foreign keys). Superseded pre-Stage-7 scripts remain archived with SHA-256 checksums in `apps/api/prisma/migrations_archive_pre_option_c/`.
- **Idempotent Seeding:** `npm run prisma:seed` (`apps/api/prisma/seed.ts`) safely upserts 94 permissions, 7 system roles, initial Super Admin, Demo Org, 8 countries, 20 industries, 8 pipeline stages, and default ICP.

---

## 8. Production Cutover & Health Verification Checklist

| Check | Command / Endpoint | Pass Criteria |
| :--- | :--- | :--- |
| Migration Status | `npx prisma migrate status --schema=apps/api/prisma/schema.prisma` | `Database schema is up to date!` (`9` applied) |
| Liveness Probe | `GET /api/v1/health/liveness` | HTTP `200 OK` |
| Readiness Probe | `GET /api/v1/health/readiness` | HTTP `200 OK`, `{"status":"ready","database":"ready"}` |
| Deep Health | `GET /api/v1/health/deep` | HTTP `200 OK`, PostgreSQL connected |
| Crypto Key Posture | Compliance Audit (`FinancialComplianceAuditService`) | `6 / 6` fail-closed keys valid |
| Redis Ping | `redis-cli -a <pass> ping` | `PONG` |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
