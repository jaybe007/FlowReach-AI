# FLOWREACH AI — PHASE 21, STAGE 7
## DECISION ENGINE SECURITY & SANDBOXING GUIDE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 7 of 14 — Advanced AST Rules, Complex Decision Engine & Business Rules Management  
**Status:** Certified Security Specification  

---

## 1. THREAT MODEL & HARDENING ARCHITECTURE

In a multi-tenant enterprise automation platform, arbitrary expression evaluation is a critical attack vector if not strictly sandboxed. FlowReach AI completely mitigates code injection and sandbox escaping risks through five security layers:

```
[ Untrusted Multi-Tenant Input ]
              │
              ▼
 Layer 1: Lexical & Keyword Validation (Blocklist rejection)
              │
              ▼
 Layer 2: AST Complexity & Depth Throttling (DoS prevention)
              │
              ▼
 Layer 3: Tree-Walk Interpreter Sandboxing (Zero eval / Zero Function)
              │
              ▼
 Layer 4: Prototype Pollution Guard (Blocked __proto__, constructor)
              │
              ▼
 Layer 5: Execution Timeout Guard (Enforced execution deadlines)
```

---

## 2. SECURITY CONTROLS & MITIGATIONS

### 2.1 Complete Elimination of `eval()` and `Function()`
No string evaluation or dynamic JavaScript compilation functions are present in the AST runtime. Expressions are tokenized by `AstExpressionLexer`, converted to AST nodes by `AstExpressionParser`, and traversed by `AstExpressionEvaluator`.

### 2.2 Prototype Pollution & Reflection Defense
The parser and evaluator enforce strict blocklists on property lookups and identifier names:
- **Forbidden Identifiers**: `__proto__`, `prototype`, `constructor`, `eval`, `Function`, `process`, `global`, `globalThis`, `window`, `document`, `require`, `module`, `import`, `__dirname`, `__filename`.
- **Computed Property Guard**: Attempting to access forbidden properties via computed index expressions (e.g., `user["__proto__"]` or `obj["constructor"]`) throws an immediate `SecurityException`:
  ```
  Security violation: Access to forbidden property "__proto__" is blocked
  ```

### 2.3 AST Complexity & Denial-of-Service (DoS) Limits
To prevent CPU exhaustion via deeply nested expressions or combinatorial expansion:
- **Maximum AST Depth**: 25 levels. Expressions exceeding 25 nested levels trigger `RuleSyntaxException: AST depth limit (25) exceeded`.
- **Maximum AST Node Count**: 200 nodes per expression. Expressions exceeding 200 nodes trigger `RuleSyntaxException: AST node complexity limit (200) exceeded`.
- **Execution Timeout**: Evaluations enforce a maximum execution duration (default 500ms). Infinite recursion or stalled computations are terminated.

### 2.4 Multi-Tenant Zero-Trust Isolation
Every rule, version, decision table, decision tree, simulation request, and test scenario is strictly scoped by `organisationId`:
- Database operations explicitly filter by `where: { organisationId }`.
- API endpoints enforce `JwtAuthGuard` and `TenantGuard`, extracting `organisationId` from authenticated JWT claims.
- Cross-tenant rule invocation attempts return `404 Not Found`.

---

## 3. AUDIT TRAIL & COMPLIANCE

All rule modifications, version promotions, status toggles, and rollbacks create immutable audit records in `EnterpriseWorkflowAuditLog` with:
- `organisationId`
- `actorUserId`
- `actorType` (`'user'` or `'system'`)
- `action` (`rule.created`, `rule.published`, `rule.rollback`, `rule.status_active`, etc.)
- Detailed snapshot capturing before/after states, version numbers, and rollback rationale.
