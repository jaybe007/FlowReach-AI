# FLOWREACH AI — PHASE 21, STAGE 7
## ENTERPRISE DECISION TABLE SPECIFICATION & REFERENCE MANUAL

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 7 of 14 — Advanced AST Rules, Complex Decision Engine & Business Rules Management  
**Status:** Official Reference Manual  

---

## 1. INTRODUCTION

A Decision Table provides a tabular representation of complex conditional logic where combinations of input conditions determine one or more business outcomes. It is ideal for matrix pricing, risk stratification, automated underwriting, and complex routing rules.

---

## 2. HIT POLICIES

The FlowReach AI Decision Table Engine implements four formal hit policies:

### 2.1 `FIRST`
- **Behavior**: Evaluates rows sequentially from top to bottom.
- **Match Termination**: As soon as a row satisfies all input conditions, evaluation terminates immediately.
- **Result**: Exactly one outcome object (`matchedRows: [row]`).
- **Use Case**: Ordered waterfall logic, tiered prioritization where order matters.

### 2.2 `ALL`
- **Behavior**: Evaluates every row in the table.
- **Match Termination**: Continues through all rows regardless of prior matches.
- **Result**: An array of outcomes corresponding to all matching rows.
- **Use Case**: Tagging, cumulative risk flag aggregation, discount stacking.

### 2.3 `PRIORITY`
- **Behavior**: Evaluates all rows, identifies all matching rows, and selects the matching row with the highest defined row `priority` number.
- **Tie-Breaking**: If multiple matching rows share the highest priority, the earlier row index is chosen.
- **Result**: Exactly one outcome object.
- **Use Case**: Multi-criteria matching where explicit priority overrides row order.

### 2.4 `UNIQUE`
- **Behavior**: Requires that at most one row matches the given context.
- **Conflict Handling**: If two or more rows match, the engine detects a rule overlap conflict, logs a warning, and handles deterministically.
- **Result**: Exactly one outcome or conflict outcome.
- **Use Case**: Mutually exclusive classification, discrete fee schedules.

---

## 3. COLUMN SCHEMA DEFINITION

### 3.1 Input Columns (`inputColumns`)
Each input column defines:
- `key`: Context property name to inspect (e.g. `customerTier`, `orderTotal`, `region`).
- `label`: Human-readable header (e.g. "Customer Tier").
- `type`: Data type (`STRING`, `NUMBER`, `BOOLEAN`, `DATE`).

### 3.2 Output Columns (`outputColumns`)
Each output column defines:
- `key`: Key name in the resulting output object (e.g. `discountPercent`, `slaHours`, `routeLane`).
- `label`: Human-readable header (e.g. "Discount %").
- `type`: Data type (`STRING`, `NUMBER`, `BOOLEAN`, `OBJECT`).

---

## 4. CELL CONDITION SYNTAX

| Pattern | Example | Description |
|---|---|---|
| Wildcard / Any | `-`, `*`, `""` | Matches any value (pass-through / don't care) |
| Exact Literal | `"enterprise"`, `true`, `100` | Value must strictly match (`===`) |
| Closed Range | `1000..5000`, `[1000..5000]` | Inclusive range: `1000 <= val <= 5000` |
| Half-Open Range | `(1000..5000]` | Exclusive lower, inclusive upper: `1000 < val <= 5000` |
| Greater Than | `> 50000`, `>= 100` | Strict or non-strict numeric comparison |
| Less Than | `< 10`, `<= 0` | Strict or non-strict numeric comparison |
| Set Membership | `'bronze', 'silver', 'gold'` | Value must equal one of the comma-separated options |
| Negation | `!= 'banned'`, `not in ['test']` | Value must not match |

---

## 5. COMPLETE EXAMPLE: TIERED ENTERPRISE PRICING TABLE

```json
{
  "tableKey": "enterprise_pricing_matrix",
  "name": "Enterprise SaaS Pricing & Discount Matrix",
  "hitPolicy": "FIRST",
  "inputColumns": [
    { "key": "tier", "label": "Account Tier", "type": "STRING" },
    { "key": "seats", "label": "Seat Count", "type": "NUMBER" },
    { "key": "contractYears", "label": "Commitment (Years)", "type": "NUMBER" }
  ],
  "outputColumns": [
    { "key": "discountRate", "label": "Discount %", "type": "NUMBER" },
    { "key": "supportTier", "label": "Support Level", "type": "STRING" },
    { "key": "dedicatedCSM", "label": "Dedicated CSM", "type": "BOOLEAN" }
  ],
  "rules": [
    {
      "id": "row_1",
      "rowNumber": 1,
      "description": "Large Enterprise 3-Year Commitment",
      "conditions": {
        "tier": "enterprise",
        "seats": ">= 500",
        "contractYears": ">= 3"
      },
      "outputs": {
        "discountRate": 0.35,
        "supportTier": "MISSION_CRITICAL",
        "dedicatedCSM": true
      }
    },
    {
      "id": "row_2",
      "rowNumber": 2,
      "description": "Standard Enterprise Commitment",
      "conditions": {
        "tier": "enterprise",
        "seats": ">= 100",
        "contractYears": ">= 1"
      },
      "outputs": {
        "discountRate": 0.20,
        "supportTier": "PREMIUM",
        "dedicatedCSM": true
      }
    },
    {
      "id": "row_3",
      "rowNumber": 3,
      "description": "Mid-Market Volume",
      "conditions": {
        "tier": "midmarket",
        "seats": "50..250",
        "contractYears": "-"
      },
      "outputs": {
        "discountRate": 0.10,
        "supportTier": "STANDARD",
        "dedicatedCSM": false
      }
    },
    {
      "id": "row_4",
      "rowNumber": 4,
      "description": "Default Fallback",
      "conditions": {
        "tier": "-",
        "seats": "-",
        "contractYears": "-"
      },
      "outputs": {
        "discountRate": 0.00,
        "supportTier": "STANDARD",
        "dedicatedCSM": false
      }
    }
  ]
}
```
