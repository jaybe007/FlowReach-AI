# FLOWREACH AI — PHASE 21, STAGE 7
## DECISION ENGINE & AST RULES ARCHITECTURE SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 7 of 14 — Advanced AST Rules, Complex Decision Engine & Business Rules Management  
**Status:** Certified Architecture Blueprint  

---

## 1. ARCHITECTURAL PHILOSOPHY & DESIGN PRINCIPLES

The FlowReach AI Decision Engine is designed to fulfill five mission-critical enterprise requirements:

1. **Deterministic Sandboxing (Zero `eval`, Zero `Function`):** Business logic submitted by users across multi-tenant environments is parsed into an abstract syntax tree and evaluated using a secure, custom recursive tree-walk interpreter. No arbitrary code execution or JavaScript runtime manipulation is possible.
2. **Strict Multi-Tenant Isolation:** Every rule, rule version, decision table, decision tree, test scenario, and execution context is explicitly bounded by `organisationId`. Cross-tenant lookups or leakage are architecturally prevented at the database, service, and controller layers.
3. **Immutable Versioning & Audited Evolution:** Business rules and decision tables can never be silently overwritten once published. Any modification to a published asset generates a new `DRAFT` version or triggers an explicit `rollback` creating a transparent new version with full actor attribution and reason logging.
4. **Execution Performance & Compilation Caching:** Expression compilation is decoupled from evaluation. Parsed ASTs are compiled once, validated against security constraints, and cached in a high-speed LRU memory cache with automated cache invalidation upon rule lifecycle transitions.
5. **Universal Integration:** The decision runtime acts as a shared capability across both the Stage 4 Trigger Engine (filtering events before workflow dispatch) and the Stage 5 Execution Engine (evaluating `CONDITION` nodes, `SWITCH` nodes, and dynamic edge conditions).

---

## 2. PARSER & AST EVALUATION PIPELINE

```
Input Expression (e.g. "customer.tier === 'enterprise' AND order.amount >= 50000")
                                  │
                                  ▼
                     [ AstExpressionLexer ]
           Tokenises characters into typed token stream:
         [ IDENTIFIER, DOT, IDENTIFIER, STRICT_EQ, STRING,
           LOGICAL_AND, IDENTIFIER, DOT, IDENTIFIER, GTE, NUMBER ]
                                  │
                                  ▼
                    [ AstExpressionParser ]
        Constructs Abstract Syntax Tree via Precedence Climbing
        Validates depth <= 25, node count <= 200, blocklist checks
                                  │
                                  ▼
                   AST Structure (IAstNode / AstExpressionNode)
                   Cached in LRU Cache with prefix tagging
                                  │
                                  ▼
                   [ AstExpressionEvaluator ]
         Recursive tree-walk traversal with context resolver:
         Context: { customer: { tier: 'enterprise' }, order: { amount: 65000 } }
                                  │
                                  ▼
                     Evaluation Result: TRUE / FALSE / VALUE
```

### 2.1 Supported AST Node Types
- `Literal`: Numbers (`42`, `3.14`), Strings (`'enterprise'`, `"gold"`), Booleans (`true`, `false`), and `null`.
- `Identifier`: Variable identifiers resolved against root context or scopes.
- `MemberExpression`: Nested property resolution (`order.customer.tier`, `data.items[0].sku`).
- `UnaryExpression`: Logical negation (`!`), numerical negation (`-`), bitwise not.
- `BinaryExpression`: Equality (`===`, `!==`, `==`, `!=`), Relational (`<`, `<=`, `>`, `>=`), Arithmetic (`+`, `-`, `*`, `/`, `%`), Collection membership (`in`, `not in`).
- `LogicalExpression`: Short-circuiting `AND` / `&&` and `OR` / `||`.
- `CallExpression`: Safe built-in helper functions (`lower()`, `upper()`, `len()`, `isBefore()`, etc.).
- `ConditionalExpression`: Ternary operators (`condition ? trueValue : falseValue`).
- `ArrayExpression`: Array literals for collection comparisons (`[ 'admin', 'editor' ]`).

---

## 3. DECISION TABLE ENGINE ARCHITECTURE

Decision tables provide tabular, deterministic decision-making where multiple input conditions map to specified business outputs.

### 3.1 Hit Policies
- **`FIRST`**: Evaluates rows in numerical order; returns the output of the first matching row and immediately halts evaluation.
- **`ALL`**: Evaluates all rows; accumulates outputs from all matching rows into an array of outcomes.
- **`PRIORITY`**: Evaluates all matching rows and returns the output of the matching row with the highest defined priority.
- **`UNIQUE`**: Expects at most one row to match. If multiple rows match, records a conflict warning and returns the single deterministic match or fails if configured.

### 3.2 Cell Condition Syntax
- **Wildcards**: `-` or `*` or empty cell matches any value (pass-through).
- **Ranges**: `1000..5000` (inclusive), `[1000..5000]`, `(1000..5000)` (exclusive).
- **Comparison Operators**: `> 100`, `>= 50000`, `< 10`, `<= 0`.
- **Comma-Separated Sets**: `'gold', 'platinum', 'diamond'` evaluates as set membership.
- **Negation**: `!= 'banned'`, `not in ['test', 'demo']`.

### 3.3 Conflict & Duplicate Analysis
The table engine validates row definitions at design/publish time:
- Flags identical input condition profiles (duplicate rules).
- Flags overlapping rules under `UNIQUE` policy where inputs share overlapping domains.

---

## 4. DECISION TREE ENGINE ARCHITECTURE

Decision trees evaluate hierarchical logic structures where branches represent decision points:
- **Node Evaluation**: Each node evaluates an expression, rule, or field condition.
- **Branch Traversal**: Binary branches (`true`/`false`), comparison branches (`>`, `<`, `===`), or multi-way branches (`branches: [ { condition: '...', targetNode: '...' } ]`).
- **Terminal Outcomes**: Leaf nodes define final `outcome`, `returnValues`, or routing `branch`.
- **Audit Trace**: The engine records the complete path traversed (`path: ['root', 'tier_check', 'credit_approved']`) for full auditability.

---

## 5. SYSTEM INTEGRATION POINTS

### 5.1 Trigger Engine (Stage 4)
In [enterprise-workflow-event-bus.service.ts](file:///c:/xampp/htdocs/FlowReachAI/apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-event-bus.service.ts), incoming event payloads are evaluated against trigger filter expressions via `AstExpressionService.evaluateCondition()`. Events that do not satisfy the filter are discarded before triggering execution records.

### 5.2 DAG Execution Engine (Stage 5)
In [enterprise-workflow-step-runtime.service.ts](file:///c:/xampp/htdocs/FlowReachAI/apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-step-runtime.service.ts):
- `WORKFLOW_NODE_TYPE.CONDITION`: Evaluates expressions, rules, or decision tables to select `selectedBranch` (`'true'`, `'false'`, or custom branch labels).
- `WORKFLOW_NODE_TYPE.SWITCH`: Routes execution across multiple target ports based on decision table outcomes or case expressions.
- **Dynamic Edge Gating**: Outgoing DAG edges bearing `edge.conditionExpression` are evaluated against current workflow context. If the edge condition evaluates to `false`, the downstream node is pruned from execution scheduling.
