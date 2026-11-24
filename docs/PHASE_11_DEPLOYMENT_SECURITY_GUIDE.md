# FlowReach AI – Phase 11 Deployment Security Guide
## Production Hardening, Container Security, CI/CD Pipeline Controls, and Runtime Defenses

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-DEPLOY-015  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary

This guide provides definitive security standards and operational checklists for deploying FlowReach AI into production. Deployments adhere to immutable infrastructure paradigms, least-privilege containerization, secure continuous integration / continuous deployment (CI/CD) pipelines, and database connection encryption.

---

## 2. Container Hardening (Docker & AWS ECS Fargate)

Containers running the NestJS API Gateway and BullMQ Worker cluster adhere to CIS Docker Benchmark guidelines:

```dockerfile
# Hardened Multi-Stage Production Dockerfile Example
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
# 1. Enforce non-root execution
USER node
ENV NODE_ENV=production

# 2. Copy only compiled artifacts and production dependencies
COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node package*.json ./

# 3. Disable telemetry and expose internal port
EXPOSE 3000
CMD ["node", "dist/apps/api/src/main.js"]
```

### 2.1 Hardening Rules
1. **Non-Root Execution:** Containers never execute as root (`UID 0`). The unprivileged `node` user is explicitly declared.
2. **Minimal Base Image:** Built on `node:20-alpine`, stripping unnecessary utilities (compilers, debuggers, curl).
3. **Read-Only Root Filesystem:** ECS task definitions mount application volumes as read-only, using ephemeral `/tmp` storage exclusively for temporary scratch needs.
4. **Dropped Linux Capabilities:** In ECS task definitions, all capabilities are dropped (`DROP ALL`), retaining only network binding.

---

## 3. Database & Caching Production Hardening

### 3.1 PostgreSQL 15+ (Amazon RDS)
- **Mandatory TLS:** `rds.force_ssl = 1` enforced in parameter groups. Applications connect using `sslmode=require`.
- **Connection Isolation:** Master DBA user (`postgres`) is restricted from application use. Application runtime uses dedicated role `flowreach_app` with restricted DML permissions.
- **Connection Pooling:** Managed via AWS RDS Proxy or Prisma connection pooling limits, preventing connection exhaustion attacks.
- **No Public Exposure:** Database subnet group contains zero internet-facing route tables (`PubliclyAccessible = false`).

### 3.2 Redis 7+ (Amazon ElastiCache)
- **In-Transit TLS:** Enabled across all intra-cluster communications and client connections.
- **AUTH Token:** Strong, random 64-character authentication token required for connection.
- **Dangerous Commands Disabled:** ElastiCache parameter group explicitly renames or disables destructive Redis commands:
  - `FLUSHALL` $\to$ Disabled
  - `FLUSHDB` $\to$ Disabled
  - `CONFIG` $\to$ Disabled
  - `KEYS` $\to$ Disabled (mandates `SCAN` in codebase)

---

## 4. CI/CD Pipeline Security (GitHub Actions)

Production code promotion utilizes automated pipelines adhering to software supply chain best practices:

```mermaid
flowchart LR
    Dev[Developer Push] --> PR[Pull Request]
    PR --> Lint[Linter & Formatting Check]
    Lint --> Tests[Unit & Security Tests\n100% Pass Required]
    Tests --> SAST[Secret & Dependency Scanning]
    SAST --> Merge[Merge to Main]
    Merge --> OIDC[AWS OIDC Authentication\nNo Long-Lived Keys]
    OIDC --> ECR[ECR Container Build & Scan]
    ECR --> ECS[Rolling Deploy to ECS Fargate]
```

### 4.1 Security Gates
1. **OIDC Federation:** GitHub Actions authenticates to AWS via short-lived **OpenID Connect (OIDC)** tokens. No static `AWS_ACCESS_KEY_ID` or `AWS_SECRET_ACCESS_KEY` are stored in repository secrets.
2. **Mandatory Status Checks:** Pull requests require 100% passing tests and code review approval prior to merge.
3. **Immutable Image Tagging:** Images pushed to Amazon ECR are tagged with the specific Git commit SHA (e.g. `flowreach-api:sha-8f2a1b`). Mutable tags (e.g., `latest`) are prohibited in production ECS task definitions.

---

## 5. Pre-Flight Production Deployment Checklist

Prior to initiating any production deployment, the engineering lead must verify:

- [ ] All database migrations tested against a staging database replica.
- [ ] New environment variables populated in AWS Secrets Manager.
- [ ] Automated security unit tests passing (`npm test --workspace=@flowreach/api`).
- [ ] Static type check passing (`npm run build`).
- [ ] No high or critical severity CVEs identified in ECR container image scan.
- [ ] Health check endpoints (`/health`, `/health/ready`) responding cleanly.
- [ ] Database backup snapshot confirmed fresh within the last 4 hours.
