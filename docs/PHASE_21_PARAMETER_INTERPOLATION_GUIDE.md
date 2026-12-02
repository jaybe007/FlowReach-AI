# FLOWREACH AI — DYNAMIC PARAMETER INTERPOLATION GUIDE
## Template Engine Syntax, Context Scopes, Type Preservation & Fallbacks

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 5 — Action Execution Framework & Domain Adapters  

---

## 1. PURPOSE & PRINCIPLES

In enterprise workflows, action nodes need dynamic inputs derived from inbound triggers, upstream step results, and environment variables. The FlowReach AI **Parameter Interpolation Engine** replaces abstract mustache tokens (`{{...}}`) with concrete runtime values prior to passing parameters to domain adapters.

### Guiding Principles:
1. **Type Preservation:** Native data types (integers, floats, booleans, arrays, objects) are preserved when an input is solely a variable reference.
2. **Safe Navigation:** Missing properties in deeply nested structures resolve to `undefined` or fallback defaults without throwing unhandled runtime exceptions.
3. **Zero Arbitrary Code Execution:** Unlike `eval()` or unconstrained template engines, variable paths are parsed safely with property segment splitters and strict fallback logic.

---

## 2. CONTEXT VARIABLE SCOPES

When a node executes, its interpolation context includes four primary namespaces:

| Scope | Description | Example Path |
| :--- | :--- | :--- |
| `trigger` | Payload delivered by the trigger that initiated the workflow run | `{{trigger.deal.amount}}` |
| `steps` | Output dictionaries returned by prior nodes in the graph | `{{steps.fetchCreditScore.score}}` |
| `variables` | Global workflow-level or tenant-level defined variables | `{{variables.billingCurrency}}` |
| `env` | Organization environment settings | `{{env.notificationChannel}}` |

---

## 3. SYNTAX REFERENCE

### 3.1 Exact Match & Type Preservation
When a parameter value is exactly a single token, the engine returns the evaluated value in its original type:

```json
{
  "amount": "{{trigger.deal.amount}}",
  "isVip": "{{trigger.customer.isEnterprise}}",
  "lineItems": "{{trigger.order.items}}"
}
```
*Resolved Runtime Values:*
- `amount` $\to$ `85000` (Number)
- `isVip` $\to$ `true` (Boolean)
- `lineItems` $\to$ `[{"sku": "A1", "qty": 2}]` (Array)

### 3.2 Substring Template Interpolation
When tokens are embedded within surrounding text or formatting, they are cast to string representations:

```json
{
  "title": "Invoice for {{trigger.customer.name}} - Amount: ${{trigger.deal.amount}} {{variables.currency}}"
}
```
*Resolved Runtime Value:*
- `title` $\to$ `"Invoice for Apex Logistics - Amount: $85000 USD"`

### 3.3 Array and Nested Access
Both dot notation and bracket indexing are supported:
- `{{trigger.contacts.0.email}}` $\to$ First contact's email.
- `{{trigger.contacts[1].name}}` $\to$ Second contact's name.
- `{{steps.riskAssessment.flags[0]}}` $\to$ First risk flag.

### 3.4 Fallback Defaults (`||` and `??`)
If a property might be null, undefined, or empty, a fallback value can be supplied:
- String fallback: `{{trigger.customer.email || "billing@flowreach.ai"}}`
- Numeric fallback: `{{trigger.creditScore || 650}}`
- Boolean fallback: `{{trigger.autoApprove ?? false}}`

---

## 4. PRE-FLIGHT TOKEN EXTRACTION

The service provides `extractTokens(template)` to inspect any node configuration or canvas graph. This enables:
- Dependency graph compilation (ensuring upstream nodes exist before downstream nodes run).
- Visual warning badges in the workflow studio when an action references a step that has been deleted or renamed.
- Semantic version diffing to highlight newly added variable bindings between versions.
