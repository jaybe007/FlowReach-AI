# PHASE 15 MODEL REGISTRY AND GOVERNANCE GUIDE

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 15  
**Topic:** Central Model Registry, Dynamic Routing & Cost Governance

---

## 1. Registry Architecture (`AiEnterpriseModelRegistry` & `AiModelVersion`)

The central model registry decouples application code from external AI providers. It maintains active model metadata, token unit costs, context windows, and operational status:

```prisma
model AiEnterpriseModelRegistry {
  id                 String    @id @default(uuid())
  provider           String    // 'openai', 'anthropic', 'local', 'proprietary'
  modelIdentifier    String    @unique @map("model_identifier") // 'gpt-4o', 'gpt-4o-mini'
  displayName        String    @map("display_name")
  taskCategory       String    @map("task_category") // 'reasoning', 'triage', 'simulation'
  costPerInputToken  Decimal   @default(0.0) @db.Decimal(12, 8)
  costPerOutputToken Decimal   @default(0.0) @db.Decimal(12, 8)
  maxContextWindow   Int       @default(128000)
  isActive           Boolean   @default(true)
}
```

---

## 2. Dynamic Task-Based Model Routing

Instead of routing all requests to the highest-cost frontier model, FlowReach AI dynamically selects the optimal model per workload:

| Task Category | Default Model | Rationale | Cost / 1k Tokens |
| :--- | :--- | :--- | :--- |
| **Strategic Reasoning & Planning** | `gpt-4o` | Deep reasoning for proposal generation, negotiation strategy, and executive synthesis. | \$0.0050 |
| **High-Volume Triage & Categorization**| `gpt-4o-mini` | High-throughput, low-latency evaluation of inbound leads and sentiment analysis. | \$0.00015 |
| **Statistical Pipeline Simulation** | `predictive-v2` | Proprietary deterministic regression & Monte Carlo runs with zero API latency. | \$0.00005 |
| **Semantic Embeddings & Search** | `text-embedding-3-small` | Fast, compact vectors for document similarity and retrieval. | \$0.00002 |

---

## 3. Cost Metering and Budget Caps

The `ModelGovernanceService` records every token consumed during agent execution. When an organization's cumulative usage approaches 90% of its monthly quota, warnings are surfaced; at 100%, non-essential triage agents are throttled while mission-critical outreach is preserved.
