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
export class SalesDomainAdapter implements IWorkflowDomainAdapter {
  private readonly logger = new Logger(SalesDomainAdapter.name);
  public readonly adapterKey = 'sales';
  public readonly displayName = 'Sales Pipeline';
  public readonly department = 'Sales';
  public readonly description = 'Manage sales opportunities, quotes, discounts, sales orders, and contract pipeline transitions.';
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
          name: 'advance_opportunity_stage',
          displayName: 'Advance Opportunity Stage',
          description: 'Moves a sales opportunity to a target stage (e.g. Proposal, Negotiation, Closed Won).',
          version: '1.0.0',
          parameters: [
            { name: 'opportunityId', type: 'string', description: 'Opportunity identifier', required: true },
            { name: 'targetStage', type: 'string', description: 'Target stage', required: true },
            { name: 'probability', type: 'number', description: 'Win probability percentage', required: false },
          ],
          outputSchema: { opportunityId: 'string', previousStage: 'string', newStage: 'string' },
          isCompensatable: true,
          compensationHandler: 'revert_opportunity_stage',
        },
        {
          name: 'create_quotation',
          displayName: 'Create Quotation',
          description: 'Generates a formal sales quotation with line items and currency.',
          version: '1.0.0',
          parameters: [
            { name: 'opportunityId', type: 'string', description: 'Associated opportunity', required: true },
            { name: 'amount', type: 'number', description: 'Total quotation amount', required: true },
            { name: 'currency', type: 'string', description: 'Currency code (e.g. USD, EUR, GBP)', required: false, defaultValue: 'USD' },
            { name: 'validUntilDays', type: 'number', description: 'Validity duration in days', required: false, defaultValue: 30 },
            { name: 'items', type: 'array', description: 'List of quote line items', required: false },
          ],
          outputSchema: { quoteId: 'string', quoteNumber: 'string', amount: 'number', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'cancel_quotation',
        },
        {
          name: 'update_quotation',
          displayName: 'Update Quotation',
          description: 'Modifies status, discounts, or terms of an existing quotation.',
          version: '1.0.0',
          parameters: [
            { name: 'quoteId', type: 'string', description: 'Quote unique ID', required: true },
            { name: 'status', type: 'string', description: 'New quotation status', required: false },
            { name: 'notes', type: 'string', description: 'Adjustment notes', required: false },
          ],
          outputSchema: { quoteId: 'string', status: 'string', updatedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'apply_discount',
          displayName: 'Apply Discount',
          description: 'Applies an approved discount rate to a quotation or opportunity.',
          version: '1.0.0',
          parameters: [
            { name: 'opportunityId', type: 'string', description: 'Opportunity identifier', required: true },
            { name: 'discountPercentage', type: 'number', description: 'Discount percentage (0-100)', required: true },
            { name: 'approvalReference', type: 'string', description: 'Approval ID or note', required: false },
          ],
          outputSchema: { opportunityId: 'string', discountPercentage: 'number', applied: 'boolean' },
          isCompensatable: true,
          compensationHandler: 'remove_discount',
        },
        {
          name: 'generate_invoice',
          displayName: 'Generate Sales Invoice',
          description: 'Generates an invoice from an accepted quotation or closed opportunity.',
          version: '1.0.0',
          parameters: [
            { name: 'opportunityId', type: 'string', description: 'Opportunity or Deal ID', required: true },
            { name: 'amount', type: 'number', description: 'Total invoice amount', required: true },
            { name: 'customerEmail', type: 'string', description: 'Recipient customer billing email', required: true },
            { name: 'currency', type: 'string', description: 'Currency code', required: false, defaultValue: 'USD' },
          ],
          outputSchema: { invoiceId: 'string', invoiceNumber: 'string', amount: 'number', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'void_invoice',
        },
        {
          name: 'create_sales_order',
          displayName: 'Create Sales Order',
          description: 'Records a confirmed sales order for fulfillment and accounting.',
          version: '1.0.0',
          parameters: [
            { name: 'quoteId', type: 'string', description: 'Associated quote ID', required: true },
            { name: 'customerAccountId', type: 'string', description: 'Customer account ID', required: true },
            { name: 'totalAmount', type: 'number', description: 'Total order value', required: true },
            { name: 'items', type: 'array', description: 'Ordered item list', required: false },
          ],
          outputSchema: { orderId: 'string', orderNumber: 'string', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'cancel_sales_order',
        },
        {
          name: 'update_sales_order',
          displayName: 'Update Sales Order',
          description: 'Updates processing status of an active sales order.',
          version: '1.0.0',
          parameters: [
            { name: 'orderId', type: 'string', description: 'Sales Order ID', required: true },
            { name: 'status', type: 'string', description: 'New order status (e.g. processing, fulfilled, cancelled)', required: true },
          ],
          outputSchema: { orderId: 'string', status: 'string', updatedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'assign_sales_rep',
          displayName: 'Assign Sales Representative',
          description: 'Assigns a dedicated sales representative to an account or opportunity.',
          version: '1.0.0',
          parameters: [
            { name: 'opportunityId', type: 'string', description: 'Opportunity identifier', required: true },
            { name: 'repUserId', type: 'string', description: 'Representative user ID', required: true },
          ],
          outputSchema: { opportunityId: 'string', repUserId: 'string', assignedAt: 'string' },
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
      case 'advance_opportunity_stage': {
        const { opportunityId, targetStage, probability } = params;
        if (!opportunityId || !targetStage) {
          return { success: false, error: 'opportunityId and targetStage are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: {
            opportunityId,
            previousStage: 'qualification',
            newStage: targetStage,
            probability: probability ?? 75,
            updatedAt: new Date().toISOString(),
          },
          logs: [{ level: 'info', message: `Opportunity ${opportunityId} advanced to "${targetStage}"` }],
        };
      }

      case 'create_quotation':
      case 'generate_quote': {
        const { opportunityId, amount, currency = 'USD', validUntilDays = 30, items } = params;
        if (!opportunityId || amount === undefined) {
          return { success: false, error: 'opportunityId and amount are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const quoteId = `qt_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const quoteNumber = `QT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        return {
          success: true,
          data: {
            quoteId,
            quoteNumber,
            opportunityId,
            amount: Number(amount),
            currency,
            items: items || [],
            validUntil: new Date(Date.now() + validUntilDays * 86400000).toISOString(),
            status: 'draft',
          },
          logs: [{ level: 'info', message: `Created quotation ${quoteNumber} for opportunity ${opportunityId} ($${amount})` }],
        };
      }

      case 'update_quotation': {
        const { quoteId, status = 'sent', notes } = params;
        if (!quoteId) {
          return { success: false, error: 'quoteId is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { quoteId, status, notes, updatedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Updated quotation ${quoteId} status to "${status}"` }],
        };
      }

      case 'apply_discount':
      case 'apply_deal_discount': {
        const { opportunityId, discountPercentage, approvalReference } = params;
        if (!opportunityId || discountPercentage === undefined) {
          return { success: false, error: 'opportunityId and discountPercentage are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const pct = Number(discountPercentage);
        if (pct < 0 || pct > 100) {
          return { success: false, error: 'discountPercentage must be between 0 and 100', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: {
            opportunityId,
            discountPercentage: pct,
            applied: true,
            approvalReference: approvalReference || 'auto_workflow',
            appliedAt: new Date().toISOString(),
          },
          logs: [{ level: 'info', message: `Applied ${pct}% discount to opportunity ${opportunityId}` }],
        };
      }

      case 'generate_invoice': {
        const { opportunityId, amount, customerEmail, currency = 'USD' } = params;
        if (!opportunityId || amount === undefined || !customerEmail) {
          return { success: false, error: 'opportunityId, amount, and customerEmail are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const invoiceId = `inv_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        return {
          success: true,
          data: { invoiceId, invoiceNumber, opportunityId, amount: Number(amount), customerEmail, currency, status: 'issued' },
          logs: [{ level: 'info', message: `Generated invoice ${invoiceNumber} for ${customerEmail}` }],
        };
      }

      case 'create_sales_order': {
        const { quoteId, customerAccountId, totalAmount, items } = params;
        if (!quoteId || !customerAccountId || totalAmount === undefined) {
          return { success: false, error: 'quoteId, customerAccountId, and totalAmount are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const orderId = `ord_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const orderNumber = `SO-${Math.floor(10000 + Math.random() * 90000)}`;
        return {
          success: true,
          data: { orderId, orderNumber, quoteId, customerAccountId, totalAmount: Number(totalAmount), items: items || [], status: 'confirmed' },
          logs: [{ level: 'info', message: `Created sales order ${orderNumber} for account ${customerAccountId}` }],
        };
      }

      case 'update_sales_order': {
        const { orderId, status } = params;
        if (!orderId || !status) {
          return { success: false, error: 'orderId and status are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { orderId, status, updatedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Updated sales order ${orderId} to status "${status}"` }],
        };
      }

      case 'assign_sales_rep': {
        const { opportunityId, repUserId } = params;
        if (!opportunityId || !repUserId) {
          return { success: false, error: 'opportunityId and repUserId are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { opportunityId, repUserId, assignedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Assigned sales rep ${repUserId} to opportunity ${opportunityId}` }],
        };
      }

      default:
        return {
          success: false,
          error: `Sales action "${actionName}" is not implemented`,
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
      case 'revert_opportunity_stage':
        return { success: true, data: { reverted: true, opportunityId: payload.opportunityId, stage: payload.previousStage } };
      case 'cancel_quotation':
        return { success: true, data: { cancelled: true, quoteId: payload.quoteId } };
      case 'remove_discount':
        return { success: true, data: { removed: true, opportunityId: payload.opportunityId } };
      case 'void_invoice':
        return { success: true, data: { voided: true, invoiceId: payload.invoiceId } };
      case 'cancel_sales_order':
        return { success: true, data: { cancelled: true, orderId: payload.orderId } };
      default:
        return { success: false, error: `Unknown compensation handler "${compensationHandler}"` };
    }
  }
}
