# FlowReach AI – Phase 13 Maintenance & Platform Lifecycle Guide
## Scheduled Maintenance Windows, Dependency Updates, SSL Expiry & Key Rotations

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  

---

## 1. Maintenance Windows Schedule

To minimize disruption to international enterprise tenants operating across multiple time zones:

- **Weekly Routine Window:** **Sundays 03:00 – 05:00 UTC** (Lowest global traffic).
- **Advance Notification:** Tenant administrators receive automated email and dashboard notices 72 hours in advance of any maintenance that could impact availability.
- **Emergency Security Patches:** Critical zero-day vulnerability fixes (CVSS ≥ 9.0) are deployed immediately without waiting for standard maintenance windows.

---

## 2. Dependency & Framework Upgrades

1. **Monthly Dependency Review:** Dependencies are scanned on the 1st of every month via `npm audit` and Dependabot.
2. **Minor & Patch Updates:** Applied monthly after passing full CI/CD suite in staging for 7 days.
3. **Major Node.js / Framework Upgrades:** Evaluated quarterly in dedicated test branches.

---

## 3. SSL/TLS Certificate Lifecycle

- **Certificate Authority:** AWS Certificate Manager (ACM).
- **Auto-Renewal:** ACM certificates automatically renew 60 days before expiration via DNS validation with Amazon Route 53.
- **Expiry Monitoring:** CloudWatch alarm evaluates certificate validity and raises warnings if any certificate has < 30 days remaining.

---

## 4. Master Secret & Key Rotation Schedule

| Secret / Key Type | Rotation Frequency | Procedure |
| :--- | :--- | :--- |
| **JWT Access/Refresh Secrets** | Every 90 Days | Generate new secret in Secrets Manager, deploy rolling ECS tasks with dual-validation window. |
| **Database Master Password** | Every 180 Days | Update RDS master password via AWS Secrets Manager auto-rotation Lambda. |
| **Redis Auth Token** | Every 180 Days | Update ElastiCache auth token using two-token rotation (`SET-AUTH-TOKEN`). |
| **KMS Customer Master Key** | Annual (365 Days) | AWS KMS automatic key rotation enabled. |
