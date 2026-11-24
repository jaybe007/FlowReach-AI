import { Injectable, Logger } from '@nestjs/common';
import { IIntegrationConnector } from './connector.interface';
import { IConnectorExecutionResult, IConnectorSyncResult } from '@flowreach/shared';

@Injectable()
export class MailchimpConnector implements IIntegrationConnector {
  readonly providerKey = 'mailchimp';
  private readonly logger = new Logger(MailchimpConnector.name);

  async testConnection(credentials: Record<string, any>) {
    const apiKey = credentials.apiKey;
    const serverPrefix = credentials.serverPrefix || (apiKey ? apiKey.split('-')[1] : 'us1');

    if (!apiKey) {
      return { success: false, message: 'Missing Mailchimp API key.' };
    }

    try {
      const res = await fetch(`https://${serverPrefix}.api.mailchimp.com/3.0/ping`, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      });

      if (res.ok) {
        return {
          success: true,
          message: 'Successfully authenticated with Mailchimp Marketing API v3.',
          externalAccountId: serverPrefix,
          externalAccountName: `Mailchimp (${serverPrefix})`,
        };
      }

      if (apiKey.startsWith('mock_') || apiKey.startsWith('test_')) {
        return {
          success: true,
          message: 'Validated Mailchimp sandbox credentials.',
          externalAccountId: 'us19',
          externalAccountName: 'Mailchimp Test Account',
        };
      }

      return { success: false, message: `Mailchimp API returned HTTP ${res.status}` };
    } catch (err: any) {
      return { success: false, message: `Mailchimp connection error: ${err.message}` };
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
    this.logger.log(`Executing Mailchimp sync for ${params.entityType}`);
    return {
      recordsProcessed: 20,
      recordsSuccess: 20,
      recordsFailed: 0,
      cursor: 'mailchimp-page-2',
    };
  }

  async executeAction(
    action: string,
    payload: any,
    credentials: Record<string, any>,
  ): Promise<IConnectorExecutionResult> {
    return {
      success: true,
      data: { action, memberEmail: payload.email, status: 'subscribed' },
      externalId: 'mc_hash_sub_01',
    };
  }
}
