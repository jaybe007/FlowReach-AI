# Phase 17: Connector Development Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Universal Connector Framework  

---

## 1. Overview & Interface Contract

All external application adapters in FlowReach AI implement `IIntegrationConnector`:

```typescript
import { IConnectorExecutionResult, IConnectorSyncResult } from '@flowreach/shared';

export interface IIntegrationConnector {
  readonly providerKey: string;

  /**
   * Tests connection validity against external provider API using credentials.
   */
  testConnection(credentials: Record<string, any>): Promise<{
    success: boolean;
    message: string;
    externalAccountId?: string;
    externalAccountName?: string;
    details?: any;
  }>;

  /**
   * Executes data synchronization for an entity type.
   */
  syncData?(params: {
    installationId: string;
    entityType: string;
    direction: 'inbound' | 'outbound';
    cursor?: string;
    fieldMappings?: any[];
    conflictPolicy?: string;
    credentials: Record<string, any>;
  }): Promise<IConnectorSyncResult>;

  /**
   * Executes a direct action against the external provider.
   */
  executeAction?(
    action: string,
    payload: any,
    credentials: Record<string, any>,
  ): Promise<IConnectorExecutionResult>;
}
```

---

## 2. Step-by-Step Implementation Guide

### Step 1: Create the Connector Class
Create `apps/api/src/modules/integrations/connectors/<provider>.connector.ts`:
```typescript
@Injectable()
export class AcmeConnector implements IIntegrationConnector {
  readonly providerKey = 'acme';
  private readonly logger = new Logger(AcmeConnector.name);
  ...
}
```

### Step 2: Implement `testConnection`
- Retrieve credentials from decrypted parameters.
- Call a lightweight verification endpoint (e.g. `/v1/me` or `/v1/status`).
- Return `success: true` with `externalAccountId` on success, or a descriptive error message on failure.

### Step 3: Implement `syncData`
- Support cursor pagination for large datasets.
- Handle provider rate-limiting headers (e.g. `Retry-After`, `X-RateLimit-Remaining`).
- Return count of processed, successful, and failed records with errors array.

### Step 4: Register in `ConnectorRegistryService` & `IntegrationsModule`
- Inject the new connector into `ConnectorRegistryService`.
- Call `this.register(this.acmeConnector)`.
- Add to `providers` and `exports` in `IntegrationsModule`.
