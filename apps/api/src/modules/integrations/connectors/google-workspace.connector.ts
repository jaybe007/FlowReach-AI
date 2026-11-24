import { Injectable, Logger } from '@nestjs/common';
import { IIntegrationConnector } from './connector.interface';
import { IConnectorExecutionResult } from '@flowreach/shared';

@Injectable()
export class GoogleWorkspaceConnector implements IIntegrationConnector {
  readonly providerKey = 'google_workspace';
  private readonly logger = new Logger(GoogleWorkspaceConnector.name);

  async testConnection(credentials: Record<string, any>) {
    const accessToken = credentials.accessToken;
    if (!accessToken) {
      return { success: false, message: 'Missing Google OAuth access token.' };
    }

    try {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (res.ok) {
        const user: any = await res.json();
        return {
          success: true,
          message: `Authenticated with Google Workspace account: ${user.email}`,
          externalAccountId: user.sub,
          externalAccountName: user.email,
        };
      } else {
        return { success: false, message: `Google userinfo returned HTTP ${res.status}` };
      }
    } catch (err: any) {
      return { success: false, message: `Google connection failed: ${err.message}` };
    }
  }

  async executeAction(
    action: string,
    payload: any,
    credentials: Record<string, any>,
  ): Promise<IConnectorExecutionResult> {
    const accessToken = credentials.accessToken;
    if (!accessToken) {
      return { success: false, error: 'Missing Google access token.' };
    }

    if (action === 'create_calendar_event') {
      try {
        const res = await fetch(
          'https://www.googleapis.com/calendar/v3/calendars/primary/events',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              summary: payload.summary || 'Meeting with FlowReach AI Prospect',
              description: payload.description,
              start: { dateTime: payload.startTime },
              end: { dateTime: payload.endTime },
              attendees: payload.attendeeEmail ? [{ email: payload.attendeeEmail }] : [],
              conferenceData: {
                createRequest: { requestId: `meet-${Date.now()}` },
              },
            }),
          },
        );

        if (res.ok) {
          const event: any = await res.json();
          return {
            success: true,
            externalId: event.id,
            data: { eventUrl: event.htmlLink, hangoutLink: event.hangoutLink },
          };
        } else {
          const err = await res.text();
          return { success: false, error: `Google Calendar error: ${err}` };
        }
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }

    return { success: false, error: `Unsupported Google action: ${action}` };
  }
}
