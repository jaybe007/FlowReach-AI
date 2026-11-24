# FlowReach AI – Phase 11 Backup and Disaster Recovery
## Business Continuity, RPO/RTO Targets, Snapshot Schedules, and Restore Drills

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 11 – Enterprise Security, Compliance, Governance, Risk Management and Advanced Platform Protection  
**Document Ref:** SEC-BCDR-012  
**Version:** 1.0  
**Effective Date:** November 2026  

---

## 1. Executive Summary

FlowReach AI business continuity architecture guarantees high availability, data resilience, and rapid recovery from infrastructure failures, data corruption, or regional outages. This document defines the **Disaster Recovery (DR) and Business Continuity Plan (BCP)** aligned with ISO/IEC 27001 control A.5.29 and SOC 2 Availability criteria.

The primary target metrics governing disaster recovery are:
- **Recovery Point Objective (RPO): $\le 15$ Minutes** (maximum tolerable data loss window in a catastrophic event).
- **Recovery Time Objective (RTO): $\le 60$ Minutes** (maximum tolerable duration required to restore full service availability).

---

## 2. Backup Architecture & Data Protection Schedules

```mermaid
flowchart TD
    RDS[(Amazon RDS PostgreSQL\nPrimary Instance)] -->|Continuous Archiving| WAL[Continuous WAL Logs\nS3 Bucket - 15min RPO]
    RDS -->|Daily Automated 02:00 UTC| Snapshot[RDS Snapshot\nEncrypted via KMS]
    Snapshot -->|Cross-Region Replication| BackupRegion[(Secondary AWS Region\nSnapshot Archive)]
    
    S3Prod[(Amazon S3 Asset Bucket\nDocuments & DSR Bundles)] -->|S3 Versioning Enabled| S3Repl[(Cross-Region S3 Replication)]
    
    subgraph Retention [Retention Rules]
        Daily[Daily Snapshots: Retained 35 Days]
        Monthly[Monthly Snapshots: Retained 365 Days]
    end
    
    Snapshot --- Retention
```

### 2.1 Database Backup Specifications (PostgreSQL)
- **Continuous Write-Ahead Log (WAL) Archiving:** Automated continuous physical backup allowing **Point-in-Time Recovery (PITR)** to any second within the past 35 days.
- **Daily Automated Snapshots:** Full storage volume snapshots triggered daily at 02:00 UTC during minimum system traffic.
- **Cross-Region Snapshot Copying:** Automated AWS Backup rule copies daily snapshots from the primary AWS region (e.g., `eu-west-1`) to an isolated secondary region (e.g., `us-east-1`).
- **Encryption:** Snapshots inherit KMS CMK encryption; cross-region copies re-encrypt under the destination region's CMK.

### 2.2 Unstructured Data Storage (Amazon S3)
- **Object Versioning:** Enabled across all asset buckets. Accidental deletion of an object places a delete marker rather than permanently purging the file.
- **Lifecycle Policies:** Incomplete multipart uploads aborted after 7 days; non-current object versions transitioned to S3 Glacier Flexible Retrieval after 90 days.

---

## 3. Disaster Scenarios & Recovery Runbooks

### 3.1 Scenario A: Single Availability Zone Outage
- **Impact:** AZ failure hosting the primary RDS node or active ECS containers.
- **Automated Response:**
  1. Amazon RDS Multi-AZ automatically detects loss of primary health and promotes the synchronous standby replica in the secondary AZ within 60 to 120 seconds.
  2. The application's database endpoint CNAME automatically switches to the newly promoted primary.
  3. ECS Application Auto-Scaling provisions replacement tasks in healthy AZs.
- **Human Intervention:** Zero. Completely automated failover.
- **Expected RTO:** $< 3$ minutes.
- **Expected RPO:** $0$ seconds (synchronous replication).

### 3.2 Scenario B: Catastrophic Database Corruption or Ransomware
- **Impact:** Malicious query execution or logical data corruption across multiple tables.
- **Recovery Runbook:**
  1. **Triage:** Identify exact timestamp $T_{\text{breach}}$ of corruption via `SecurityEvent` log.
  2. **Isolate:** Set maintenance mode on API to prevent ongoing writes.
  3. **Initiate PITR:** Using AWS Management Console or AWS CLI:
     ```bash
     aws rds restore-db-instance-to-point-in-time \
       --source-db-instance-identifier flowreach-prod-db \
       --target-db-instance-identifier flowreach-recovered-db \
       --restore-time 2026-11-24T08:15:00.000Z \
       --db-subnet-group-name flowreach-db-subnets \
       --vpc-security-group-ids sg-rds
     ```
  4. **Validation:** Run automated integrity tests against `flowreach-recovered-db` to verify tenant table consistency.
  5. **Endpoint Switchover:** Point ECS task database environment variables to the recovered instance and restart tasks.
- **Expected RTO:** $\approx 45$ minutes.
- **Expected RPO:** $\le 5$ minutes prior to corruption event.

### 3.3 Scenario C: Complete Cloud Region Outage
- **Impact:** Unprecedented total failure of primary AWS Region.
- **Recovery Runbook:**
  1. Activate Disaster Recovery Team.
  2. Deploy Terraform / CloudFormation templates in the secondary region (`us-east-1`).
  3. Restore latest cross-region RDS snapshot into the secondary VPC.
  4. Deploy ECS Fargate tasks using pre-replicated Amazon ECR container images.
  5. Update Amazon Route 53 DNS records (`app.flowreach.ai`, `api.flowreach.ai`) to route to the secondary ALB.
- **Expected RTO:** $\approx 55$ minutes.
- **Expected RPO:** $\le 15$ minutes.

---

## 4. Disaster Recovery Testing & Verification Schedule

To guarantee that backup systems function when required, FlowReach AI enforces a mandatory **Bi-Annual Disaster Recovery Drill**:

| Drill Frequency | Scope of Drill | Validation Criteria | Last Performed | Next Scheduled |
| :---: | :--- | :--- | :---: | :---: |
| **Bi-Annual** | Point-in-Time Recovery to Isolated Test DB | Verify 100% data integrity, compare row counts of Leads and Users, run schema migration check. | Oct 2026 | Apr 2027 |
| **Annual** | Simulated Region Failover | Deploy secondary region ECS cluster, connect to restored replica, execute synthetic API transactions. | Aug 2026 | Aug 2027 |
| **Monthly** | Automated Snapshot Restoration Check | Automated AWS Lambda script restores random snapshot to temporary micro instance, runs `SELECT 1`, and tears down. | Nov 2026 | Dec 2026 |
