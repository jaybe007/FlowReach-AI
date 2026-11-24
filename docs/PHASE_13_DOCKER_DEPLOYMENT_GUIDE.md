# FlowReach AI – Phase 13 Docker Deployment Guide
## Multi-Stage Builds, Non-Root Execution, Signal Handling & Compose Stacks

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  

---

## 1. Container Images Architecture

FlowReach AI packages 3 distinct, lean container images:

1. **`flowreach-api` (`apps/api/Dockerfile`):**
   - Base: `node:20-alpine`.
   - Multi-stage: Builds monorepo packages, runs `prisma generate`, copies compiled dist, strips devDependencies.
   - Security: Runs as non-root user `node` (UID 1000).
   - Process Supervisor: `dumb-init` handles PID 1 signal forwarding (`SIGTERM`, `SIGINT`).
   - Healthcheck: `wget --spider http://localhost:3000/api/v1/health`.
2. **`flowreach-worker` (`apps/worker/Dockerfile`):**
   - Multi-stage build with full Prisma client and shared types.
   - Implements graceful shutdown listeners (`SIGTERM`) allowing in-flight BullMQ jobs to finish without data corruption.
3. **`flowreach-web` (`apps/web/Dockerfile`):**
   - Multi-stage build compiling React Vite SPA into optimized static chunks.
   - Runner: `nginx:1.27-alpine` serving static assets with gzip compression, security headers (CSP, HSTS, XFO), and SPA fallback routing.

---

## 2. Building Images Locally

From the repository root:

```bash
# Build API Container
docker build -t flowreach-api:latest -f apps/api/Dockerfile .

# Build Background Worker Container
docker build -t flowreach-worker:latest -f apps/worker/Dockerfile .

# Build Web Frontend Container
docker build -t flowreach-web:latest -f apps/web/Dockerfile .
```

---

## 3. Running Production Stack Simulation

To test the entire containerized production topology locally:

```bash
docker compose -f infrastructure/docker/docker-compose.prod.yml up -d
```

Verify services:
```bash
docker ps
curl http://localhost:3000/api/v1/health
curl http://localhost:80/health
```

Stop stack:
```bash
docker compose -f infrastructure/docker/docker-compose.prod.yml down
```
