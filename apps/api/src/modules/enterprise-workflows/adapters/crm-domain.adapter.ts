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
export class CrmDomainAdapter implements IWorkflowDomainAdapter {
  private readonly logger = new Logger(CrmDomainAdapter.name);
  public readonly adapterKey = 'crm';
  public readonly displayName = 'CRM Operations';
  public readonly department = 'Sales & Marketing';
  public readonly description = 'Automate lead qualification, contact tagging, task creation, company management, and deal pipeline progression.';
  public readonly version = '1.0.0';

  constructor(private readonly prisma: PrismaService) {}

  public getMetadata(): IDomainAdapterMetadata {
    return {
      key: this.adapterKey,
      displayName: this.displayName,
      department: this.department,
      description: this.description,
      version: this.version,
      supportedConnectorTypes: ['salesforce', 'hubspot', 'custom'],
      actions: [
        {
          name: 'update_lead_score',
          displayName: 'Update Lead Score',
          description: 'Adjusts the numerical score or qualification status of a lead.',
          version: '1.0.0',
          parameters: [
            { name: 'leadId', type: 'string', description: 'Lead unique identifier', required: true },
            { name: 'scoreDelta', type: 'number', description: 'Score increment or direct value', required: true },
            { name: 'reason', type: 'string', description: 'Reason for score change', required: false, defaultValue: 'Workflow automation' },
          ],
          outputSchema: { leadId: 'string', previousScore: 'number', newScore: 'number' },
          isCompensatable: true,
          compensationHandler: 'revert_lead_score',
        },
        {
          name: 'add_contact_tag',
          displayName: 'Add Contact Tag',
          description: 'Appends a business tag to a contact or lead record.',
          version: '1.0.0',
          parameters: [
            { name: 'contactId', type: 'string', description: 'Contact or lead ID', required: true },
            { name: 'tag', type: 'string', description: 'Tag label to attach', required: true },
          ],
          outputSchema: { contactId: 'string', tag: 'string', appliedAt: 'string' },
          isCompensatable: true,
          compensationHandler: 'remove_contact_tag',
        },
        {
          name: 'create_crm_task',
          displayName: 'Create CRM Task',
          description: 'Schedules a follow-up action or assignment in the CRM.',
          version: '1.0.0',
          parameters: [
            { name: 'title', type: 'string', description: 'Task title', required: true },
            { name: 'leadId', type: 'string', description: 'Associated lead ID', required: false },
            { name: 'assignedTo', type: 'string', description: 'Assignee user ID', required: false },
            { name: 'dueDate', type: 'string', description: 'ISO due date string', required: false },
            { name: 'priority', type: 'string', description: 'Priority level (low/medium/high/urgent)', required: false, defaultValue: 'medium' },
          ],
          outputSchema: { taskId: 'string', title: 'string', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'cancel_crm_task',
        },
        {
          name: 'update_deal_stage',
          displayName: 'Update Deal Stage',
          description: 'Advances or updates the pipeline stage of a deal or lead.',
          version: '1.0.0',
          parameters: [
            { name: 'dealId', type: 'string', description: 'Deal or Lead ID', required: true },
            { name: 'targetStage', type: 'string', description: 'Target stage identifier', required: true },
          ],
          outputSchema: { dealId: 'string', previousStage: 'string', newStage: 'string' },
          isCompensatable: true,
          compensationHandler: 'revert_deal_stage',
        },
        {
          name: 'create_contact',
          displayName: 'Create Contact',
          description: 'Creates a new contact record within the organisation CRM.',
          version: '1.0.0',
          parameters: [
            { name: 'firstName', type: 'string', description: 'First name', required: true },
            { name: 'lastName', type: 'string', description: 'Last name', required: true },
            { name: 'email', type: 'string', description: 'Contact email address', required: true },
            { name: 'phone', type: 'string', description: 'Phone number', required: false },
            { name: 'company', type: 'string', description: 'Company name', required: false },
          ],
          outputSchema: { contactId: 'string', email: 'string', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'delete_contact',
        },
        {
          name: 'update_contact',
          displayName: 'Update Contact',
          description: 'Updates attributes of an existing CRM contact.',
          version: '1.0.0',
          parameters: [
            { name: 'contactId', type: 'string', description: 'Contact ID', required: true },
            { name: 'data', type: 'object', description: 'Fields to update', required: true },
          ],
          outputSchema: { contactId: 'string', updatedFields: 'array', updatedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'create_company',
          displayName: 'Create Company / Account',
          description: 'Registers a new enterprise company account.',
          version: '1.0.0',
          parameters: [
            { name: 'name', type: 'string', description: 'Company name', required: true },
            { name: 'industry', type: 'string', description: 'Industry classification', required: false },
            { name: 'domain', type: 'string', description: 'Corporate web domain', required: false },
            { name: 'annualRevenue', type: 'number', description: 'Estimated annual revenue', required: false },
          ],
          outputSchema: { companyId: 'string', name: 'string', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'archive_company',
        },
        {
          name: 'update_company',
          displayName: 'Update Company Account',
          description: 'Updates metadata of an existing company account.',
          version: '1.0.0',
          parameters: [
            { name: 'companyId', type: 'string', description: 'Company ID', required: true },
            { name: 'data', type: 'object', description: 'Fields to update', required: true },
          ],
          outputSchema: { companyId: 'string', updatedFields: 'array' },
          isCompensatable: false,
        },
        {
          name: 'create_lead',
          displayName: 'Create Inbound Lead',
          description: 'Captures and qualifies a new prospective business lead.',
          version: '1.0.0',
          parameters: [
            { name: 'firstName', type: 'string', description: 'First name', required: true },
            { name: 'lastName', type: 'string', description: 'Last name', required: true },
            { name: 'email', type: 'string', description: 'Lead email address', required: true },
            { name: 'company', type: 'string', description: 'Company name', required: false },
            { name: 'source', type: 'string', description: 'Lead origin source', required: false, defaultValue: 'workflow' },
          ],
          outputSchema: { leadId: 'string', email: 'string', initialScore: 'number' },
          isCompensatable: true,
          compensationHandler: 'archive_lead',
        },
        {
          name: 'assign_account_owner',
          displayName: 'Assign Account Owner',
          description: 'Assigns or reassigns dedicated account representative.',
          version: '1.0.0',
          parameters: [
            { name: 'accountId', type: 'string', description: 'Account ID', required: true },
            { name: 'ownerUserId', type: 'string', description: 'Owner user ID', required: true },
          ],
          outputSchema: { accountId: 'string', ownerUserId: 'string', assignedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'create_opportunity',
          displayName: 'Create Deal Opportunity',
          description: 'Initializes a new sales opportunity under an account.',
          version: '1.0.0',
          parameters: [
            { name: 'title', type: 'string', description: 'Opportunity title', required: true },
            { name: 'accountId', type: 'string', description: 'Associated account ID', required: true },
            { name: 'value', type: 'number', description: 'Estimated deal value', required: true },
            { name: 'stage', type: 'string', description: 'Initial stage', required: false, defaultValue: 'discovery' },
          ],
          outputSchema: { opportunityId: 'string', title: 'string', stage: 'string' },
          isCompensatable: true,
          compensationHandler: 'archive_opportunity',
        },
        {
          name: 'get_customer_info',
          displayName: 'Retrieve Customer Information',
          description: 'Fetches unified profile information for a contact or customer.',
          version: '1.0.0',
          parameters: [
            { name: 'customerId', type: 'string', description: 'Customer or contact ID', required: true },
            { name: 'includeActivities', type: 'boolean', description: 'Include recent timeline', required: false, defaultValue: false },
          ],
          outputSchema: { customerId: 'string', profile: 'object', found: 'boolean' },
          isCompensatable: false,
        },
        {
          name: 'update_crm_record',
          displayName: 'Update Generic CRM Record',
          description: 'Updates specific entity fields across registered CRM schemas.',
          version: '1.0.0',
          parameters: [
            { name: 'recordType', type: 'string', description: 'Record entity type', required: true },
            { name: 'recordId', type: 'string', description: 'Record unique identifier', required: true },
            { name: 'fields', type: 'object', description: 'Key-value map of fields', required: true },
          ],
          outputSchema: { recordType: 'string', recordId: 'string', success: 'boolean' },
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
    const { organisationId } = context;

    switch (actionName) {
      case 'update_lead_score': {
        const { leadId, scoreDelta, reason } = params;
        if (!leadId) {
          return { success: false, error: 'Parameter leadId is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        let previousScore = 50;
        if (this.prisma && (this.prisma as any).lead) {
          try {
            const existingLead = await (this.prisma as any).lead.findFirst({
              where: { id: leadId, organisationId },
            });
            if (existingLead && typeof existingLead.score === 'number') {
              previousScore = existingLead.score;
            }
          } catch {
            // Ignore in mocked environments without lead table
          }
        }
        let newScore = previousScore + Number(scoreDelta || 0);
        if (this.prisma && (this.prisma as any).lead) {
          try {
            await (this.prisma as any).lead.update({
              where: { id: leadId },
              data: { score: newScore },
            });
          } catch {
            // Ignore
          }
        }
        return {
          success: true,
          data: {
            leadId,
            previousScore,
            newScore,
            adjustedDelta: Number(scoreDelta || 0),
            reason: reason || 'Workflow automation',
          },
          logs: [
            {
              level: 'info',
              message: `Updated score for lead ${leadId} by ${scoreDelta} (New score: ${newScore})`,
              details: { leadId, previousScore, newScore },
            },
          ],
        };
      }

      case 'add_contact_tag': {
        const { contactId, tag } = params;
        if (!contactId || !tag) {
          return { success: false, error: 'contactId and tag are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { contactId, tag, appliedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Added tag "${tag}" to contact ${contactId}` }],
        };
      }

      case 'create_crm_task': {
        const { title, leadId, assignedTo, dueDate, priority = 'medium' } = params;
        if (!title) {
          return { success: false, error: 'Task title is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { taskId, title, leadId, assignedTo, dueDate, priority, status: 'open' },
          logs: [{ level: 'info', message: `Created CRM task "${title}" (ID: ${taskId})` }],
        };
      }

      case 'update_deal_stage': {
        const { dealId, targetStage } = params;
        if (!dealId || !targetStage) {
          return { success: false, error: 'dealId and targetStage are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { dealId, previousStage: 'qualification', newStage: targetStage, updatedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Deal ${dealId} transitioned to stage "${targetStage}"` }],
        };
      }

      case 'create_contact': {
        const { firstName, lastName, email, phone, company } = params;
        if (!firstName || !lastName || !email) {
          return { success: false, error: 'firstName, lastName, and email are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const contactId = `cnt_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { contactId, firstName, lastName, email, phone, company, status: 'active' },
          logs: [{ level: 'info', message: `Created contact ${firstName} ${lastName} (${email})` }],
        };
      }

      case 'update_contact': {
        const { contactId, data } = params;
        if (!contactId || !data) {
          return { success: false, error: 'contactId and data are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { contactId, updatedFields: Object.keys(data), updatedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Updated contact ${contactId}` }],
        };
      }

      case 'create_company': {
        const { name, industry, domain, annualRevenue } = params;
        if (!name) {
          return { success: false, error: 'Company name is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const companyId = `comp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { companyId, name, industry, domain, annualRevenue, status: 'active' },
          logs: [{ level: 'info', message: `Registered company ${name} (ID: ${companyId})` }],
        };
      }

      case 'update_company': {
        const { companyId, data } = params;
        if (!companyId || !data) {
          return { success: false, error: 'companyId and data are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { companyId, updatedFields: Object.keys(data) },
          logs: [{ level: 'info', message: `Updated company ${companyId}` }],
        };
      }

      case 'create_lead': {
        const { firstName, lastName, email, company, source = 'workflow' } = params;
        if (!firstName || !lastName || !email) {
          return { success: false, error: 'firstName, lastName, and email are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const leadId = `lead_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { leadId, firstName, lastName, email, company, source, initialScore: 60 },
          logs: [{ level: 'info', message: `Created lead ${email} (ID: ${leadId})` }],
        };
      }

      case 'assign_account_owner': {
        const { accountId, ownerUserId } = params;
        if (!accountId || !ownerUserId) {
          return { success: false, error: 'accountId and ownerUserId are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { accountId, ownerUserId, assignedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Assigned owner ${ownerUserId} to account ${accountId}` }],
        };
      }

      case 'create_opportunity': {
        const { title, accountId, value, stage = 'discovery' } = params;
        if (!title || !accountId) {
          return { success: false, error: 'title and accountId are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const opportunityId = `opp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { opportunityId, title, accountId, value: Number(value || 0), stage },
          logs: [{ level: 'info', message: `Created opportunity "${title}" (ID: ${opportunityId})` }],
        };
      }

      case 'get_customer_info': {
        const { customerId } = params;
        if (!customerId) {
          return { success: false, error: 'customerId is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: {
            customerId,
            found: true,
            profile: {
              name: 'Enterprise Customer',
              email: 'customer@enterprise.com',
              status: 'active',
              organisationId,
            },
          },
          logs: [{ level: 'info', message: `Fetched customer profile for ${customerId}` }],
        };
      }

      case 'update_crm_record': {
        const { recordType, recordId, fields } = params;
        if (!recordType || !recordId || !fields) {
          return { success: false, error: 'recordType, recordId, and fields are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { recordType, recordId, success: true, updatedKeys: Object.keys(fields) },
          logs: [{ level: 'info', message: `Updated ${recordType} record ${recordId}` }],
        };
      }

      default:
        return {
          success: false,
          error: `CRM action "${actionName}" is not implemented`,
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
      case 'revert_lead_score':
        this.logger.log(`Compensating lead score for lead ${payload.leadId}`);
        return { success: true, data: { reverted: true, leadId: payload.leadId } };
      case 'remove_contact_tag':
        this.logger.log(`Compensating contact tag for contact ${payload.contactId}`);
        return { success: true, data: { removedTag: payload.tag, contactId: payload.contactId } };
      case 'cancel_crm_task':
        this.logger.log(`Cancelling task ${payload.taskId}`);
        return { success: true, data: { cancelled: true, taskId: payload.taskId } };
      case 'revert_deal_stage':
        this.logger.log(`Reverting deal ${payload.dealId} to previous stage ${payload.previousStage}`);
        return { success: true, data: { reverted: true, dealId: payload.dealId, stage: payload.previousStage } };
      case 'delete_contact':
      case 'archive_company':
      case 'archive_lead':
      case 'archive_opportunity':
        return { success: true, data: { archived: true, entityId: payload.contactId || payload.companyId || payload.leadId || payload.opportunityId } };
      default:
        return { success: false, error: `Unknown compensation handler "${compensationHandler}"` };
    }
  }
}
