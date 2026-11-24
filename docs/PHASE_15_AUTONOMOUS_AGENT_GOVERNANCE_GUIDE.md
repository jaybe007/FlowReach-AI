# PHASE 15 AUTONOMOUS AGENT GOVERNANCE GUIDE

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 15  
**Topic:** Server-Side Autonomy Levels, Safe Action Boundaries & Circuit Breakers

---

## 1. Architectural Guardrail Philosophy

Autonomous agents in FlowReach AI operate under a **zero-trust model**. Agents are never permitted to:
1. Elevate their own autonomy level.
2. Override server-side permission policies.
3. Execute critical enterprise actions without human sign-off.
4. Exceed per-organization daily financial spending limits.

---

## 2. Server-Side Policy Model (`AiAutonomyPolicy`)

Each agent operates under a specific policy per organization:
- `organisationId`: Multi-tenant boundary.
- `agentCode`: Unique agent identifier (e.g. `discovery_agent`, `outreach_agent`).
- `autonomyLevel`: Integer (0, 1, 2, 3, or 4).
- `allowedAutonomousActions`: Array of permissible action names for Level 3.
- `spendingLimitPerDayUsd`: Maximum daily LLM and infrastructure cost allowance.
- `currentDaySpentUsd`: Real-time daily spend accumulation.
- `requiresHumanOverrideFor`: Mandatory approval action list.
- `isCircuitBreakerTripped`: Emergency cutoff toggle.

---

## 3. Circuit Breakers & Automated Rollback

If an agent experiences:
- 3 consecutive API execution errors within a 5-minute rolling window, or
- Cumulative daily token spend exceeding `spendingLimitPerDayUsd`,

the circuit breaker automatically trips (`isCircuitBreakerTripped = true`). The agent's effective level is immediately dropped to Level 0 (Observation Only) and an operational incident is logged to `AiAnomalyEvent` with severity `critical`.
