# FlowReach AI – Phase 11 AWS Cloud Security Assessment
## Infrastructure Hardening, VPC Topology, IAM Least Privilege, KMS, and Cloud Defense

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-AWS-011  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary

FlowReach AI production environments are architected natively on Amazon Web Services (AWS) using infrastructure-as-code principles. The platform enforces the **AWS Well-Architected Framework: Security Pillar** and aligns with the **CIS AWS Foundations Benchmark v3.0**.

Phase 11 assesses, formalizes, and verifies cloud security controls protecting the VPC network perimeter, containerized execution runtime (AWS ECS Fargate), persistent databases (Amazon RDS PostgreSQL), in-memory caching (Amazon ElastiCache Redis), and cryptographic key management (AWS KMS).

---

## 2. VPC Network Segmentation & Security Group Topography

FlowReach AI deploys across a dedicated Virtual Private Cloud (VPC) spanning multiple Availability Zones (AZs) for high availability and fault isolation:

```mermaid
flowchart TD
    Internet((Public Internet)) --> CloudFront[AWS CloudFront & WAF]
    CloudFront --> ALB[Application Load Balancer\nPublic Subnets AZ-a, AZ-b]
    
    subgraph PrivateCompute [Private Application Subnets - No Public IPs]
        ECS1[ECS Task: NestJS API]
        ECS2[ECS Task: BullMQ Worker]
        NAT[NAT Gateway]
    end
    
    subgraph IsolatedData [Isolated Database Subnets - No Internet Routing]
        RDS[(Amazon RDS PostgreSQL\nMulti-AZ Primary & Standby)]
        Redis[(Amazon ElastiCache Redis\nCluster Mode)]
    end
    
    ALB -->|Port 3000 Security Group Rule| ECS1
    ECS1 -->|Port 5432 Ingress Only| RDS
    ECS1 -->|Port 6379 Ingress Only| Redis
    ECS2 -->|Port 5432 Ingress Only| RDS
    ECS2 -->|Port 6379 Ingress Only| Redis
    ECS1 -->|Outbound HTTPS via NAT| NAT
    ECS2 -->|Outbound HTTPS via NAT| NAT
    NAT --> Internet
```

### 2.1 Security Group Firewall Rules

| Security Group ID | Tier / Role | Allowed Ingress | Allowed Egress |
| :--- | :--- | :--- | :--- |
| `sg-alb` | Application Load Balancer | Ports 80, 443 from `0.0.0.0/0` | Port 3000 to `sg-ecs-api` |
| `sg-ecs-api` | NestJS API Tasks | Port 3000 from `sg-alb` only | Port 5432 to `sg-rds`, Port 6379 to `sg-redis`, Port 443 via NAT |
| `sg-ecs-worker` | BullMQ Worker Tasks | None (no ingress listener) | Port 5432 to `sg-rds`, Port 6379 to `sg-redis`, Port 443 via NAT |
| `sg-rds` | PostgreSQL Database | Port 5432 from `sg-ecs-api` & `sg-ecs-worker` only | Deny All |
| `sg-redis` | Redis Cache Cluster | Port 6379 from `sg-ecs-api` & `sg-ecs-worker` only | Deny All |

---

## 3. AWS IAM Least Privilege Governance

FlowReach AI enforces granular, task-specific IAM roles, preventing credential lateral movement:

1. **ECS Task Execution Role (`FlowReachTaskExecutionRole`):**
   - Granted access only to pull container images from Amazon ECR and push logs to Amazon CloudWatch.
   - Granted `kms:Decrypt` access specifically scoped to the AWS Secrets Manager production secrets ARN.
2. **ECS Task Role (`FlowReachTaskRole`):**
   - Permissions granted to runtime application code:
     - `s3:GetObject`, `s3:PutObject` scoped to `arn:aws:s3:::flowreach-production-assets/*`.
     - `ses:SendRawEmail` for transactional communications.
   - **Zero Administrative Permissions:** Explicitly denied `iam:*`, `ec2:*`, and `rds:*` control plane permissions.
3. **IAM User Deprecation:**
   - No human developer has permanent IAM user credentials. Deployment automation operates through short-lived OIDC-federated GitHub Actions roles.

---

## 4. Cryptographic Key Management (AWS KMS)

All persistent data at rest is encrypted using AWS Key Management Service (KMS) Customer Managed Keys (CMKs):

- **Key Aliases:** `alias/flowreach-prod-db`, `alias/flowreach-prod-s3`, `alias/flowreach-prod-secrets`.
- **Key Policy:** Key policies mandate access only by designated service principals (`rds.amazonaws.com`, `s3.amazonaws.com`, `secretsmanager.amazonaws.com`).
- **Automated Key Rotation:** Enabled across all CMKs, generating a new backing key every 365 days while preserving decryption compatibility for historic ciphertexts.

---

## 5. Perimeter Protection: AWS WAF & AWS Shield

### 5.1 AWS WAF Rule Configuration
The ALB is protected by an AWS WAF WebACL incorporating:
1. **AWSManagedRulesCommonRuleSet:** Blocks OWASP Top 10 web vulnerabilities.
2. **AWSManagedRulesKnownBadInputsRuleSet:** Filters known exploits (e.g., Log4j, remote command execution).
3. **AWSManagedRulesSQLiRuleSet:** Detects SQL injection attempts at the edge.
4. **Rate-Based Rule:** Rejects IPs exceeding 1,000 requests per 5 minutes with HTTP 429.
5. **Geo-Blocking:** Blocks network requests originating from sanctioned jurisdictions.

### 5.2 AWS Shield
Standard DDoS mitigation is enabled by default, mitigating SYN floods, UDP reflection, and DNS query floods at Layers 3 and 4.

---

## 6. Continuous Cloud Threat Detection & Audit

1. **Amazon GuardDuty:** Continuously analyzes AWS CloudTrail management events, VPC Flow Logs, and DNS logs using machine learning to detect compromised instances, unauthorized IAM behavior, and reconnaissance.
2. **AWS CloudTrail:** Multi-region audit trail recording all AWS API calls, with log file validation enabled and delivery to an immutable, KMS-encrypted S3 bucket.
3. **AWS Security Hub:** Aggregates security findings against the CIS AWS Foundations Benchmark, tracking real-time compliance posture.
