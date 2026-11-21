# FlowReachAI - Development Environment & AWS DevOps Infrastructure (IaC)

**Document Reference:** CC-OPS-013  
**Project Owner:** Cloud Current International Limited  
**Infrastructure Provider:** Amazon Web Services (AWS)  
**IaC Tooling:** Terraform 1.8+ / Docker Compose  
**Status:** Approved for Architectural Baseline  

---

## 1. Local Development Environment Architecture

The local developer environment replicates production network isolation, databases, queues, and caching services using Docker Compose.

```mermaid
flowchart TD
    subgraph HostMachine["Developer Workstation"]
        IDE[IDE / VS Code]
        Browser[Web Browser / Chrome]
    end

    subgraph DockerCompose["Local Docker Compose Network (flowreach-net)"]
        FE[React Frontend (Vite Dev Server)<br/>Port 5173]
        BE[NestJS API (TypeScript Hot Reload)<br/>Port 3000]
        Worker[NestJS BullMQ Worker Process]
        PG[(PostgreSQL 16 Multi-Tenant)<br/>Port 5432]
        Redis[(Redis 7.2 Cluster)<br/>Port 6379]
        MailHog[MailHog Local SMTP & Web UI<br/>Port 8025 / 1025]
    end

    HostMachine -->|http://localhost:5173| FE
    HostMachine -->|http://localhost:3000| BE
    FE -->|Proxy /api/v1| BE
    BE --> PG
    BE --> Redis
    Worker --> PG
    Worker --> Redis
    Worker --> MailHog
```

### 1.1 Docker Compose Specification (`docker-compose.yml`)
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: flowreach-postgres
    environment:
      POSTGRES_USER: flowreach_dev
      POSTGRES_PASSWORD: flowreach_local_dev_password
      POSTGRES_DB: flowreach_db
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./docker/postgres/init.sql:/docker-entrypoint-initdb.d/init.sql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U flowreach_dev -d flowreach_db"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7.2-alpine
    container_name: flowreach-redis
    command: redis-server --appendonly yes --requirepass redis_local_password
    ports:
      - "6379:6379"
    volumes:
      - redisdata:/data
    healthcheck:
      test: ["CMD", "redis-cli", "-a", "redis_local_password", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5

  mailhog:
    image: mailhog/mailhog:v1.0.1
    container_name: flowreach-mailhog
    ports:
      - "1025:1025" # SMTP
      - "8025:8025" # Web UI

volumes:
  pgdata:
  redisdata:
```

---

## 2. Production AWS Cloud Infrastructure Topology

```mermaid
flowchart TD
    subgraph RouteEdge["1. Edge & DNS Routing"]
        R53[Amazon Route 53 DNS]
        CF_FE[Amazon CloudFront CDN<br/>(React Static Assets)]
        S3_FE[(S3 Bucket: Web App SPA)]
        WAF[AWS WAF<br/>DDoS & OWASP Rules]
        ALB[AWS Application Load Balancer<br/>HTTPS SSL Termination]
    end

    subgraph VPC["2. Multi-AZ Production VPC (10.0.0.0/16)"]
        subgraph PublicSubnets["Public Subnets (AZ1 & AZ2)"]
            NAT1[NAT Gateway AZ1]
            NAT2[NAT Gateway AZ2]
        end

        subgraph AppSubnets["Private App Subnets (ECS Fargate Cluster)"]
            ECS_API_1[ECS Task: API Container 1]
            ECS_API_2[ECS Task: API Container 2]
            ECS_W_1[ECS Task: Queue Worker 1]
            ECS_W_2[ECS Task: Queue Worker 2]
        end

        subgraph DataSubnets["Private Isolated Data Subnets"]
            Aurora_Primary[(Amazon Aurora PostgreSQL 16<br/>Writer Node)]
            Aurora_Replica[(Aurora PostgreSQL 16<br/>Read Replica)]
            ElastiCache[(Amazon ElastiCache Redis 7.2<br/>Multi-AZ Replication Group)]
        end
    end

    subgraph SecurityControl["3. Secrets & Storage"]
        KMS[AWS KMS Envelope Key]
        SecretsMgr[AWS Secrets Manager]
        S3_Data[(S3 Private Bucket: Exports & Media)]
        SES[Amazon SES Email Gateway]
    end

    %% Edge Routing
    R53 --> CF_FE --> S3_FE
    R53 --> WAF --> ALB
    ALB --> ECS_API_1
    ALB --> ECS_API_2

    %% App to Data
    ECS_API_1 --> Aurora_Primary
    ECS_API_2 --> Aurora_Replica
    ECS_API_1 --> ElastiCache
    ECS_W_1 --> ElastiCache
    ECS_W_1 --> Aurora_Primary
    
    %% App to Security
    ECS_API_1 <--> KMS
    ECS_API_1 <--> SecretsMgr
    ECS_W_1 --> S3_Data
    ECS_W_1 --> SES
```

---

## 3. Terraform Infrastructure as Code (IaC) Architecture

The infrastructure is provisioned reproducibly across environments (`staging`, `production`) using modular Terraform:

```
terraform/
├── environments/
│   ├── staging/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── terraform.tfvars
│   └── production/
│       ├── main.tf
│       ├── variables.tf
│       └── terraform.tfvars
└── modules/
    ├── vpc/             # Multi-AZ VPC, Public/Private subnets, NAT Gateways
    ├── security/        # Security Groups, AWS WAF rules, IAM roles
    ├── kms/             # Customer Managed Key (CMK) for secret encryption
    ├── rds/             # Aurora PostgreSQL 16 Multi-AZ Cluster with PgBouncer
    ├── elasticache/     # Redis 7.2 Cluster with failover
    ├── ecs/             # Fargate Cluster, Task Definitions, Auto-scaling policies
    ├── alb/             # Application Load Balancer, SSL Listeners, Target Groups
    ├── s3/              # Private S3 buckets, lifecycle policies, CloudFront OAI
    └── cloudfront/      # CDN distribution for React SPA frontend
```

---

## 4. Continuous Integration & Continuous Deployment (CI/CD)

The automated deployment pipeline is implemented via **GitHub Actions** with strict quality and security gates:

```mermaid
flowchart LR
    Commit[Git Push to main] --> Gate1{Stage 1: Lint & Types}
    Gate1 --> Gate2{Stage 2: Unit & E2E Tests}
    Gate2 --> Gate3{Stage 3: Security & SAST}
    
    subgraph BuildPush["Stage 4: Container Build"]
        Gate3 --> BuildAPI[Docker Build & Push to Amazon ECR]
        Gate3 --> BuildUI[Vite Build & Sync to S3 / CloudFront]
    end

    subgraph Deploy["Stage 5: Zero-Downtime Rollout"]
        BuildAPI --> RunMigrations[Run PostgreSQL Migration Task in ECS]
        RunMigrations --> ECSDeploy[ECS Rolling Update Task Deployment]
        BuildUI --> InvalidateCF[Invalidate CloudFront Cache]
    end
```

### 4.1 Pipeline Gates & Rules
1. **Gate 1 (Linting & Typing):** Runs `npm run lint` and `tsc --noEmit` across both backend and frontend.
2. **Gate 2 (Automated Testing):** Runs Jest unit test suites and Supertest integration tests with a 90%+ pass criteria.
3. **Gate 3 (Security Audit):** Runs Trivy container vulnerability scanner and npm audit check to block known CVEs.
4. **Zero-Downtime Deployments:** AWS ECS rolling update guarantees new tasks pass health checks (`/api/v1/health`) before old tasks are drained and terminated.
