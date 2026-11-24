# PHASE 15 AI EXPERIMENTATION GUIDE

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 15  
**Topic:** A/B Testing, Controlled Prompt Iteration & Performance Benchmarking

---

## 1. Experimentation Framework (`AiExperiment`)

FlowReach AI incorporates continuous self-optimizing agent capability through controlled A/B experimentation. Organizations can test variations of:
- Outreach email subject lines and call-to-actions.
- Proposal discount strategies and executive summaries.
- Telegram bot conversational tones (e.g. consultative vs direct).

---

## 2. Statistical Split & Metric Tracking

- **Traffic Splitting:** Leads and opportunities are hashed uniformly into Control (Variant A) and Candidate (Variant B) buckets.
- **Tracked Conversion Metrics:**
  - Email open and reply rates.
  - Proposal acceptance rate.
  - Time-to-close velocity.
- **Statistical Significance Guardrail:** Experiments require a minimum sample size ($N \ge 100$ per variant) and $p < 0.05$ before a candidate prompt can be promoted to default production.

---

## 3. Automated Promotion & Rollback

Through the `AgentOptimizationService`, administrators can review running experiments. If a candidate variant demonstrates statistically superior conversion, it can be promoted with one click, automatically updating `AiModelVersion.isActive`.
