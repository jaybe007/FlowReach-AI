# PHASE 15 ANOMALY DETECTION GUIDE

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 15  
**Topic:** Multi-Domain Statistical Anomaly Scanning & Alerting

---

## 1. Monitored Operational Domains

The `AnomalyDetectionService` inspects operations across five key enterprise domains:
1. **Sales Velocity:** Deal progression velocity, unexpected stage stalls, pipeline stagnation.
2. **Marketing & Outreach:** Bounce rate spikes, unsubscription surges, deliverability dips.
3. **Customer Retention:** Usage velocity decay, dropped session frequency, unresolved ticket backlogs.
4. **AI Operations & Costs:** Spikes in token consumption, latency regressions, repeated execution failures.
5. **Platform Health:** API error rate surges, background queue delays.

---

## 2. Statistical Deviation Model

Anomalies are detected by comparing real-time operational metrics against a 30-day rolling baseline:
$$\text{Deviation \%} = \frac{\text{Actual Value} - \text{Baseline Value}}{\text{Baseline Value}} \times 100$$
- **Warning Threshold:** $|\text{Deviation}| \ge 50\%$.
- **Critical Threshold:** $|\text{Deviation}| \ge 100\%$ or failure of critical health invariants.

---

## 3. Anomaly Lifecycle & Resolution

1. **Detected:** Recorded in `ai_anomaly_events` with suggested diagnostic actions.
2. **Investigating:** Operational or executive user acknowledges the alert.
3. **Resolved:** Normal conditions restored or mitigation action approved.
4. **False Positive:** User marks alert as expected variance, updating baseline tolerance.
