# PHASE 15 BUSINESS DECISION ENGINE GUIDE

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 15  
**Topic:** Business Decision Support & Recommendation Hub

---

## 1. Engine Objective

The Business Decision Support Engine (`BusinessDecisionService`) aggregates predictions, forecasts, and anomaly alerts into concrete, auditable strategic recommendations (`AiRecommendation`). It bridges the gap between raw analytical data and real-world business execution.

---

## 2. Recommendation Schema (`AiRecommendation` & `AiRecommendationEvidence`)

Each recommendation encapsulates:
- `title`: Concise imperative action (e.g., "Accelerate Enterprise Outreach on TechCorp Account").
- `problemStatement`: Operational observation driving the recommendation.
- `recommendedAction`: Step-by-step workflow or task to execute.
- `expectedBenefit`: Measurable financial or velocity impact (e.g. "+$45,000 deal size").
- `estimatedCost`: Optional resource cost in USD.
- `riskLevel`: `'low'`, `'medium'`, `'high'`, `'critical'`.
- `evidences`: Relational array of citations (`metricName`, `metricValue`, `description`).

---

## 3. Human Approval Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING: AI Synthesizes Recommendation
    PENDING --> APPROVED: Executive Human Approval
    PENDING --> REJECTED: Executive Decline
    APPROVED --> EXECUTED: Dispatched to Workflow Engine
    REJECTED --> FEEDBACK: Feedback Captured for Model Reinforcement
    EXECUTED --> [*]
    FEEDBACK --> [*]
```

### 3.1 Decision Audit Trail
When a user approves or declines:
- `approvedById` and `approvedAt` are recorded.
- An `AiFeedbackRecord` is created with `sentimentScore` (+1.0 for approvals, -0.5 for declines), creating a persistent reinforcement dataset.
