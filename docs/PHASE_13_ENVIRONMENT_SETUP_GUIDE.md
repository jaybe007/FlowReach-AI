# FlowReach AI – Phase 13 Environment Setup Guide
## Development, Staging & Production Configuration Matrix

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  

---

## 1. Environment Topology Matrix

| Parameter / Service | Development (Local) | Staging AWS | Production AWS |
| :--- | :--- | :--- | :--- |
| **VPC CIDR** | N/A (Docker Bridge) | `10.50.0.0/16` | `10.100.0.0/16` |
| **Availability Zones** | 1 (Localhost) | 2 (`us-east-1a`, `1b`) | 2 (`us-east-1a`, `1b`) |
| **Database Tier** | Postgres 16 Alpine | RDS `db.t4g.small` (Single-AZ) | RDS `db.t4g.large` (Multi-AZ) |
| **Redis Tier** | Redis 7.2 Alpine | ElastiCache `cache.t4g.micro` | ElastiCache `cache.t4g.medium` (Replication) |
| **Compute Engine** | Local Node.js / Docker | ECS Fargate (1 Task each) | ECS Fargate (3 API, 3 Worker, 2 Web) |
| **Domain & SSL** | `localhost:5173` / `3000` | `staging.flowreach.ai` (ACM) | `app.flowreach.ai` / `api.flowreach.ai` (ACM) |
| **Database Backups**| Local Docker Volume | 7-day automated snapshots | 30-day snapshots + Continuous WAL (PITR) |
| **Logging Retention**| Console stdout | 7 days in CloudWatch | 30 days in CloudWatch |

---

## 2. Environment Variables Specification

All environments read configuration conforming to the standard specification:

```ini
# Environment
NODE_ENV=production
PORT=3000
APP_URL=https://app.flowreach.ai
API_URL=https://api.flowreach.ai/api/v1

# Database (PostgreSQL with SSL)
DATABASE_URL=postgresql://flowreach_admin:SECRET_PASSWORD@flowreach-production-postgres.c12345.us-east-1.rds.amazonaws.com:5432/flowreach_prod?sslmode=require

# Redis & Queues (ElastiCache with TLS)
REDIS_HOST=flowreach-production-redis.c12345.ng.0001.use1.cache.amazonaws.com
REDIS_PORT=6379
REDIS_PASSWORD=SECRET_REDIS_AUTH_TOKEN
REDIS_TLS=true

# JWT Authentication
JWT_ACCESS_SECRET=SECRET_ACCESS_KEY_32BYTES
JWT_REFRESH_SECRET=SECRET_REFRESH_KEY_32BYTES

# Master Encryption Key (AES-256-GCM)
ENCRYPTION_KEY_SECRET=SECRET_MASTER_ENCRYPTION_KEY_32B
```
