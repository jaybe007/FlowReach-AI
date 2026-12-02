# FLOWREACH AI — PHASE 21, STAGE 6
## ACTION ADAPTER ARCHITECTURE & RUNTIME SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 6 of 14 — Advanced Action Adapters, Domain Executors & Enterprise Integration Framework  
**Module:** `apps/api/src/modules/enterprise-workflows/`  
**Publication Date:** November 2026  

---

## 1. ARCHITECTURAL OVERVIEW

The **FlowReach AI Action Adapter Framework** provides a standardized, type-safe, version-controlled execution boundary between workflow directed acyclic graphs (DAGs) and underlying enterprise business systems.

```mermaid
classDiagram
    class IWorkflowDomainAdapter {
        <<interface>>
        +String adapterKey
        +String displayName
        +String department
        +String description
        +String version
        +getMetadata() IDomainAdapterMetadata
        +executeAction(actionName, params, context) Promise~IActionResult~
        +compensateAction(handler, payload, context) Promise~ICompensationResult~
    }

    class EnterpriseWorkflowAdapterRegistryService {
        -Map~string, IWorkflowDomainAdapter~ adapters
        +register(adapter)
        +getAdapter(key)
        +validateActionParams(adapterKey, actionName, params)
        +validateActionOutput(adapterKey, actionName, data)
        +validateVersionCompatibility(adapterKey, actionName, version)
        +isActionDeprecated(adapterKey, actionName)
        +checkActionPermissions(adapterKey, actionName, userPerms)
    }

    class EnterpriseWorkflowActionRunnerService {
        -EnterpriseWorkflowInterpolationService interpolator
        -EnterpriseWorkflowCredentialService credentialService
        -EnterpriseWorkflowRateLimiterService rateLimiter
        +executeNode(input) Promise~ExecuteNodeOutput~
        +testRunAction(orgId, adapterKey, actionName, params, context) Promise~IActionResult~
    }

    EnterpriseWorkflowAdapterRegistryService o-- IWorkflowDomainAdapter
    EnterpriseWorkflowActionRunnerService --> EnterpriseWorkflowAdapterRegistryService
```

---

## 2. ADAPTER & ACTION REGISTRATION LIFECYCLE

1. **Bootstrap Initialization (`onModuleInit`):**  
   All domain adapters (`CrmDomainAdapter`, `SalesDomainAdapter`, `MarketingDomainAdapter`, `FinanceDomainAdapter`, `SupportDomainAdapter`, `OperationsDomainAdapter`, `CustomApiDomainAdapter`, `HrDomainAdapter`) are instantiated by NestJS dependency injection and registered into the singleton `EnterpriseWorkflowAdapterRegistryService`.
2. **Metadata Discovery:**  
   The Visual Workflow Studio (Phase 21, Stage 11) and testing suites query `GET /api/enterprise-workflows/actions/adapters` to dynamically enumerate all registered adapters, actions, input schemas, and compensation contracts.

---

## 3. VERSIONING, DEPRECATION & BACKWARD COMPATIBILITY

Enterprise workflows are long-running and mission-critical. Published workflows cannot break when an action evolves.

### 3.1 Semantic Versioning Policy
- Every adapter and action definition specifies a semantic version (e.g. `'1.0.0'`).
- The execution runner validates the requested action version against the registered action:
  $$\text{Compatible if } \text{Major}(\text{Requested}) == \text{Major}(\text{Registered})$$
- Major version increments (e.g. `2.0.0`) represent breaking contract modifications and are strictly rejected if a v1 workflow invokes them.

### 3.2 Deprecation Handling
When an action is superseded, its metadata is decorated with:
```typescript
{
  name: 'legacy_action',
  deprecated: true,
  deprecationReason: 'Use update_company instead',
  supportedUntil: '2027-12-31'
}
```
During execution, deprecated actions continue to run successfully to guarantee backward compatibility, but emit structured warning entries into Model 285 (`EnterpriseWorkflowExecutionLog`).

---

## 4. SCHEMA VALIDATION: INPUTS & OUTPUTS

### 4.1 Input Schema Validation
Before invoking `executeAction()`, the registry verifies:
1. All parameters with `required: true` are present and non-empty.
2. Value types match primitive expectations (`string`, `number`, `boolean`, `object`, `array`).
3. Permitted option values (`options: [{ label, value }]`) are satisfied.

### 4.2 Output Schema Assertion
After an action returns successfully, the output dictionary is validated against the declared `outputSchema`. Any missing expected fields or type discrepancies are captured as telemetry warnings without failing the business step.

---

## 5. STANDARDIZED ERROR CLASSIFICATION

Execution anomalies are classified using canonical `ActionErrorCode` identifiers:

| Error Code | Trigger Condition | Retryable |
| :--- | :--- | :---: |
| `VALIDATION_ERROR` | Required parameters missing or type mismatch | No |
| `AUTH_ERROR` | Connector credentials missing, invalid, or expired | No |
| `RATE_LIMIT_ERROR` | Outbound request exceeds sliding window rate limit | Yes |
| `NETWORK_ERROR` | Remote host unreachable or socket reset | Yes |
| `TIMEOUT_ERROR` | Wall-clock execution exceeded node timeout SLA | Yes |
| `EXECUTION_ERROR` | Unhandled exception thrown within action logic | Configurable |
| `PERMISSION_DENIED` | Caller lacks required role or approval token | No |
| `SSRF_RESTRICTION` | Target URL resolves to private or metadata network | No |
| `CONNECTOR_NOT_FOUND`| Referenced connector ID is nonexistent or inactive | No |
| `DEPRECATED_ACTION` | Deprecated action lifecycle violation | No |
| `NOT_IMPLEMENTED` | Action name unhandled by domain adapter | No |

---

## 6. RATE LIMITING & CONCURRENCY CONTROLS

The `EnterpriseWorkflowRateLimiterService` provides token-bucket rate limiting:
- Rate keys are partitioned by `org:{organisationId}:{adapterKey}:{actionName}`.
- Refills continuously based on elapsed time:
  $$\text{tokensToAdd} = \Delta t \times \frac{\text{maxPoints}}{\text{windowSeconds} \times 1000}$$
- Outbound REST requests default to 120 requests/minute, protecting downstream endpoints from traffic spikes.
