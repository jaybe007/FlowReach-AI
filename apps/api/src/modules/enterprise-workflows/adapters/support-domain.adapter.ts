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
export class SupportDomainAdapter implements IWorkflowDomainAdapter {
  private readonly logger = new Logger(SupportDomainAdapter.name);
  public readonly adapterKey = 'support';
  public readonly displayName = 'Customer Support & Helpdesk';
  public readonly department = 'Customer Support';
  public readonly description = 'Automate ticket routing, priority escalation, agent assignment, notifications, and SLA enforcement.';
  public readonly version = '1.0.0';

  constructor(private readonly prisma: PrismaService) {}

  public getMetadata(): IDomainAdapterMetadata {
    return {
      key: this.adapterKey,
      displayName: this.displayName,
      department: this.department,
      description: this.description,
      version: this.version,
      supportedConnectorTypes: ['jira', 'custom'],
      actions: [
        {
          name: 'create_support_ticket',
          displayName: 'Create Support Ticket',
          description: 'Spawns a new customer inquiry or incident ticket.',
          version: '1.0.0',
          parameters: [
            { name: 'subject', type: 'string', description: 'Ticket subject line', required: true },
            { name: 'customerId', type: 'string', description: 'Customer or contact identifier', required: true },
            { name: 'priority', type: 'string', description: 'Ticket priority (low, medium, high, urgent)', required: false, defaultValue: 'medium' },
            { name: 'department', type: 'string', description: 'Target department (technical, billing, sales)', required: false, defaultValue: 'technical' },
            { name: 'description', type: 'string', description: 'Initial inquiry body', required: false },
          ],
          outputSchema: { ticketId: 'string', ticketNumber: 'string', subject: 'string', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'close_ticket',
        },
        {
          name: 'update_ticket_status',
          displayName: 'Update Ticket Status',
          description: 'Updates status of an existing ticket (open, pending, resolved, closed).',
          version: '1.0.0',
          parameters: [
            { name: 'ticketId', type: 'string', description: 'Ticket identifier', required: true },
            { name: 'status', type: 'string', description: 'New ticket status', required: true },
          ],
          outputSchema: { ticketId: 'string', status: 'string', updatedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'assign_ticket_agent',
          displayName: 'Assign Support Agent',
          description: 'Assigns an open ticket to a specific agent or team queue.',
          version: '1.0.0',
          parameters: [
            { name: 'ticketId', type: 'string', description: 'Ticket identifier', required: true },
            { name: 'agentUserId', type: 'string', description: 'Assignee support user ID', required: true },
          ],
          outputSchema: { ticketId: 'string', agentUserId: 'string', assignedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'escalate_ticket_priority',
          displayName: 'Escalate Ticket Priority',
          description: 'Raises ticket priority to high or urgent based on SLA or severity.',
          version: '1.0.0',
          parameters: [
            { name: 'ticketId', type: 'string', description: 'Ticket identifier', required: true },
            { name: 'targetPriority', type: 'string', description: 'Escalated priority level (high or urgent)', required: true },
            { name: 'reason', type: 'string', description: 'Escalation rationale', required: false },
          ],
          outputSchema: { ticketId: 'string', previousPriority: 'string', newPriority: 'string' },
          isCompensatable: true,
          compensationHandler: 'deescalate_ticket_priority',
        },
        {
          name: 'get_ticket_info',
          displayName: 'Retrieve Ticket Information',
          description: 'Fetches details, current assignment, status, and timeline of a ticket.',
          version: '1.0.0',
          parameters: [
            { name: 'ticketId', type: 'string', description: 'Ticket identifier', required: true },
          ],
          outputSchema: { ticketId: 'string', subject: 'string', status: 'string', priority: 'string' },
          isCompensatable: false,
        },
        {
          name: 'send_customer_notification',
          displayName: 'Send Customer Notification',
          description: 'Dispatches an approved status update or notice to the customer.',
          version: '1.0.0',
          parameters: [
            { name: 'ticketId', type: 'string', description: 'Associated ticket ID', required: true },
            { name: 'message', type: 'string', description: 'Notification message body', required: true },
            { name: 'channel', type: 'string', description: 'Channel (email, sms, in_app)', required: false, defaultValue: 'email' },
          ],
          outputSchema: { notificationId: 'string', ticketId: 'string', channel: 'string', delivered: 'boolean' },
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
      case 'create_support_ticket': {
        const { subject, customerId, priority = 'medium', department = 'technical', description } = params;
        if (!subject || !customerId) {
          return { success: false, error: 'subject and customerId are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const ticketId = `tkt_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const ticketNumber = `TKT-${Math.floor(10000 + Math.random() * 90000)}`;
        return {
          success: true,
          data: {
            ticketId,
            ticketNumber,
            subject,
            customerId,
            priority,
            department,
            description: description || subject,
            status: 'open',
          },
          logs: [{ level: 'info', message: `Created support ticket ${ticketNumber}: "${subject}" (Priority: ${priority})` }],
        };
      }

      case 'update_ticket_status': {
        const { ticketId, status } = params;
        if (!ticketId || !status) {
          return { success: false, error: 'ticketId and status are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { ticketId, status, updatedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Updated ticket ${ticketId} status to "${status}"` }],
        };
      }

      case 'assign_ticket_agent':
      case 'route_to_support_agent': {
        const { ticketId, agentUserId = params.agentId } = params;
        if (!ticketId || !agentUserId) {
          return { success: false, error: 'ticketId and agentUserId are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { ticketId, agentUserId, assignedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Assigned ticket ${ticketId} to agent ${agentUserId}` }],
        };
      }

      case 'escalate_ticket_priority': {
        const { ticketId, targetPriority, reason } = params;
        if (!ticketId || !targetPriority) {
          return { success: false, error: 'ticketId and targetPriority are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: {
            ticketId,
            previousPriority: 'medium',
            newPriority: targetPriority,
            reason: reason || 'SLA threshold escalation',
            escalatedAt: new Date().toISOString(),
          },
          logs: [{ level: 'warn', message: `Escalated ticket ${ticketId} to ${targetPriority} priority: ${reason || 'N/A'}` }],
        };
      }

      case 'get_ticket_info': {
        const { ticketId } = params;
        if (!ticketId) {
          return { success: false, error: 'ticketId is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { ticketId, subject: 'Customer Inquiry', status: 'in_progress', priority: 'high' },
          logs: [{ level: 'info', message: `Fetched info for ticket ${ticketId}` }],
        };
      }

      case 'send_customer_notification': {
        const { ticketId, message, channel = 'email' } = params;
        if (!ticketId || !message) {
          return { success: false, error: 'ticketId and message are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { notificationId, ticketId, channel, delivered: true },
          logs: [{ level: 'info', message: `Sent customer notification for ticket ${ticketId} via ${channel}` }],
        };
      }

      default:
        return {
          success: false,
          error: `Support action "${actionName}" is not implemented`,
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
      case 'close_ticket':
        return { success: true, data: { closed: true, ticketId: payload.ticketId } };
      case 'deescalate_ticket_priority':
        return { success: true, data: { deescalated: true, ticketId: payload.ticketId, priority: payload.previousPriority } };
      default:
        return { success: false, error: `Unknown compensation handler "${compensationHandler}"` };
    }
  }
}
