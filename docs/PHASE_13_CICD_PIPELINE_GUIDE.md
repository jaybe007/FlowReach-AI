# FlowReach AI – Phase 13 CI/CD Pipeline Guide
## Continuous Integration, Staging Delivery, Production Gating & Vulnerability Scanning

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  
**CI/CD Engine:** GitHub Actions  

---

## 1. Pipeline Overview

FlowReach AI implements three structured pipelines:

```
[ Developer Push / PR ]
         |
         v
[ .github/workflows/ci.yml ]
  ├── Dependency Install (npm ci)
  ├── Prisma Validate
  ├── Shared Package Build
  ├── TypeScript Typecheck (API, Web, Worker)
  ├── Jest Backend Unit Tests (47 tests)
  ├── Production Monorepo Bundles Build
  └── Security Vulnerability Scan (npm audit)
         |
         +---> (PR Merged to develop) ---> [ cd-staging.yml ]
         |                                   ├── Docker Build & Tag (SHA)
         |                                   ├── Push to Amazon ECR
         |                                   ├── ECS Staging Update
         |                                   └── Staging Health Check
         |
         +---> (Release Published) ------> [ cd-production.yml ]
                                             ├── Mandatory Approval Gate (Environment: production)
                                             ├── Docker Build & Tag (Semantic Version)
                                             ├── Trivy Container Image Security Scan
                                             ├── Push to Production Amazon ECR
                                             ├── Prisma Migrate Deploy
                                             ├── ECS Rolling Zero-Downtime Deployment
                                             └── Health Check Loop (Auto-rollback on failure)
```

---

## 2. GitHub Environments & Approval Protection

The production workflow requires **explicit human approval**:
1. In GitHub Repository Settings -> **Environments** -> **production**.
2. Enable **Required reviewers** (Designated DevOps Leads / Cloud Current executives).
3. When a release workflow triggers, GitHub halts execution until approved in the Actions console.

---

## 3. Automated Vulnerability Scanning

- **Dependencies:** `npm audit --audit-level=high` runs during CI.
- **Container Images:** Aquasecurity **Trivy** scans container images before ECR publishing for CRITICAL and HIGH CVE vulnerabilities.
