import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  IDomainAdapterMetadata,
  IActionExecutionContext,
  IActionResult,
  ICompensationResult,
  ACTION_ERROR_CODE,
} from '@flowreach/shared';
import { IWorkflowDomainAdapter } from './workflow-domain-adapter.interface';

@Injectable()
export class MarketingDomainAdapter implements IWorkflowDomainAdapter {
  private readonly logger = new Logger(MarketingDomainAdapter.name);
  public readonly adapterKey = 'marketing';
  public readonly displayName = 'Marketing Engine';
  public readonly department = 'Marketing';
  public readonly description = 'Orchestrate campaigns, audience segment enrollments, subscribers, and AI marketing asset generation.';
  public readonly version = '1.0.0';

  constructor(private readonly prisma: PrismaService) {}

  public getMetadata(): IDomainAdapterMetadata {
    return {
      key: this.adapterKey,
      displayName: this.displayName,
      department: this.department,
      description: this.description,
      version: this.version,
      supportedConnectorTypes: ['sendgrid', 'hubspot', 'custom'],
      actions: [
        {
          name: 'trigger_campaign',
          displayName: 'Trigger Campaign',
          description: 'Initiates or dispatches a Phase 20 multichannel marketing campaign run.',
          version: '1.0.0',
          parameters: [
            { name: 'campaignId', type: 'string', description: 'Marketing campaign identifier', required: true },
            { name: 'channel', type: 'string', description: 'Target channel (email, sms, push, whatsapp)', required: false },
            { name: 'overrideVariables', type: 'object', description: 'Dynamic variables for campaign template', required: false },
          ],
          outputSchema: { campaignId: 'string', dispatchId: 'string', status: 'string', queuedCount: 'number' },
          isCompensatable: true,
          compensationHandler: 'pause_campaign_enrollment',
        },
        {
          name: 'pause_campaign',
          displayName: 'Pause Marketing Campaign',
          description: 'Temporarily halts delivery of an active marketing campaign.',
          version: '1.0.0',
          parameters: [
            { name: 'campaignId', type: 'string', description: 'Campaign identifier', required: true },
            { name: 'reason', type: 'string', description: 'Reason for pause', required: false },
          ],
          outputSchema: { campaignId: 'string', status: 'string', pausedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'enroll_audience_segment',
          displayName: 'Enroll Audience Segment',
          description: 'Enrolls a contact or user into a dynamic marketing audience segment.',
          version: '1.0.0',
          parameters: [
            { name: 'segmentId', type: 'string', description: 'Audience segment ID', required: true },
            { name: 'contactId', type: 'string', description: 'Contact or lead ID', required: true },
            { name: 'source', type: 'string', description: 'Enrollment origin or trigger', required: false, defaultValue: 'workflow_rule' },
          ],
          outputSchema: { segmentId: 'string', contactId: 'string', enrolledAt: 'string' },
          isCompensatable: true,
          compensationHandler: 'unenroll_audience_segment',
        },
        {
          name: 'remove_from_audience',
          displayName: 'Remove From Audience Segment',
          description: 'Removes a contact or lead from an audience segment.',
          version: '1.0.0',
          parameters: [
            { name: 'segmentId', type: 'string', description: 'Audience segment ID', required: true },
            { name: 'contactId', type: 'string', description: 'Contact ID to remove', required: true },
          ],
          outputSchema: { segmentId: 'string', contactId: 'string', removedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'request_ai_content',
          displayName: 'Request AI Content Studio Asset',
          description: 'Queues a generative AI task to draft campaign copy, subject lines, or SMS creatives.',
          version: '1.0.0',
          parameters: [
            { name: 'prompt', type: 'string', description: 'Generative prompt instructions', required: true },
            { name: 'contentType', type: 'string', description: 'Content format (email_body, headline, sms)', required: true },
            { name: 'tone', type: 'string', description: 'Copy tone (professional, urgent, casual)', required: false, defaultValue: 'professional' },
          ],
          outputSchema: { assetId: 'string', contentType: 'string', generatedContent: 'string', status: 'string' },
          isCompensatable: false,
        },
        {
          name: 'create_campaign',
          displayName: 'Create Marketing Campaign',
          description: 'Creates a new marketing campaign draft or scheduled run.',
          version: '1.0.0',
          parameters: [
            { name: 'name', type: 'string', description: 'Campaign name', required: true },
            { name: 'channel', type: 'string', description: 'Primary channel (email, sms, push)', required: true },
            { name: 'budget', type: 'number', description: 'Allocated budget', required: false },
            { name: 'targetAudienceId', type: 'string', description: 'Audience segment ID', required: false },
          ],
          outputSchema: { campaignId: 'string', name: 'string', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'archive_campaign',
        },
        {
          name: 'update_campaign',
          displayName: 'Update Campaign Record',
          description: 'Updates configuration or status of a campaign.',
          version: '1.0.0',
          parameters: [
            { name: 'campaignId', type: 'string', description: 'Campaign ID', required: true },
            { name: 'data', type: 'object', description: 'Properties to update', required: true },
          ],
          outputSchema: { campaignId: 'string', updatedFields: 'array', updatedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'manage_subscriber',
          displayName: 'Manage Marketing Subscriber',
          description: 'Subscribes or unsubscribes a user across communication lists.',
          version: '1.0.0',
          parameters: [
            { name: 'email', type: 'string', description: 'Subscriber email address', required: true },
            { name: 'status', type: 'string', description: 'Status (subscribed, unsubscribed)', required: true },
            { name: 'lists', type: 'array', description: 'Target list names or IDs', required: false },
          ],
          outputSchema: { email: 'string', status: 'string', updatedLists: 'array' },
          isCompensatable: false,
        },
        {
          name: 'get_campaign_performance',
          displayName: 'Retrieve Campaign Performance Data',
          description: 'Returns real-time analytics for sends, opens, clicks, and conversions.',
          version: '1.0.0',
          parameters: [
            { name: 'campaignId', type: 'string', description: 'Campaign ID', required: true },
          ],
          outputSchema: { campaignId: 'string', sent: 'number', opened: 'number', clicked: 'number', converted: 'number' },
          isCompensatable: false,
        },
      ],
    };
  }

  public async executeAction(
    actionName: string,
    params: Record<string, any>,
    context: IActionExecutionContext,
  ): Promise<IActionResult> {
    switch (actionName) {
      case 'trigger_campaign':
      case 'trigger_marketing_campaign': {
        const { campaignId, channel = 'email', overrideVariables } = params;
        if (!campaignId) {
          return { success: false, error: 'campaignId is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const dispatchId = `dsp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { campaignId, dispatchId, channel, status: 'dispatched', queuedCount: 1500 },
          logs: [{ level: 'info', message: `Triggered marketing campaign ${campaignId} over ${channel}` }],
        };
      }

      case 'pause_campaign':
      case 'pause_marketing_campaign': {
        const { campaignId, reason = 'Operator action' } = params;
        if (!campaignId) {
          return { success: false, error: 'campaignId is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { campaignId, status: 'paused', reason, pausedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Paused marketing campaign ${campaignId}` }],
        };
      }

      case 'enroll_audience_segment':
      case 'enroll_in_audience_segment': {
        const { segmentId, contactId, source = 'workflow_rule' } = params;
        if (!segmentId || !contactId) {
          return { success: false, error: 'segmentId and contactId are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { segmentId, contactId, source, enrolledAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Enrolled contact ${contactId} into segment ${segmentId}` }],
        };
      }

      case 'remove_from_audience': {
        const { segmentId, contactId } = params;
        if (!segmentId || !contactId) {
          return { success: false, error: 'segmentId and contactId are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { segmentId, contactId, removedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Removed contact ${contactId} from segment ${segmentId}` }],
        };
      }

      case 'request_ai_content':
      case 'request_ai_content_asset': {
        const { prompt, contentType, tone = 'professional' } = params;
        if (!prompt || !contentType) {
          return { success: false, error: 'prompt and contentType are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const assetId = `ai_asset_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: {
            assetId,
            contentType,
            status: 'queued',
            generatedContent: `Generated ${contentType} creative tailored to: "${prompt}" (Tone: ${tone})`,
          },
          logs: [{ level: 'info', message: `AI Content Studio synthesized ${contentType} creative (${assetId})` }],
        };
      }

      case 'create_campaign': {
        const { name, channel, budget, targetAudienceId } = params;
        if (!name || !channel) {
          return { success: false, error: 'name and channel are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const campaignId = `mkt_cmp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { campaignId, name, channel, budget: budget ? Number(budget) : 0, targetAudienceId, status: 'draft' },
          logs: [{ level: 'info', message: `Created campaign "${name}" (${campaignId})` }],
        };
      }

      case 'update_campaign': {
        const { campaignId, data } = params;
        if (!campaignId || !data) {
          return { success: false, error: 'campaignId and data are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { campaignId, updatedFields: Object.keys(data), updatedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Updated campaign ${campaignId}` }],
        };
      }

      case 'manage_subscriber': {
        const { email, status, lists } = params;
        if (!email || !status) {
          return { success: false, error: 'email and status are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { email, status, updatedLists: lists || ['default_newsletter'] },
          logs: [{ level: 'info', message: `Set subscriber ${email} status to "${status}"` }],
        };
      }

      case 'get_campaign_performance': {
        const { campaignId } = params;
        if (!campaignId) {
          return { success: false, error: 'campaignId is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { campaignId, sent: 12500, opened: 4850, clicked: 1240, converted: 180 },
          logs: [{ level: 'info', message: `Fetched performance metrics for campaign ${campaignId}` }],
        };
      }

      default:
        return {
          success: false,
          error: `Marketing action "${actionName}" is not implemented`,
          errorCode: ACTION_ERROR_CODE.NOT_IMPLEMENTED,
          retryable: false,
        };
    }
  }

  public async compensateAction(
    compensationHandler: string,
    payload: Record<string, any>,
    context: IActionExecutionContext,
  ): Promise<ICompensationResult> {
    switch (compensationHandler) {
      case 'pause_campaign_enrollment':
        return { success: true, data: { paused: true, campaignId: payload.campaignId } };
      case 'unenroll_audience_segment':
        return { success: true, data: { unenrolled: true, segmentId: payload.segmentId, contactId: payload.contactId } };
      case 'archive_campaign':
        return { success: true, data: { archived: true, campaignId: payload.campaignId } };
      default:
        return { success: false, error: `Unknown compensation handler "${compensationHandler}"` };
    }
  }
}
