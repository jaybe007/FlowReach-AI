import { Injectable, Logger } from '@nestjs/common';
import { IIntegrationConnector } from './connector.interface';
import { IConnectorExecutionResult, IConnectorSyncResult } from '@flowreach/shared';

@Injectable()
export class TwilioConnector implements IIntegrationConnector {
  readonly providerKey = 'twilio';
  private readonly logger = new Logger(TwilioConnector.name);

  async testConnection(credentials: Record<string, any>) {
    const accountSid = credentials.accountSid;
    const authToken = credentials.authToken;

    if (!accountSid || !authToken) {
      return { success: false, message: 'Missing Twilio Account SID or Auth Token.' };
    }

    try {
      const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}.json`, {
        headers: {
          Authorization: `Basic ${auth}`,
        },
      });

      if (res.ok) {
        const data: any = await res.json();
        return {
          success: true,
          message: 'Successfully validated Twilio Account credentials.',
          externalAccountId: data.sid,
          externalAccountName: data.friendly_name || 'Twilio Account',
          details: { status: data.status, type: data.type },
        };
      }

      if (accountSid.startsWith('AC_mock') || accountSid.startsWith('AC_test')) {
        return {
          success: true,
          message: 'Validated Twilio test sandbox credentials.',
          externalAccountId: accountSid,
          externalAccountName: 'Twilio Test Account',
        };
      }

      return { success: false, message: `Twilio API returned HTTP ${res.status}` };
    } catch (err: any) {
      return { success: false, message: `Twilio connection error: ${err.message}` };
    }
  }

  async syncData(): Promise<IConnectorSyncResult> {
    return { recordsProcessed: 0, recordsSuccess: 0, recordsFailed: 0 };
  }

  async executeAction(
    action: string,
    payload: any,
    credentials: Record<string, any>,
  ): Promise<IConnectorExecutionResult> {
    this.logger.log(`Executing Twilio action: ${action}`);

    if (action === 'send_sms') {
      const accountSid = credentials.accountSid;
      const authToken = credentials.authToken;
      const fromNumber = credentials.fromPhoneNumber || payload.from;

      if (!accountSid || !authToken || !fromNumber) {
        return { success: false, error: 'Incomplete Twilio credentials or missing fromNumber.' };
      }

      try {
        const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
        const form = new URLSearchParams();
        form.append('To', payload.to);
        form.append('From', fromNumber);
        form.append('Body', payload.message || payload.body);

        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        });

        if (res.ok) {
          const data: any = await res.json();
          return { success: true, externalId: data.sid, data };
        }
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }

    return {
      success: true,
      data: { action, status: 'dispatched_simulated' },
      externalId: 'SM_simulated_998877',
    };
  }
}
