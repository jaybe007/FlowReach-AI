# FlowReach AI – Phase 13 Backup & Restore Guide
## Automated RDS Snapshots, Continuous WAL Archiving, ElastiCache Snapshots & Restore Drills

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  

---

## 1. Backup Strategy Overview

FlowReach AI enforces a multi-tier automated backup policy:

| Data Layer | Backup Method | Frequency | Retention Window | Storage Target |
| :--- | :--- | :--- | :--- | :--- |
| **PostgreSQL DB** | Automated RDS Snapshot | Daily (02:00 UTC) | 30 Days | AWS Encrypted Snapshot Storage |
| **PostgreSQL DB** | Continuous WAL Archiving | Continuous (every 5 min) | 30 Days | Amazon S3 (Point-In-Time-Recovery) |
| **Redis Queues** | ElastiCache Redis Snapshot | Daily (04:00 UTC) | 7 Days | Amazon S3 Encrypted Bucket |
| **Customer Media** | S3 Versioning & Cross-Region | Real-time | 90 Days active | `us-west-2` Replica Bucket |
| **Terraform State** | S3 Bucket Versioning | Every Apply | Permanent | `flowreach-terraform-state` |

---

## 2. Point-in-Time Recovery (PITR)

PostgreSQL transactions are streamed continuously to Write-Ahead Logs (WAL), enabling restoration to **any specific minute** within the last 30 days:

```bash
aws rds restore-db-instance-to-point-in-time \
  --source-db-instance-identifier flowreach-production-postgres \
  --target-db-instance-identifier flowreach-prod-recovered \
  --restore-time "2026-11-24T08:30:00Z" \
  --db-subnet-group-name flowreach-production-db-subnet-group \
  --vpc-security-group-ids sg-0123456789abcdef0
```

---

## 3. Scheduled Restoration Drills

In compliance with SOC 2 Type II and internal operational standards:
> **A backup is not considered valid until an automated or manual restoration drill has succeeded.**

### Restoration Drill Procedure
1. On the 1st of every month, an automated worker restores the latest production snapshot into an isolated staging database.
2. An automated validation suite executes:
   - Row count validation across primary tables (Organisations, Leads, Deals, Users).
   - Referential integrity checks.
   - PII integrity verification.
3. The drill outcome is logged in the `BackupRecord` model (`isRestoreTested: true`, `restoreTestedAt: new Date()`).
4. The temporary drill instance is terminated immediately to minimize cloud expenditure.
