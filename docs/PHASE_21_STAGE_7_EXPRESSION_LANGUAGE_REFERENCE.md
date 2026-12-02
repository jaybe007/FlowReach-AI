# FLOWREACH AI — PHASE 21, STAGE 7
## ENTERPRISE AST EXPRESSION LANGUAGE REFERENCE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 7 of 14 — Advanced AST Rules, Complex Decision Engine & Business Rules Management  
**Status:** Official Reference Manual  

---

## 1. INTRODUCTION

The FlowReach AI Expression Language is a sandboxed, deterministic language used to author business rules, trigger event filters, dynamic DAG edge conditions, and decision logic. It is compiled to an Abstract Syntax Tree (AST) and executed by a sandboxed tree-walk interpreter without using `eval()` or `Function()`.

---

## 2. SYNTAX & GRAMMAR

### 2.1 Literals
- **Numeric**: Integers (`42`, `-10`) and Floating-point (`3.14159`, `0.05`).
- **Strings**: Single-quoted (`'active'`, `'enterprise'`) or double-quoted (`"deal_won"`). Supports escape sequences (`\'`, `\"`, `\\`, `\n`, `\t`).
- **Booleans**: `true`, `false`.
- **Null**: `null`.
- **Arrays**: `[1, 2, 3]`, `['bronze', 'silver', 'gold']`.

### 2.2 Context & Variable Resolution
- **Direct Properties**: `amount`, `status`, `userId`.
- **Nested Object Traversal**: `customer.profile.address.country`, `order.billing.paymentMethod`.
- **Array Indexing**: `items[0].price`, `recipients[1]`.
- **Null-Safety**: Traversing undefined properties returns `undefined` gracefully rather than throwing runtime reference errors.

### 2.3 Operators & Precedence

| Precedence | Operator Category | Operators | Description |
|---|---|---|---|
| 1 (Highest) | Grouping & Member | `()`, `.`, `[]` | Expression grouping and property access |
| 2 | Unary | `!`, `NOT`, `-`, `+` | Logical negation, unary minus |
| 3 | Multiplicative | `*`, `/`, `%` | Multiplication, division, modulo |
| 4 | Additive | `+`, `-` | Addition (or string concatenation), subtraction |
| 5 | Relational | `<`, `<=`, `>`, `>=` | Numeric, string, or date comparisons |
| 6 | Equality | `===`, `!==`, `==`, `!=` | Strict and standard equality / inequality |
| 7 | Membership | `in`, `not in` | Value membership in arrays or strings |
| 8 | Logical AND | `&&`, `AND` | Short-circuiting logical conjunction |
| 9 | Logical OR | `\|\|`, `OR` | Short-circuiting logical disjunction |
| 10 (Lowest) | Conditional | `?:` | Ternary conditional operator |

---

## 3. BUILT-IN FUNCTIONS

The expression language provides a suite of pure, sandboxed functions:

### 3.1 String Functions
- `lower(str: string): string`: Converts string to lowercase (`lower(user.role) === 'admin'`).
- `upper(str: string): string`: Converts string to uppercase.
- `trim(str: string): string`: Strips whitespace from both ends.
- `len(val: string | any[]): number`: Returns string length or array size (`len(order.items) > 0`).
- `contains(haystack: string | any[], needle: any): boolean`: Tests substring or element containment.
- `startsWith(str: string, prefix: string): boolean`: Tests prefix (`startsWith(lead.email, 'corp_')`).
- `endsWith(str: string, suffix: string): boolean`: Tests suffix (`endsWith(user.email, '@acme.com')`).
- `matches(str: string, pattern: string): boolean`: Tests regex pattern matching.

### 3.2 Numeric & Math Functions
- `abs(num: number): number`: Absolute value.
- `round(num: number, decimals?: number): number`: Rounds to specified decimals.
- `floor(num: number): number`: Largest integer less than or equal to argument.
- `ceil(num: number): number`: Smallest integer greater than or equal to argument.
- `min(...args: number[]): number`: Returns minimum value.
- `max(...args: number[]): number`: Returns maximum value.

### 3.3 Date & Time Functions
- `now(): string`: Returns current UTC ISO string.
- `isBefore(dateA: string, dateB: string): boolean`: Tests if dateA is chronologically before dateB.
- `isAfter(dateA: string, dateB: string): boolean`: Tests if dateA is chronologically after dateB.
- `daysBetween(dateA: string, dateB: string): number`: Calculates whole days between two ISO dates.

### 3.4 Utility & Control Functions
- `coalesce(...args: any[]): any`: Returns the first non-null, non-undefined argument.
- `if(condition: any, trueVal: any, falseVal: any): any`: Functional conditional evaluation.
- `includes(arr: any[], val: any): boolean`: Array element test.

---

## 4. SAMPLE BUSINESS EXPRESSIONS

### High-Value Enterprise Deal
```javascript
deal.stage === "closed_won" AND deal.amount >= 100000 AND customer.region in ["EMEA", "APAC"]
```

### Risk & Fraud Alert
```javascript
transaction.amount > 5000 AND (customer.riskScore >= 75 OR customer.isUnverified === true)
```

### Dynamic SLA Escalation
```javascript
ticket.priority === "URGENT" AND daysBetween(ticket.createdAt, now()) > 2 AND ticket.assignedAgent == null
```

### Dynamic DAG Edge Gating
```javascript
order.total >= 50000 ? "route_to_executive" : "route_to_standard"
```
