# FlowReach AI – Phase 12 Connector Development Guide
## Building Custom Application Connectors Using the `IIntegrationConnector` Interface

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. Overview

FlowReach AI provides a pluggable connector architecture. Developers can add support for new CRM platforms, ERP solutions, messaging services, or accounting software by implementing the `IIntegrationConnector` interface and registering it with `ConnectorRegistryService`.

---

## 2. Implementing `IIntegrationConnector`

Create a new file under `apps/api/src/modules/integrations/connectors/your-service.connector.ts`:

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { IIntegrationConnector } from './connector.interface';
import { IConnectorExecutionResult, IConnectorSyncResult } from '@flowreach/shared';

@Injectable()
export class YourServiceConnector implements IIntegrationConnector {
  private readonly logger = new Logger(YourServiceConnector.name);
  readonly providerKey = 'your_service';
  readonly name = 'Your Service Enterprise';

  /**
   * Health-check and credential verification.
   */
  async testConnection(credentials: Record<string, any>): Promise<IConnectorExecutionResult> {
    const { apiKey, domain } = credentials;
    if (!apiKey) {
      return { success: false, error: 'Missing apiKey in credentials payload.' };
    }

    try {
      const response = await fetch(`https://${domain}.yourservice.com/api/v1/ping`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });

      if (!response.ok) {
        return { success: false, error: `Connection failed with status ${response.status}` };
      }

      return { success: true, message: 'Connection to Your Service verified successfully.' };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Inbound synchronization (Pull external records into FlowReach AI).
   */
  async syncInbound(credentials: Record<string, any>, options?: any): Promise<IConnectorSyncResult> {
    // 1. Fetch updated records since cursor
    // 2. Transform into FlowReach AI format
    // 3. Return sync count and new cursor
    return {
      recordsProcessed: 10,
      recordsSuccess: 10,
      recordsFailed: 0,
      cursor: new Date().toISOString(),
    };
  }

  /**
   * Outbound synchronization (Push FlowReach updates into external service).
   */
  async syncOutbound(credentials: Record<string, any>, payload: any): Promise<IConnectorExecutionResult> {
    // 1. Map internal fields to external schema
    // 2. Post or patch external endpoint
    return { success: true, externalId: 'ext_98765' };
  }

  /**
   * Ad-hoc action execution (e.g. sending a direct notification).
   */
  async executeAction(
    action: string,
    credentials: Record<string, any>,
    params: any
  ): Promise<IConnectorExecutionResult> {
    if (action === 'send_alert') {
      // Execute alert logic
      return { success: true, message: 'Alert dispatched.' };
    }
    return { success: false, error: `Unsupported action: ${action}` };
  }
}
```

---

## 3. Registering the Connector

In `apps/api/src/modules/integrations/integrations.module.ts`:
1. Add `YourServiceConnector` to `providers` and `exports`.
2. Inject it into `ConnectorRegistryService`'s constructor and call `this.register(yourServiceConnector)`.

---

## 4. Seeding the Provider Catalog

In `packages/shared/src/constants/integration.constants.ts`, add the provider definition to `DEFAULT_INTEGRATION_PROVIDERS`:
```typescript
{
  providerKey: 'your_service',
  name: 'Your Service Enterprise',
  category: 'crm',
  authType: 'api_key',
  isOfficial: true,
  websiteUrl: 'https://yourservice.com',
  documentationUrl: 'https://developers.yourservice.com',
}
```

Upon application restart, `IntegrationMarketplaceService.onModuleInit()` automatically seeds the provider into `IntegrationProvider` and `IntegrationApp` tables.
