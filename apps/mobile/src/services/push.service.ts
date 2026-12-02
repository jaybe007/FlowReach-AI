/**
 * FLOWREACH AI — MOBILE PUSH NOTIFICATION SERVICE
 * Phase 14: Push Notification Management & Deep Linking
 */

import { mobileApi } from './api.service';
import { PushProvider } from '@flowreach/shared';

class MobilePushClient {
  private pushToken: string | null = null;

  async registerPushToken(deviceId: string, token: string, provider: PushProvider = 'expo') {
    this.pushToken = token;
    try {
      return await mobileApi.post('/mobile/push/token', {
        deviceId,
        token,
        provider,
      });
    } catch (err) {
      console.warn('[PushClient] Failed to register push token with backend:', err);
    }
  }

  getRegisteredToken(): string | null {
    return this.pushToken;
  }

  /**
   * Handle incoming push notification deep links
   */
  handleDeepLink(url: string, navigateCallback: (route: string, params?: any) => void) {
    if (!url) return;

    // URL format: flowreach://leads/123 or flowreach://approvals
    try {
      const cleanUrl = url.replace('flowreach://', '');
      const parts = cleanUrl.split('/');
      const screen = parts[0];
      const param = parts[1];

      if (screen === 'leads' && param) {
        navigateCallback('LeadDetail', { leadId: param });
      } else if (screen === 'workflows') {
        if (param === 'ai') {
          navigateCallback('AiWorkflow');
        } else if (param) {
          navigateCallback('WorkflowDetail', { workflowId: param });
        } else {
          navigateCallback('WorkflowCatalog');
        }
      } else if (screen === 'executions' && param) {
        navigateCallback('WorkflowExecutionMonitor', { initialExecutionId: param });
      } else if (screen === 'marketing') {
        if (param === 'approvals') {
          navigateCallback('MarketingApprovals');
        } else if (param === 'campaigns') {
          navigateCallback('MarketingCampaigns');
        } else if (param === 'content') {
          navigateCallback('MarketingAiContent');
        } else if (param === 'notifications') {
          navigateCallback('MarketingNotifications');
        } else {
          navigateCallback('MarketingCommand');
        }
      } else if (screen === 'approvals') {
        navigateCallback('WorkflowApprovalCenter', param ? { approvalId: param } : undefined);
      } else if (screen === 'pipeline' || screen === 'deals') {
        navigateCallback('SalesPipeline');
      } else if (screen === 'notifications') {
        navigateCallback('Notifications');
      } else {
        navigateCallback('Dashboard');
      }
    } catch (err) {
      console.error('[PushClient] Deep link parse error:', err);
    }
  }
}

export const mobilePush = new MobilePushClient();
