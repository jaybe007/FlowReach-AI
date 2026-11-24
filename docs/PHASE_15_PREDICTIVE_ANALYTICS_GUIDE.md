# PHASE 15 PREDICTIVE ANALYTICS GUIDE

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 15  
**Topic:** Lead Conversion, Deal Win Probability and Factor Attribution

---

## 1. Overview

The Predictive Analytics engine in FlowReach AI calculates calibrated probabilities for sales conversion, deal closing, and customer churn. Rather than acting as an opaque black box, every prediction outputs:
1. **Calibrated Probability Score** (0.00 to 1.00)
2. **Confidence Interval** (e.g., 95% CI [Lower, Upper])
3. **Discrete Contributing Factor Attribution** with positive/negative weighting
4. **Data Quality & Model Version Metadata**

---

## 2. Lead Conversion Scoring

### 2.1 Feature Weighting Matrix
- **Proprietary Lead Score:** Weighted +0.25 for scores $\ge 80$; penalized -0.15 for scores $\le 40$.
- **Source Channel Affinity:** Direct verified channels (Telegram, Discovery Studio) add +0.15; unverified bulk imports subtract -0.05.
- **Executive Profile Completeness:** Direct CXO contact, verified email, and phone number add +0.12.
- **Engagement Recency:** Inbound interactions within 7 days boost probability by +0.18.

### 2.2 Output Representation
Each prediction is persisted to `ai_prediction_records`:
```json
{
  "targetEntityType": "lead",
  "targetEntityId": "lead-uuid-4412",
  "predictionType": "conversion_probability",
  "predictedValue": "high_conversion_likelihood",
  "probabilityScore": 0.88,
  "confidenceIntervalLower": 0.82,
  "confidenceIntervalUpper": 0.94,
  "contributingFactors": [
    { "factor": "high_lead_score", "weight": 0.25, "description": "Proprietary score 85/100" },
    { "factor": "verified_source_channel", "weight": 0.15, "description": "Direct inbound Telegram interaction" },
    { "factor": "complete_executive_profile", "weight": 0.12, "description": "CXO contact details verified" }
  ],
  "dataQualityScore": 0.92,
  "modelVersion": "v1.15.0-ensemble-logistic"
}
```

---

## 3. Deal Win Probability Scoring

- Evaluates open `sales_opportunities`.
- Stage-based historical conversion rates combined with deal size resistance.
- Deals $> \$100,000$ automatically account for multi-committee procurement delays (-0.05).
- Stage progression (e.g. negotiation/contract) anchors probability between 0.70 and 0.95.
