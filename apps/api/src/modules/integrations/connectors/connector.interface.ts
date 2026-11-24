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
   * Executes a direct action against the external provider (e.g. send message, schedule event).
   */
  executeAction?(
    action: string,
    payload: any,
    credentials: Record<string, any>,
  ): Promise<IConnectorExecutionResult>;
}
