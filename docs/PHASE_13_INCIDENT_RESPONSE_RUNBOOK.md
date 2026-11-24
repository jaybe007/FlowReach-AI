# FlowReach AI – Phase 13 Incident Response Runbook
## 7-Stage Incident Lifecycle, Severity Triage, Roles & Root-Cause Postmortems

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  

---

## 1. 7-Stage Incident Management Lifecycle

FlowReach AI enforces a structured incident lifecycle compliant with ISO/IEC 27001 and SOC 2 Type II:

```
[ 1. DETECTED ] ---> [ 2. TRIAGED ] ---> [ 3. INVESTIGATING ] ---> [ 4. CONTAINED ]
                                                                           |
[ 7. CLOSED (Postmortem) ] <--- [ 6. RECOVERED ] <--- [ 5. ERADICATED ] <---+
```

1. **Detected:** Alert fires or customer reports outage. Incident record created in `/operations`.
2. **Triaged:** Severity assigned (`SEV1` Critical down to `SEV4` Minor). Incident Commander assigned.
3. **Investigating:** Logs, metrics, and recent deployments inspected.
4. **Contained:** Mitigation applied (e.g. rolling back release, rate-limiting malicious IP, scaling tasks).
5. **Eradicated:** Root cause permanently removed or isolated.
6. **Recovered:** Services verified fully operational across all tenants.
7. **Closed:** Root-cause analysis (RCA) and blameless postmortem published within 48 hours.

---

## 2. Severity Classification Matrix

- **SEV1 – Critical (Total Outage / Data Breach):**
  - Definition: Core platform unavailable for > 10% of users, or potential unauthorized data access.
  - SLA: 15-minute response, hourly executive updates, 72-hour statutory breach report if PII involved.
- **SEV2 – Major (Severe Degradation):**
  - Definition: Key subsystem offline (e.g. all webhook dispatches failing or lead discovery frozen).
  - SLA: 30-minute response, updates every 2 hours.
- **SEV3 – Moderate (Partial Impairment):**
  - Definition: Non-critical feature impaired (e.g. CSV exports delayed, minor UI discrepancy).
  - SLA: 2-hour response, daily updates.
- **SEV4 – Minor (Cosmetic / Low Priority):**
  - Definition: Minor glitch with acceptable workaround.
  - SLA: Resolved in next standard release sprint.

---

## 3. Blameless Postmortem Template

Every SEV1 and SEV2 incident requires an RCA document containing:
1. **Executive Summary:** What happened, customer impact, downtime duration.
2. **Incident Timeline:** Minute-by-minute log of alerts, investigations, and mitigation actions.
3. **Root Cause Analysis:** 5-Whys methodology identifying systemic contributing factors.
4. **Action Items:** Specific Jira/Linear tasks assigned to engineers with due dates.
