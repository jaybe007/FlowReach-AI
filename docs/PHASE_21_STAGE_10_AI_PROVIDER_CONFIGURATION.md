# FLOWREACH AI — PHASE 21, STAGE 10 AI PROVIDER CONFIGURATION
## MULTI-PROVIDER ORCHESTRATION, TOKEN PRICING & CIRCUIT BREAKER RUNBOOK

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 10 of 14 — AI Workflow Intelligence, Synthesis & Natural-Language Orchestration  
**Document:** AI Provider Integration, Environment Setup, Quotas & Reliability Guide  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. SUPPORTED AI PROVIDERS & MODELS

FlowReach AI provides a provider-agnostic abstraction layer (`EnterpriseWorkflowAiProviderService`) supporting four primary execution engines:

| Provider | Default Model | Fallback Model | Primary Use Case | Output Format |
|---|---|---|---|---|
| **OpenAI** | `gpt-4o-mini` | `gpt-4o` | High-velocity requirements parsing, DAG synthesis, explanation | JSON Object / Text |
| **Google Gemini** | `gemini-1.5-flash` | `gemini-1.5-pro` | Long-context execution log analysis, complex repair synthesis | JSON Object / Text |
| **Anthropic** | `claude-3-5-sonnet` | `claude-3-haiku` | Deep architectural review, AST validation, optimization | JSON Object / Text |
| **Mock Engine** | `mock-workflow-engine-v1` | `rule-interpreter-v1` | Automated testing, offline staging, disconnected environments | Deterministic JSON |

---

## 2. ENVIRONMENT VARIABLES CONFIGURATION

Configure the following variables in `apps/api/.env`:

```bash
# ==============================================================================
# FLOWREACH AI — AI WORKFLOW ORCHESTRATION CONFIGURATION
# ==============================================================================

# Default Provider Selection ('openai', 'gemini', 'anthropic', 'mock')
DEFAULT_AI_PROVIDER=openai

# OpenAI Configuration
OPENAI_API_KEY=sk-proj-your-api-key-here
OPENAI_MODEL=gpt-4o-mini
OPENAI_REQUEST_TIMEOUT_MS=15000

# Google Gemini Configuration
GEMINI_API_KEY=AIzaSy-your-gemini-key-here
GEMINI_MODEL=gemini-1.5-flash
GEMINI_REQUEST_TIMEOUT_MS=15000

# Anthropic Configuration
ANTHROPIC_API_KEY=sk-ant-your-anthropic-key-here
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
ANTHROPIC_REQUEST_TIMEOUT_MS=15000

# Enterprise Safety & Quotas
MAX_AI_PROMPT_CHARACTERS=2000
MAX_CONCURRENT_SESSIONS_PER_ORG=3
TENANT_AI_RATE_LIMIT_PER_MINUTE=10
```

---

## 3. TOKEN ACCOUNTING & PRICING MATRIX

Every request dispatched to an external provider is metered and persisted to `EnterpriseWorkflowAiUsageRecord` (Model 323). Estimated USD costs are calculated as follows:

$$\text{Cost}_{\text{USD}} = \frac{(\text{PromptTokens} \times P_{\text{in}}) + (\text{CompletionTokens} \times P_{\text{out}})}{1,000}$$

| Provider / Model | Prompt Token Cost ($P_{\text{in}}$ / 1K) | Completion Token Cost ($P_{\text{out}}$ / 1K) | Blended Avg / Request |
|---|---|---|---|
| `gpt-4o-mini` | \$0.00015 | \$0.00060 | ~\$0.00018 |
| `gemini-1.5-flash` | \$0.000075 | \$0.00030 | ~\$0.00010 |
| `claude-3-5-sonnet` | \$0.00300 | \$0.01500 | ~\$0.00420 |
| `mock-engine` | \$0.00000 | \$0.00000 | \$0.00000 |

---

## 4. RELIABILITY, CIRCUIT BREAKERS & FALLBACK POLICIES

To prevent downstream third-party outages from disrupting workflow operations:

1. **Request Timeout:** All HTTP calls to AI providers use `AbortSignal.timeout(15000)`. If a provider does not respond within 15 seconds, the call is aborted.
2. **Defensive Rule Fallback:** If an external API call fails, times out, or encounters a 429/5xx status code:
   - The provider service automatically invokes the deterministic rule-based engine.
   - The operation completes without throwing an unhandled exception to the end user.
   - A warning log is emitted: `Primary provider failed. Executing mock/rule fallback.`
3. **Decoupled Architecture:** AI generation is decoupled from workflow execution. An outage of an AI provider has **zero impact** on active running workflow executions in the worker cluster.
