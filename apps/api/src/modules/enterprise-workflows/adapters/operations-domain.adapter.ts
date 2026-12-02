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
export class OperationsDomainAdapter implements IWorkflowDomainAdapter {
  private readonly logger = new Logger(OperationsDomainAdapter.name);
  public readonly adapterKey = 'operations';
  public readonly displayName = 'IT Operations & Infrastructure';
  public readonly department = 'IT & DevOps';
  public readonly description = 'Log incidents, manage operational tasks, coordinate approvals, and trigger internal business processes.';
  public readonly version = '1.0.0';

  constructor(private readonly prisma: PrismaService) {}

  public getMetadata(): IDomainAdapterMetadata {
    return {
      key: this.adapterKey,
      displayName: this.displayName,
      department: this.department,
      description: this.description,
      version: this.version,
      supportedConnectorTypes: ['slack', 'jira', 'custom'],
      actions: [
        {
          name: 'create_incident_alert',
          displayName: 'Create Incident Alert',
          description: 'Spawns an infrastructure or application incident alert in the operations console.',
          version: '1.0.0',
          parameters: [
            { name: 'serviceName', type: 'string', description: 'Affected system or microservice name', required: true },
            { name: 'severity', type: 'string', description: 'Alert severity (P1_CRITICAL, P2_MAJOR, P3_MODERATE, P4_LOW)', required: true },
            { name: 'message', type: 'string', description: 'Incident description and symptoms', required: true },
            { name: 'runbookUrl', type: 'string', description: 'Remediation runbook link', required: false },
          ],
          outputSchema: { incidentId: 'string', serviceName: 'string', severity: 'string', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'archive_incident_alert',
        },
        {
          name: 'resolve_incident',
          displayName: 'Resolve Incident',
          description: 'Marks an ongoing operational incident as resolved.',
          version: '1.0.0',
          parameters: [
            { name: 'incidentId', type: 'string', description: 'Incident identifier', required: true },
            { name: 'resolutionSummary', type: 'string', description: 'Summary of corrective action', required: false },
          ],
          outputSchema: { incidentId: 'string', status: 'string', resolvedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'dispatch_webhook_notification',
          displayName: 'Dispatch Operational Notification',
          description: 'Broadcasts an internal operational notification event.',
          version: '1.0.0',
          parameters: [
            { name: 'topic', type: 'string', description: 'Notification topic (e.g. ops.alerts, slack.general)', required: true },
            { name: 'title', type: 'string', description: 'Notification title', required: true },
            { name: 'payload', type: 'object', description: 'Structured JSON data payload', required: false },
          ],
          outputSchema: { broadcastId: 'string', topic: 'string', deliveredCount: 'number' },
          isCompensatable: false,
        },
        {
          name: 'create_operational_task',
          displayName: 'Create Operational Task',
          description: 'Creates an operational checklist task for technical or DevOps teams.',
          version: '1.0.0',
          parameters: [
            { name: 'title', type: 'string', description: 'Task title', required: true },
            { name: 'description', type: 'string', description: 'Task instructions', required: false },
            { name: 'priority', type: 'string', description: 'Priority (low, medium, high)', required: false, defaultValue: 'medium' },
          ],
          outputSchema: { taskId: 'string', title: 'string', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'cancel_operational_task',
        },
        {
          name: 'assign_operational_task',
          displayName: 'Assign Operational Task',
          description: 'Assigns operational responsibility to a technician or on-call engineer.',
          version: '1.0.0',
          parameters: [
            { name: 'taskId', type: 'string', description: 'Task ID', required: true },
            { name: 'assigneeId', type: 'string', description: 'Assignee engineer ID', required: true },
          ],
          outputSchema: { taskId: 'string', assigneeId: 'string', assignedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'update_operational_task_status',
          displayName: 'Update Operational Task Status',
          description: 'Transitions operational task state (e.g. in_progress, completed, blocked).',
          version: '1.0.0',
          parameters: [
            { name: 'taskId', type: 'string', description: 'Task ID', required: true },
            { name: 'status', type: 'string', description: 'New status', required: true },
          ],
          outputSchema: { taskId: 'string', status: 'string', updatedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'manage_operational_approval',
          displayName: 'Manage Operational Approval',
          description: 'Records operational sign-off or gate decision.',
          version: '1.0.0',
          parameters: [
            { name: 'approvalId', type: 'string', description: 'Approval request identifier', required: true },
            { name: 'action', type: 'string', description: 'Action (approve, reject)', required: true },
            { name: 'reason', type: 'string', description: 'Decision reasoning', required: false },
          ],
          outputSchema: { approvalId: 'string', decision: 'string', decidedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'trigger_business_process',
          displayName: 'Trigger Internal Business Process',
          description: 'Dispatches an asynchronous internal process orchestration.',
          version: '1.0.0',
          parameters: [
            { name: 'processKey', type: 'string', description: 'Process identifier', required: true },
            { name: 'payload', type: 'object', description: 'Process parameters', required: false },
          ],
          outputSchema: { processKey: 'string', processInstanceId: 'string', status: 'string' },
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
      case 'create_incident_alert':
      case 'log_incident_alert': {
        const { serviceName, severity = 'P2_MAJOR', message, runbookUrl } = params;
        if (!serviceName || !message) {
          return { success: false, error: 'serviceName and message are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const incidentId = `inc_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { incidentId, serviceName, severity, message, runbookUrl, status: 'investigating' },
          logs: [{ level: 'error', message: `Incident [${severity}] logged for ${serviceName}: ${message}` }],
        };
      }

      case 'resolve_incident':
      case 'resolve_incident_alert': {
        const { incidentId, resolutionSummary } = params;
        if (!incidentId) {
          return { success: false, error: 'incidentId is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { incidentId, status: 'resolved', resolutionSummary: resolutionSummary || 'Resolved via workflow action', resolvedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Resolved incident ${incidentId}` }],
        };
      }

      case 'dispatch_webhook_notification':
      case 'broadcast_notification': {
        const { topic, title, payload } = params;
        if (!topic || !title) {
          return { success: false, error: 'topic and title are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const broadcastId = `bcast_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { broadcastId, topic, title, deliveredCount: 12 },
          logs: [{ level: 'info', message: `Broadcasted notification "${title}" on topic ${topic}` }],
        };
      }

      case 'create_operational_task': {
        const { title, description, priority = 'medium' } = params;
        if (!title) {
          return { success: false, error: 'title is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const taskId = `opt_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { taskId, title, description, priority, status: 'open' },
          logs: [{ level: 'info', message: `Created operational task "${title}" (${taskId})` }],
        };
      }

      case 'assign_operational_task': {
        const { taskId, assigneeId } = params;
        if (!taskId || !assigneeId) {
          return { success: false, error: 'taskId and assigneeId are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { taskId, assigneeId, assignedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Assigned operational task ${taskId} to ${assigneeId}` }],
        };
      }

      case 'update_operational_task_status': {
        const { taskId, status } = params;
        if (!taskId || !status) {
          return { success: false, error: 'taskId and status are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { taskId, status, updatedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Updated operational task ${taskId} status to "${status}"` }],
        };
      }

      case 'manage_operational_approval': {
        const { approvalId, action = 'approve', reason } = params;
        if (!approvalId) {
          return { success: false, error: 'approvalId is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { approvalId, decision: action, reason, decidedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Processed operational approval ${approvalId}: ${action}` }],
        };
      }

      case 'trigger_business_process': {
        const { processKey, payload } = params;
        if (!processKey) {
          return { success: false, error: 'processKey is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const processInstanceId = `proc_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { processKey, processInstanceId, status: 'initiated', payload: payload || {} },
          logs: [{ level: 'info', message: `Triggered business process "${processKey}" (${processInstanceId})` }],
        };
      }

      default:
        return {
          success: false,
          error: `Operations action "${actionName}" is not implemented`,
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
      case 'archive_incident_alert':
        return { success: true, data: { archived: true, incidentId: payload.incidentId } };
      case 'cancel_operational_task':
        return { success: true, data: { cancelled: true, taskId: payload.taskId } };
      default:
        return { success: false, error: `Unknown compensation handler "${compensationHandler}"` };
    }
  }
}
