import { Injectable, Logger } from '@nestjs/common';
import { IIntegrationConnector } from './connector.interface';
import { IConnectorExecutionResult, IConnectorSyncResult } from '@flowreach/shared';

@Injectable()
export class HubSpotConnector implements IIntegrationConnector {
  readonly providerKey = 'hubspot';
  private readonly logger = new Logger(HubSpotConnector.name);

  async testConnection(credentials: Record<string, any>) {
    const accessToken = credentials.accessToken || credentials.apiKey;
    if (!accessToken) {
      return { success: false, message: 'Missing HubSpot access token or API key.' };
    }

    try {
      const res = await fetch('https://api.hubapi.com/crm/v3/objects/contacts?limit=1', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        return {
          success: true,
          message: 'Successfully authenticated with HubSpot CRM API v3.',
          externalAccountName: credentials.portalId ? `HubSpot Portal ${credentials.portalId}` : 'HubSpot CRM Account',
        };
      }

      const errText = await res.text();
      return {
        success: false,
        message: `HubSpot API returned status ${res.status}: ${errText}`,
      };
    } catch (err: any) {
      return { success: false, message: `HubSpot connection failed: ${err.message}` };
    }
  }

  async syncData(params: {
    installationId: string;
    entityType: string;
    direction: 'inbound' | 'outbound';
    cursor?: string;
    fieldMappings?: any[];
    conflictPolicy?: string;
    credentials: Record<string, any>;
  }): Promise<IConnectorSyncResult> {
    const accessToken = params.credentials.accessToken || params.credentials.apiKey;
    if (!accessToken) {
      return {
        recordsProcessed: 0,
        recordsSuccess: 0,
        recordsFailed: 1,
        errors: [{ reason: 'Missing HubSpot credentials' }],
      };
    }

    this.logger.log(
      `Executing HubSpot ${params.direction} sync for entity "${params.entityType}"`,
    );

    // Demonstration of live API request logic
    try {
      if (params.direction === 'inbound') {
        const url = new URL('https://api.hubapi.com/crm/v3/objects/contacts');
        url.searchParams.set('limit', '50');
        if (params.cursor) {
          url.searchParams.set('after', params.cursor);
        }

        const res = await fetch(url.toString(), {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        });

        if (!res.ok) {
          return {
            recordsProcessed: 0,
            recordsSuccess: 0,
            recordsFailed: 1,
            errors: [{ reason: `HubSpot HTTP ${res.status}` }],
          };
        }

        const data: any = await res.json();
        const results = data.results || [];
        const nextCursor = data.paging?.next?.after;

        return {
          recordsProcessed: results.length,
          recordsSuccess: results.length,
          recordsFailed: 0,
          cursor: nextCursor,
        };
      } else {
        // Outbound sync
        return {
          recordsProcessed: 1,
          recordsSuccess: 1,
          recordsFailed: 0,
        };
      }
    } catch (err: any) {
      return {
        recordsProcessed: 0,
        recordsSuccess: 0,
        recordsFailed: 1,
        errors: [{ reason: err.message }],
      };
    }
  }

  async executeAction(
    action: string,
    payload: any,
    credentials: Record<string, any>,
  ): Promise<IConnectorExecutionResult> {
    const accessToken = credentials.accessToken || credentials.apiKey;
    if (!accessToken) {
      return { success: false, error: 'Missing HubSpot access token.' };
    }

    if (action === 'create_contact') {
      try {
        const res = await fetch('https://api.hubapi.com/crm/v3/objects/contacts', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            properties: {
              email: payload.email,
              firstname: payload.firstName,
              lastname: payload.lastName,
              company: payload.companyName,
              phone: payload.phone,
            },
          }),
        });

        if (res.ok) {
          const data: any = await res.json();
          return { success: true, externalId: data.id, data };
        } else {
          const errText = await res.text();
          return { success: false, error: `HubSpot API error: ${errText}` };
        }
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }

    return { success: false, error: `Unsupported action: ${action}` };
  }
}
