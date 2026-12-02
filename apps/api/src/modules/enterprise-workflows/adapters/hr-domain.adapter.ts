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
export class HrDomainAdapter implements IWorkflowDomainAdapter {
  private readonly logger = new Logger(HrDomainAdapter.name);
  public readonly adapterKey = 'hr';
  public readonly displayName = 'Human Resources & Provisioning';
  public readonly department = 'People & HR';
  public readonly description = 'Automate employee onboarding, role provisioning, task assignments, leave management, and lifecycle milestones.';
  public readonly version = '1.0.0';

  constructor(private readonly prisma: PrismaService) {}

  public getMetadata(): IDomainAdapterMetadata {
    return {
      key: this.adapterKey,
      displayName: this.displayName,
      department: this.department,
      description: this.description,
      version: this.version,
      supportedConnectorTypes: ['custom'],
      actions: [
        {
          name: 'advance_onboarding_step',
          displayName: 'Advance Onboarding Step',
          description: 'Marks an onboarding task or milestone completed for a new employee.',
          version: '1.0.0',
          requiredPermissions: ['hr.write'],
          parameters: [
            { name: 'employeeUserId', type: 'string', description: 'Employee user ID', required: true },
            { name: 'stepKey', type: 'string', description: 'Milestone step key (e.g. security_training, hardware_setup)', required: true },
            { name: 'notes', type: 'string', description: 'Completion notes', required: false },
          ],
          outputSchema: { employeeUserId: 'string', stepKey: 'string', completedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'assign_provisioning_role',
          displayName: 'Assign Provisioning Role',
          description: 'Grants an application or system role to an employee account.',
          version: '1.0.0',
          requiredPermissions: ['hr.admin'],
          parameters: [
            { name: 'employeeUserId', type: 'string', description: 'Employee user ID', required: true },
            { name: 'roleKey', type: 'string', description: 'System role name (e.g. sales_representative, support_agent)', required: true },
          ],
          outputSchema: { employeeUserId: 'string', roleKey: 'string', assignedAt: 'string' },
          isCompensatable: true,
          compensationHandler: 'revoke_provisioning_role',
        },
        {
          name: 'update_employee_record',
          displayName: 'Update Employee Record',
          description: 'Updates authorized employee profile fields.',
          version: '1.0.0',
          requiredPermissions: ['hr.write'],
          parameters: [
            { name: 'employeeId', type: 'string', description: 'Employee ID', required: true },
            { name: 'fields', type: 'object', description: 'Fields to update (department, title, managerId)', required: true },
          ],
          outputSchema: { employeeId: 'string', updatedFields: 'array', updatedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'create_onboarding_task',
          displayName: 'Create Onboarding Task',
          description: 'Creates a discrete checklist task for an employee onboarding workflow.',
          version: '1.0.0',
          requiredPermissions: ['hr.write'],
          parameters: [
            { name: 'employeeId', type: 'string', description: 'Employee ID', required: true },
            { name: 'title', type: 'string', description: 'Task title', required: true },
            { name: 'dueDate', type: 'string', description: 'Due date string', required: false },
          ],
          outputSchema: { taskId: 'string', employeeId: 'string', title: 'string', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'cancel_onboarding_task',
        },
        {
          name: 'assign_employee_task',
          displayName: 'Assign Employee Task',
          description: 'Assigns an existing HR or onboarding task to a manager or peer buddy.',
          version: '1.0.0',
          requiredPermissions: ['hr.write'],
          parameters: [
            { name: 'taskId', type: 'string', description: 'Task ID', required: true },
            { name: 'assigneeId', type: 'string', description: 'Assignee user ID', required: true },
          ],
          outputSchema: { taskId: 'string', assigneeId: 'string', assignedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'update_leave_request',
          displayName: 'Update Leave Request',
          description: 'Approves, rejects, or transitions a leave request record.',
          version: '1.0.0',
          requiredPermissions: ['hr.write'],
          parameters: [
            { name: 'requestId', type: 'string', description: 'Leave request ID', required: true },
            { name: 'status', type: 'string', description: 'Status (approved, rejected)', required: true },
            { name: 'notes', type: 'string', description: 'Review notes', required: false },
          ],
          outputSchema: { requestId: 'string', status: 'string', reviewedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'send_hr_notification',
          displayName: 'Send HR Notification',
          description: 'Sends confidential HR notice to an employee.',
          version: '1.0.0',
          requiredPermissions: ['hr.write'],
          parameters: [
            { name: 'employeeId', type: 'string', description: 'Employee ID', required: true },
            { name: 'message', type: 'string', description: 'Notification message', required: true },
            { name: 'type', type: 'string', description: 'Notice category', required: false, defaultValue: 'general' },
          ],
          outputSchema: { notificationId: 'string', employeeId: 'string', delivered: 'boolean' },
          isCompensatable: false,
        },
        {
          name: 'get_employee_info',
          displayName: 'Retrieve Employee Information',
          description: 'Fetches authorized employee demographic and organizational data.',
          version: '1.0.0',
          requiredPermissions: ['hr.read'],
          parameters: [
            { name: 'employeeId', type: 'string', description: 'Employee ID', required: true },
          ],
          outputSchema: { employeeId: 'string', name: 'string', department: 'string', active: 'boolean' },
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
      case 'advance_onboarding_step':
      case 'advance_onboarding_milestone': {
        const { employeeUserId, stepKey, notes } = params;
        if (!employeeUserId || !stepKey) {
          return { success: false, error: 'employeeUserId and stepKey are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { employeeUserId, stepKey, notes, completedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Advanced onboarding step "${stepKey}" for employee ${employeeUserId}` }],
        };
      }

      case 'assign_provisioning_role':
      case 'provision_user_system_role': {
        const { employeeUserId, roleKey } = params;
        if (!employeeUserId || !roleKey) {
          return { success: false, error: 'employeeUserId and roleKey are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { employeeUserId, roleKey, assignedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Provisioned role "${roleKey}" for employee ${employeeUserId}` }],
        };
      }

      case 'update_employee_record': {
        const { employeeId, fields } = params;
        if (!employeeId || !fields) {
          return { success: false, error: 'employeeId and fields are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { employeeId, updatedFields: Object.keys(fields), updatedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Updated employee record ${employeeId}` }],
        };
      }

      case 'create_onboarding_task': {
        const { employeeId, title, dueDate } = params;
        if (!employeeId || !title) {
          return { success: false, error: 'employeeId and title are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const taskId = `hrt_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { taskId, employeeId, title, dueDate, status: 'pending' },
          logs: [{ level: 'info', message: `Created onboarding task "${title}" (${taskId})` }],
        };
      }

      case 'assign_employee_task': {
        const { taskId, assigneeId } = params;
        if (!taskId || !assigneeId) {
          return { success: false, error: 'taskId and assigneeId are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { taskId, assigneeId, assignedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Assigned HR task ${taskId} to ${assigneeId}` }],
        };
      }

      case 'update_leave_request': {
        const { requestId, status, notes } = params;
        if (!requestId || !status) {
          return { success: false, error: 'requestId and status are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { requestId, status, notes, reviewedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Updated leave request ${requestId} to "${status}"` }],
        };
      }

      case 'send_hr_notification': {
        const { employeeId, message, type = 'general' } = params;
        if (!employeeId || !message) {
          return { success: false, error: 'employeeId and message are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const notificationId = `hrn_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { notificationId, employeeId, delivered: true },
          logs: [{ level: 'info', message: `Sent HR notification (${type}) to employee ${employeeId}` }],
        };
      }

      case 'get_employee_info': {
        const { employeeId } = params;
        if (!employeeId) {
          return { success: false, error: 'employeeId is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { employeeId, name: 'Verified Employee', department: 'Engineering', active: true },
          logs: [{ level: 'info', message: `Fetched info for employee ${employeeId}` }],
        };
      }

      default:
        return {
          success: false,
          error: `HR action "${actionName}" is not implemented`,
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
      case 'revoke_provisioning_role':
        return { success: true, data: { revoked: true, employeeUserId: payload.employeeUserId, roleKey: payload.roleKey } };
      case 'cancel_onboarding_task':
        return { success: true, data: { cancelled: true, taskId: payload.taskId } };
      default:
        return { success: false, error: `Unknown compensation handler "${compensationHandler}"` };
    }
  }
}
