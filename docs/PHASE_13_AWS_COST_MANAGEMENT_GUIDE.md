# FlowReach AI – Phase 13 AWS Cost Management Guide
## Infrastructure Resource Budget, Cost Breakdown & Optimization Rules

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  

---

## 1. Production Monthly Cloud Budget Overview

The estimated baseline AWS expenditure for FlowReach AI production infrastructure is approximately **$691.00 USD / month**:

| AWS Resource | Service Role / Tier | Estimated Monthly Cost (USD) | Optimization Strategy |
| :--- | :--- | :--- | :--- |
| **Amazon RDS PostgreSQL** | `db.t4g.large` Multi-AZ, 100GB gp3 | $185.00 | Compute Savings Plans (1-year commitment saves 35%). |
| **ECS Fargate API** | 3 Tasks x 1 vCPU, 2GB RAM | $110.00 | Fargate Savings Plans / Auto-scaling down off-peak. |
| **ECS Fargate Workers** | 3 Tasks x 1 vCPU, 2GB RAM | $110.00 | Queue-based target tracking auto-scaling. |
| **ElastiCache Redis** | `cache.t4g.medium` (2 nodes Multi-AZ) | $98.00 | Reserved node commitment saves 38%. |
| **Amazon VPC NAT Gateways** | 2 NAT Gateways (Multi-AZ) | $65.00 | Route S3 traffic via free VPC Gateway Endpoints. |
| **AWS CloudWatch & WAF** | Logs, Metrics, Alarms & WAF ACL | $45.00 | 30-day log expiration to prevent storage inflation. |
| **ECS Fargate Web** | 2 Tasks x 0.5 vCPU, 1GB RAM | $36.00 | CloudFront caching reduces origin requests by 80%. |
| **Application Load Balancer** | 1 ALB with TLS 1.3 | $25.00 | Single ALB shared between API and Web via path rules. |
| **Amazon S3 Storage** | 250 GB + Versioning + Replication | $12.00 | S3 Intelligent-Tiering transitions files > 90d. |
| **AWS KMS & Route 53** | CMK Keys & DNS Hosted Zone | $5.00 | Baseline domain routing. |
| **TOTAL** | **Enterprise Multi-AZ Stack** | **~$691.00 / month** | **With 1-year Savings Plans: ~$460.00 / month** |

---

## 2. Cost Governance Rules

1. **Mandatory Tagging:** All AWS resources must include `Environment`, `Owner: Cloud Current International Limited`, and `Project: FlowReach AI`.
2. **AWS Budgets Alerting:** Configured at **$800.00/month**. Alerts trigger at 80% ($640) and 100% ($800) forecast.
3. **No Automatic Production Resource Termination:** Cost alerts NEVER automatically shut down production databases, caches, or API tasks. Any cost-saving action affecting availability requires signed human approval.
