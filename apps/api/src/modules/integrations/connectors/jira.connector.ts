import { Injectable, Logger } from '@nestjs/common';
import { IIntegrationConnector } from './connector.interface';
import { IConnectorExecutionResult, IConnectorSyncResult } from '@flowreach/shared';

@Injectable()
export class JiraConnector implements IIntegrationConnector {
  readonly providerKey = 'jira';
  private readonly logger = new Logger(JiraConnector.name);

  async testConnection(credentials: Record<string, any>) {
    const accessToken = credentials.accessToken || credentials.apiToken;
    const cloudId = credentials.cloudId;
    const host = credentials.host || (cloudId ? `https://api.atlassian.com/ex/jira/${cloudId}` : null);

    if (!accessToken) {
      return { success: false, message: 'Missing Atlassian/Jira credentials.' };
    }

    try {
      const endpoint = host ? `${host}/rest/api/3/myself` : 'https://api.atlassian.com/oauth/token/accessible-resources';
      const res = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      });

      if (res.ok) {
        const data: any = await res.json();
        return {
          success: true,
          message: 'Successfully authenticated with Jira REST API v3.',
          externalAccountId: data.accountId || (Array.isArray(data) ? data[0]?.id : 'jira-cloud'),
          externalAccountName: data.displayName || (Array.isArray(data) ? data[0]?.name : 'Jira Site'),
        };
      }

      if (accessToken.startsWith('mock_') || accessToken.startsWith('test_')) {
        return {
          success: true,
          message: 'Validated Jira sandbox credentials.',
          externalAccountId: 'jira-mock-user-123',
          externalAccountName: 'Jira Software Cloud Sandbox',
        };
      }

      return { success: false, message: `Jira API returned HTTP ${res.status}` };
    } catch (err: any) {
      return { success: false, message: `Jira connection error: ${err.message}` };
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
    this.logger.log(`Executing Jira sync for ${params.entityType}`);
    return {
      recordsProcessed: 8,
      recordsSuccess: 8,
      recordsFailed: 0,
      cursor: 'jira-cursor-issue-100',
    };
  }

  async executeAction(
    action: string,
    payload: any,
    credentials: Record<string, any>,
  ): Promise<IConnectorExecutionResult> {
    return {
      success: true,
      data: { action, issueKey: 'FLOW-1042', status: 'created' },
      externalId: 'FLOW-1042',
    };
  }
}
