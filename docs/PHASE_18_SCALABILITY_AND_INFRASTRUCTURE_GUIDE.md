# FlowReach AI — Phase 18: Scalability, Cloud Infrastructure & Cost Engineering Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_SCALABILITY_AND_INFRASTRUCTURE_GUIDE.md`  

---

## 1. Executive Summary

As FlowReach AI scales internationally to serve thousands of customer organisations, enterprise conglomerates, and white-label agencies, underlying cloud infrastructure must expand smoothly while maintaining high availability, sub-second API latencies, and rigorous cost governance.

This guide outlines the production deployment topology on Amazon Web Services (AWS), database connection pooling, caching strategies, and capacity expenditure models.

---

## 2. Global Multi-Region Deployment Topology

```mermaid
flowchart TD
    User["Global Enterprise Users<br/>(Web, Mobile, Telegram, API)"] --> Route53["Amazon Route 53<br/>(Latency-Based Global DNS)"]
    
    Route53 --> WAF["AWS WAF v2<br/>(DDoS, Bot Defense, Rate Limiting)"]
    WAF --> CloudFront["Amazon CloudFront CDN<br/>(Global Static Asset Delivery & TLS Termination)"]
    
    subgraph MultiAZ_VPC ["Multi-AZ Amazon Virtual Private Cloud (VPC)"]
        CloudFront --> ALB["Application Load Balancer (ALB)<br/>(TLS 1.3 Termination & Path Routing)"]
        
        ALB --> ECS_API["AWS ECS Fargate API Service<br/>(Auto-Scaling: 2 to 20 Tasks)"]
        
        ECS_API --> RDS_Proxy["Amazon RDS Proxy<br/>(Database Connection Pooling)"]
        RDS_Proxy --> RDS_Primary["Amazon Aurora PostgreSQL 16 Multi-AZ<br/>(UUIDv7, GIN JSONB, Models 1-235)"]
        RDS_Primary -.->|Asynchronous Replication| RDS_Replica["Aurora Read Replica (Multi-AZ)"]
        
        ECS_API --> Redis_Cluster["Amazon ElastiCache Redis 7.2 Cluster<br/>(Tenant Caching & BullMQ Queues)"]
        
        ECS_API --> BullMQ_Workers["AWS ECS Fargate Asynchronous Workers<br/>(Email, WhatsApp, CRM Sync, AI Batch)"]
        BullMQ_Workers --> RDS_Proxy
        BullMQ_Workers --> Redis_Cluster
    end
    
    ECS_API --> S3_Vault["Amazon S3 Secure Object Storage<br/>(Documents, Brand Logos, Audit Exports)"]
```

---

## 3. Database Connection Pooling & Scale

- **Amazon RDS Proxy:** Sits between ECS Fargate tasks and PostgreSQL, multiplexing database connections to prevent connection starvation during traffic surges.
- **Connection Ceiling:** Set to 200 pooled connections, efficiently servicing up to 2,000 concurrent API worker threads.
- **Read/Write Splitting:** High-volume analytics, reporting queries, and read-only AI question lookups route to the Aurora Read Replica, reserving primary write capacity for transactional CRM, billing, and provisioning events.

---

## 4. Tenant-Aware Rate Limiting & Fair-Use Controls

To prevent a single tenant from starving shared cluster resources:
1. **Sliding-Window Rate Limiting:** Enforced via Redis across IP addresses and tenant IDs:
   - *Standard Tier:* 100 requests / minute
   - *Professional Tier:* 300 requests / minute
   - *Enterprise Conglomerate Tier:* 1,500 requests / minute
2. **BullMQ Fair-Share Queueing:** Workers process jobs using round-robin tenant queues, ensuring high-volume outreach campaigns from one organisation do not delay urgent transactional webhooks from another.

---

## 5. Capacity & Monthly Infrastructure Cost Estimates

Based on a baseline deployment servicing 1,000 active tenants and 50,000 daily active users:

| AWS Infrastructure Component | Specification / Sizing | Estimated Monthly Cost (USD) |
| :--- | :--- | :---: |
| **AWS ECS Fargate (API Tasks)** | 4 vCPU, 8 GB RAM (Auto-scaling 2–8 tasks) | \$240.00 |
| **AWS ECS Fargate (Workers)** | 2 vCPU, 4 GB RAM (Auto-scaling 2–4 tasks) | \$120.00 |
| **Amazon Aurora PostgreSQL 16** | db.r6g.large (Multi-AZ with 1 Read Replica) | \$310.00 |
| **Amazon RDS Proxy** | Managed Connection Pooling | \$35.00 |
| **Amazon ElastiCache Redis 7.2** | cache.m6g.large (Multi-AZ Replication) | \$135.00 |
| **Application Load Balancer (ALB)** | Multi-AZ with WAF v2 enabled | \$45.00 |
| **Amazon CloudFront & Route 53** | Global CDN Edge Delivery (1 TB transfer) | \$85.00 |
| **Amazon S3 & KMS** | 500 GB Standard Storage + CMK Encryption | \$25.00 |
| **AWS Secrets Manager & CloudWatch** | Alarms, Metric Logs & Secret Storage | \$35.00 |
| **Total Estimated Infrastructure** | **High-Availability Multi-AZ Architecture** | **\$1,030.00 / month** |

*Note: Unit infrastructure cost averages approximately **\$1.03 per tenant / month**, delivering strong gross margins (>85%) on SaaS subscription tiers.*
