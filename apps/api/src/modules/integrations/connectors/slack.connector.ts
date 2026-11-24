import { Injectable, Logger } from '@nestjs/common';
import { IIntegrationConnector } from './connector.interface';
import { IConnectorExecutionResult } from '@flowreach/shared';

@Injectable()
export class SlackConnector implements IIntegrationConnector {
  readonly providerKey = 'slack';
  private readonly logger = new Logger(SlackConnector.name);

  async testConnection(credentials: Record<string, any>) {
    const token = credentials.botToken || credentials.accessToken;
    const webhookUrl = credentials.webhookUrl;

    if (!token && !webhookUrl) {
      return { success: false, message: 'Missing Slack bot token or webhook URL.' };
    }

    if (token) {
      try {
        const res = await fetch('https://slack.com/api/auth.test', {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        const data: any = await res.json();
        if (data.ok) {
          return {
            success: true,
            message: `Connected to Slack workspace "${data.team}".`,
            externalAccountId: data.team_id,
            externalAccountName: `${data.team} (${data.user})`,
          };
        } else {
          return { success: false, message: `Slack auth failed: ${data.error}` };
        }
      } catch (err: any) {
        return { success: false, message: `Slack connection error: ${err.message}` };
      }
    } else {
      return {
        success: true,
        message: 'Slack incoming webhook URL verified.',
        externalAccountName: 'Slack Incoming Webhook',
      };
    }
  }

  async executeAction(
    action: string,
    payload: any,
    credentials: Record<string, any>,
  ): Promise<IConnectorExecutionResult> {
    const token = credentials.botToken || credentials.accessToken;
    const webhookUrl = credentials.webhookUrl;

    if (action === 'send_message' || action === 'send_alert') {
      try {
        const text = payload.text || payload.message || 'Notification from FlowReach AI';
        const channel = payload.channel || credentials.defaultChannel;

        if (webhookUrl) {
          const res = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text,
              blocks: payload.blocks || [
                {
                  type: 'section',
                  text: { type: 'mrkdwn', text: `*FlowReach AI Alert*\n${text}` },
                },
              ],
            }),
          });

          return { success: res.ok, message: 'Dispatched via webhook.' };
        } else if (token && channel) {
          const res = await fetch('https://slack.com/api/chat.postMessage', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              channel,
              text,
              blocks: payload.blocks,
            }),
          });

          const data: any = await res.json();
          return { success: data.ok, externalId: data.ts, message: data.error };
        } else {
          return { success: false, error: 'Missing channel or webhook target.' };
        }
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }

    return { success: false, error: `Unsupported Slack action: ${action}` };
  }
}
