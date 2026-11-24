# FlowReach AI – Phase 13 AWS Infrastructure Architecture
## Multi-AZ VPC, ECS Fargate, RDS PostgreSQL, ElastiCache Redis, ALB & Security Topography

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  
**Cloud Provider:** Amazon Web Services (AWS)  
**Primary Region:** `us-east-1` (US East - N. Virginia)  

---

## 1. Architectural Overview & Topography

FlowReach AI is deployed on a modern, highly available, Multi-AZ serverless container infrastructure powered by AWS:

```
+---------------------------------------------------------------------------------------------------+
|                                      AMAZON WEB SERVICES (AWS)                                    |
|                                                                                                   |
|  [ AWS Route 53 (DNS) ] ---> [ AWS WAF (Web Application Firewall) ]                               |
|                                        |                                                          |
|                                        v                                                          |
|                    [ Internet-Facing Application Load Balancer (ALB) ]                            |
|                            (HTTPS / TLS 1.3 - us-east-1a & us-east-1b)                            |
|                                        |                                                          |
|                  +---------------------+---------------------+                                    |
|                  | Path: /api/*, /oauth/*                    | Path: /* (Default)                 |
|                  v                                           v                                    |
|         [ ALB API Target Group ]                   [ ALB Web Target Group ]                       |
|         (Port 3000, Health: /api/v1/health)        (Port 80, Health: /health)                     |
+------------------+-------------------------------------------+------------------------------------+
                   |                                           |
   ================|===========================================|=================================
   PRIVATE VPC APPLICATION SUBNETS (10.100.10.0/24 & 10.100.11.0/24)
   ================|===========================================|=================================
                   v                                           v
   +-------------------------------+           +-------------------------------+
   | Amazon ECS Fargate Cluster    |           | Amazon ECS Fargate Web Tasks  |
   | (FlowReach NestJS API Tasks)  |           | (Nginx Alpine SPA Containers) |
   | - 3 Tasks (1 vCPU, 2GB RAM)   |           | - 2 Tasks (0.5 vCPU, 1GB RAM) |
   +---------------+---------------+           +-------------------------------+
                   |
                   | In-Memory Queues & Async Processing
                   v
   +-------------------------------+
   | Amazon ECS Fargate Workers    |
   | (17 BullMQ Queue Processors)  |
   | - 3 Tasks (1 vCPU, 2GB RAM)   |
   +---------------+---------------+
                   |
   ================|=============================================================================
   PRIVATE VPC DATA SUBNETS (10.100.20.0/24 & 10.100.21.0/24 - NO PUBLIC INTERNET ACCESS)
   ================|=============================================================================
                   |
         +---------+---------+
         |                   |
         v                   v
   +--------------------+  +--------------------+
   | Amazon RDS Postgres|  | ElastiCache Redis  |
   | Multi-AZ (db.t4g)  |  | Multi-AZ (cache.t4)|
   | - Port 5432        |  | - Port 6379        |
   | - gp3 Encrypted    |  | - Auth Token / TLS |
   +--------------------+  +--------------------+
```

---

## 2. Selected AWS Services & Justifications

1. **Amazon VPC:** Segmented into Public subnets (ALB, NAT Gateways), Private Application subnets (ECS tasks), and isolated Private Data subnets (RDS, Redis).
2. **Application Load Balancer (ALB):** Terminates TLS 1.3 using ACM certificates, forces HTTP-to-HTTPS redirection, and routes paths to appropriate container target groups.
3. **Amazon ECS with AWS Fargate:** Eliminates EC2 server management, OS patching, and capacity planning. Containers scale horizontally with zero host maintenance.
4. **Amazon RDS for PostgreSQL (Multi-AZ):** Active-standby replication across separate availability zones. Automated failover occurs within 60–120 seconds in case of infrastructure faults.
5. **Amazon ElastiCache for Redis:** Redis 7.2 replication group with automatic failover, in-transit encryption, and auth token protection, supporting BullMQ queues and cache.
6. **Amazon S3:** Private bucket with server-side encryption (AES-256), versioning, and lifecycle expiration rules for document storage and backup dumps.
7. **AWS CloudWatch & Alarms:** Centralized metrics and logging with actionable alarms tied to Amazon SNS for email and webhook notifications.
8. **AWS Secrets Manager:** Secure storage and injection of database credentials, Redis auth tokens, and API secrets into ECS tasks at launch time.
9. **AWS WAF:** Protects against common web exploits, SQL injection, cross-site scripting, and volumetric HTTP request floods.

---

## 3. High Availability and Fault Tolerance

- **Multi-AZ Redundancy:** Every tier (ALB, ECS Fargate, RDS PostgreSQL, ElastiCache Redis) spans at least two Availability Zones (`us-east-1a` and `us-east-1b`).
- **Zero Single Point of Failure (SPOF):** If an entire AWS data center experiences an outage, traffic automatically shifts to the healthy zone without manual intervention.
- **Rolling Deployments:** ECS services maintain `minimumHealthyPercent = 100` and `maximumPercent = 200`, ensuring that new container versions are verified healthy before previous tasks are decommissioned.
