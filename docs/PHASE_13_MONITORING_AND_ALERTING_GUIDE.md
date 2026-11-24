# FlowReach AI – Phase 13 Monitoring & Alerting Guide
## CloudWatch Alarms, Metric Thresholds, Notification Escalation & Health Probes

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  

---

## 1. Monitoring Telemetry Architecture

FlowReach AI employs deep telemetry across four distinct system layers:

1. **Host & Container Layer (AWS/ECS):**
   - `CPUUtilization` (Alarm threshold: > 80% for 5 min)
   - `MemoryUtilization` (Alarm threshold: > 85% for 5 min)
2. **Network & Ingress Layer (AWS/ApplicationELB):**
   - `HTTPCode_Target_5XX_Count` (Alarm threshold: > 10 errors over 5 min)
   - `TargetResponseTime` (Alarm threshold: P95 > 800ms)
3. **Database & Cache Layer (AWS/RDS & AWS/ElastiCache):**
   - `FreeStorageSpace` (Alarm threshold: < 10 GB)
   - `DatabaseConnections` (Alarm threshold: > 80% of max pool)
   - `EngineCPUUtilization` (Alarm threshold: > 75%)
4. **Application & Queue Layer (BullMQ & HealthMonitorService):**
   - Queue backlog depth (Alarm threshold: > 500 unhandled jobs)
   - Webhook delivery consecutive failures (> 10 consecutive failures)

---

## 2. Notification Escalation Matrix

Alarms are published to the Amazon SNS topic `flowreach-production-operational-alerts` and escalated according to severity:

| Severity | Target Response Time | Channels | Escalation Path |
| :--- | :--- | :--- | :--- |
| **Critical** | < 15 Minutes | SMS, PagerDuty, Telegram Alert Bot, Email | Primary On-Call → Secondary SRE → VP Engineering |
| **High** | < 30 Minutes | Telegram Alert Bot, Email, Slack `#devops-alerts` | Primary On-Call → Secondary SRE |
| **Medium** | < 2 Hours | Slack `#devops-alerts`, Dashboard | On-Call Engineer |
| **Low / Info**| Next Business Day | Operations Center Dashboard (`/operations`) | Backlog Triage |

---

## 3. Suppressing Alert Storms

To prevent operator notification fatigue during cascading failures:
- **Alarm Deduplication:** CloudWatch metric alarms enforce `evaluation_periods = 2` (requires 2 consecutive breaches before firing).
- **Composite Alarms:** Ingress 5xx alarms suppress individual container crash alarms if ALB ingress failure is the primary cause.
- **Auto-Resolve:** When metrics return below threshold for 2 consecutive periods, an `OK` notification is dispatched and the alert state is updated to `RESOLVED`.
