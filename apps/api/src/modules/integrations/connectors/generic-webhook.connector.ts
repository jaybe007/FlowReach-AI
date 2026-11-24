import { Injectable, Logger } from '@nestjs/common';
import { IIntegrationConnector } from './connector.interface';
import { IConnectorExecutionResult } from '@flowreach/shared';
import * as crypto from 'crypto';

@Injectable()
export class GenericWebhookConnector implements IIntegrationConnector {
  readonly providerKey = 'generic_webhook';
  private readonly logger = new Logger(GenericWebhookConnector.name);

  async testConnection(credentials: Record<string, any>) {
    const webhookUrl = credentials.webhookUrl;
    if (!webhookUrl) {
      return { success: false, message: 'Missing target webhook URL.' };
    }

    return {
      success: true,
      message: 'Universal Webhook connector configured.',
      externalAccountName: webhookUrl,
    };
  }

  async executeAction(
    action: string,
    payload: any,
    credentials: Record<string, any>,
  ): Promise<IConnectorExecutionResult> {
    const webhookUrl = credentials.webhookUrl;
    if (!webhookUrl) {
      return { success: false, error: 'Missing target webhook URL.' };
    }

    const secret = credentials.signingSecret || 'flowreach-webhook-secret';
    const timestamp = Math.floor(Date.now() / 1000);
    const bodyString = JSON.stringify(payload);

    const signature = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${bodyString}`)
      .digest('hex');

    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-FlowReach-Signature': `sha256=${signature}`,
          'X-FlowReach-Timestamp': timestamp.toString(),
          'User-Agent': 'FlowReach-Connector/1.0',
        },
        body: bodyString,
      });

      return {
        success: res.ok,
        message: `Dispatched with status ${res.status}`,
      };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
}
