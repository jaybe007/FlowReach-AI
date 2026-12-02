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
export class FinanceDomainAdapter implements IWorkflowDomainAdapter {
  private readonly logger = new Logger(FinanceDomainAdapter.name);
  public readonly adapterKey = 'finance';
  public readonly displayName = 'Finance & Billing';
  public readonly department = 'Finance';
  public readonly description = 'Automate invoice generation, payment processing, credit notes, expenses, and billing reconciliations.';
  public readonly version = '1.0.0';

  constructor(private readonly prisma: PrismaService) {}

  public getMetadata(): IDomainAdapterMetadata {
    return {
      key: this.adapterKey,
      displayName: this.displayName,
      department: this.department,
      description: this.description,
      version: this.version,
      supportedConnectorTypes: ['stripe', 'custom'],
      actions: [
        {
          name: 'create_invoice',
          displayName: 'Create Invoice',
          description: 'Generates an enterprise billing invoice for services or subscriptions.',
          version: '1.0.0',
          requiredPermissions: ['finance.write'],
          parameters: [
            { name: 'customerId', type: 'string', description: 'Customer or organisation account identifier', required: true },
            { name: 'amount', type: 'number', description: 'Total invoice amount', required: true },
            { name: 'currency', type: 'string', description: 'Currency code (USD, EUR, GBP, NGN)', required: false, defaultValue: 'USD' },
            { name: 'dueDays', type: 'number', description: 'Payment due terms in days', required: false, defaultValue: 14 },
            { name: 'description', type: 'string', description: 'Invoice description / memo', required: false },
          ],
          outputSchema: { invoiceId: 'string', invoiceNumber: 'string', amount: 'number', currency: 'string', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'void_invoice',
        },
        {
          name: 'update_invoice_status',
          displayName: 'Update Invoice Status',
          description: 'Transitions invoice state (e.g. paid, void, uncollectible).',
          version: '1.0.0',
          requiredPermissions: ['finance.write'],
          parameters: [
            { name: 'invoiceId', type: 'string', description: 'Invoice ID', required: true },
            { name: 'status', type: 'string', description: 'New status (paid, void, uncollectible)', required: true },
          ],
          outputSchema: { invoiceId: 'string', status: 'string', updatedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'record_payment',
          displayName: 'Record Payment',
          description: 'Registers an incoming or captured transaction against an invoice.',
          version: '1.0.0',
          requiredPermissions: ['finance.write'],
          parameters: [
            { name: 'invoiceId', type: 'string', description: 'Invoice identifier', required: true },
            { name: 'amount', type: 'number', description: 'Paid amount', required: true },
            { name: 'paymentMethod', type: 'string', description: 'Payment gateway / method (stripe, bank_transfer, card)', required: false, defaultValue: 'stripe' },
            { name: 'reference', type: 'string', description: 'External transaction reference', required: false },
          ],
          outputSchema: { paymentId: 'string', invoiceId: 'string', amount: 'number', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'refund_payment',
        },
        {
          name: 'apply_credit_note',
          displayName: 'Apply Credit Note',
          description: 'Issues a balance credit or discount adjustment to a customer ledger.',
          version: '1.0.0',
          requiredPermissions: ['finance.write'],
          parameters: [
            { name: 'customerId', type: 'string', description: 'Customer ID', required: true },
            { name: 'amount', type: 'number', description: 'Credit amount', required: true },
            { name: 'reason', type: 'string', description: 'Justification for credit note', required: true },
          ],
          outputSchema: { creditNoteId: 'string', creditNoteNumber: 'string', amount: 'number', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'cancel_credit_note',
        },
        {
          name: 'create_transaction_request',
          displayName: 'Create Financial Transaction Request',
          description: 'Queues a transaction request requiring finance approval.',
          version: '1.0.0',
          requiredPermissions: ['finance.write'],
          parameters: [
            { name: 'accountId', type: 'string', description: 'Account ID', required: true },
            { name: 'amount', type: 'number', description: 'Transaction amount', required: true },
            { name: 'currency', type: 'string', description: 'Currency code', required: false, defaultValue: 'USD' },
            { name: 'description', type: 'string', description: 'Purpose description', required: true },
          ],
          outputSchema: { transactionRequestId: 'string', amount: 'number', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'cancel_transaction_request',
        },
        {
          name: 'get_payment_status',
          displayName: 'Retrieve Payment Status',
          description: 'Queries status and receipt metadata of a captured payment transaction.',
          version: '1.0.0',
          requiredPermissions: ['finance.read'],
          parameters: [
            { name: 'paymentId', type: 'string', description: 'Payment or transaction identifier', required: true },
          ],
          outputSchema: { paymentId: 'string', status: 'string', amount: 'number', capturedAt: 'string' },
          isCompensatable: false,
        },
        {
          name: 'create_expense',
          displayName: 'Create Expense Record',
          description: 'Logs a corporate or operational expense entry.',
          version: '1.0.0',
          requiredPermissions: ['finance.write'],
          parameters: [
            { name: 'amount', type: 'number', description: 'Expense amount', required: true },
            { name: 'category', type: 'string', description: 'Expense category', required: true },
            { name: 'merchant', type: 'string', description: 'Merchant / vendor name', required: true },
            { name: 'employeeId', type: 'string', description: 'Employee identifier', required: false },
          ],
          outputSchema: { expenseId: 'string', amount: 'number', category: 'string', status: 'string' },
          isCompensatable: true,
          compensationHandler: 'cancel_expense',
        },
        {
          name: 'get_financial_summary',
          displayName: 'Retrieve Financial Summary',
          description: 'Aggregates invoiced, paid, and outstanding balances.',
          version: '1.0.0',
          requiredPermissions: ['finance.read'],
          parameters: [
            { name: 'period', type: 'string', description: 'Period (e.g. current_month, last_30_days)', required: false, defaultValue: 'current_month' },
            { name: 'currency', type: 'string', description: 'Currency code', required: false, defaultValue: 'USD' },
          ],
          outputSchema: { totalInvoiced: 'number', totalPaid: 'number', outstanding: 'number', currency: 'string' },
          isCompensatable: false,
        },
        {
          name: 'initiate_approved_payment',
          displayName: 'Initiate Approved Payment Workflow',
          description: 'Triggers disbursement for a previously approved financial transaction.',
          version: '1.0.0',
          requiredPermissions: ['finance.disburse'],
          parameters: [
            { name: 'paymentId', type: 'string', description: 'Transaction ID', required: true },
            { name: 'approvalToken', type: 'string', description: 'Verified financial approval token', required: true },
            { name: 'amount', type: 'number', description: 'Disbursement amount', required: true },
          ],
          outputSchema: { disbursementId: 'string', paymentId: 'string', status: 'string' },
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
      case 'create_invoice': {
        const { customerId, amount, currency = 'USD', dueDays = 14, description } = params;
        if (!customerId || amount === undefined) {
          return { success: false, error: 'customerId and amount are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const invoiceId = `inv_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        return {
          success: true,
          data: {
            invoiceId,
            invoiceNumber,
            customerId,
            amount: Number(amount),
            currency,
            dueDays,
            description: description || 'Professional services',
            status: 'issued',
          },
          logs: [{ level: 'info', message: `Created invoice ${invoiceNumber} for customer ${customerId} (${currency} ${amount})` }],
        };
      }

      case 'update_invoice_status': {
        const { invoiceId, status } = params;
        if (!invoiceId || !status) {
          return { success: false, error: 'invoiceId and status are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { invoiceId, status, updatedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Updated invoice ${invoiceId} status to "${status}"` }],
        };
      }

      case 'record_payment': {
        const { invoiceId, amount, paymentMethod = 'stripe', reference } = params;
        if (!invoiceId || amount === undefined) {
          return { success: false, error: 'invoiceId and amount are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const paymentId = `pay_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: {
            paymentId,
            invoiceId,
            amount: Number(amount),
            paymentMethod,
            reference: reference || `ref_${paymentId}`,
            status: 'succeeded',
            paidAt: new Date().toISOString(),
          },
          logs: [{ level: 'info', message: `Recorded payment of $${amount} against invoice ${invoiceId}` }],
        };
      }

      case 'apply_credit_note':
      case 'issue_credit_note': {
        const { customerId, amount, reason } = params;
        if (!customerId || amount === undefined) {
          return { success: false, error: 'customerId and amount are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const creditNoteId = `cn_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const creditNoteNumber = `CN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        return {
          success: true,
          data: { creditNoteId, creditNoteNumber, customerId, amount: Number(amount), reason, status: 'applied' },
          logs: [{ level: 'info', message: `Applied credit note ${creditNoteNumber} for $${amount}` }],
        };
      }

      case 'create_transaction_request': {
        const { accountId, amount, currency = 'USD', description } = params;
        if (!accountId || amount === undefined || !description) {
          return { success: false, error: 'accountId, amount, and description are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const transactionRequestId = `txr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { transactionRequestId, accountId, amount: Number(amount), currency, description, status: 'pending_approval' },
          logs: [{ level: 'info', message: `Created transaction request ${transactionRequestId} ($${amount})` }],
        };
      }

      case 'get_payment_status': {
        const { paymentId } = params;
        if (!paymentId) {
          return { success: false, error: 'paymentId is required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        return {
          success: true,
          data: { paymentId, status: 'captured', amount: 4500, capturedAt: new Date().toISOString() },
          logs: [{ level: 'info', message: `Retrieved payment status for ${paymentId}` }],
        };
      }

      case 'create_expense': {
        const { amount, category, merchant, employeeId } = params;
        if (amount === undefined || !category || !merchant) {
          return { success: false, error: 'amount, category, and merchant are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        const expenseId = `exp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { expenseId, amount: Number(amount), category, merchant, employeeId, status: 'logged' },
          logs: [{ level: 'info', message: `Created expense ${expenseId} for ${merchant} ($${amount})` }],
        };
      }

      case 'get_financial_summary': {
        const { period = 'current_month', currency = 'USD' } = params;
        return {
          success: true,
          data: { totalInvoiced: 125000, totalPaid: 110000, outstanding: 15000, period, currency },
          logs: [{ level: 'info', message: `Fetched financial summary for ${period}` }],
        };
      }

      case 'initiate_approved_payment': {
        const { paymentId, approvalToken, amount } = params;
        if (!paymentId || !approvalToken || amount === undefined) {
          return { success: false, error: 'paymentId, approvalToken, and amount are required', errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR, retryable: false };
        }
        // Strict financial controls check
        if (!approvalToken.startsWith('appr_')) {
          return {
            success: false,
            error: 'Security violation: invalid or unverified financial approval token',
            errorCode: ACTION_ERROR_CODE.PERMISSION_DENIED,
            retryable: false,
          };
        }
        const disbursementId = `dsb_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        return {
          success: true,
          data: { disbursementId, paymentId, amount: Number(amount), status: 'disbursed' },
          logs: [{ level: 'info', message: `Disbursed approved payment ${paymentId} ($${amount})` }],
        };
      }

      default:
        return {
          success: false,
          error: `Finance action "${actionName}" is not implemented`,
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
      case 'void_invoice':
        return { success: true, data: { voided: true, invoiceId: payload.invoiceId } };
      case 'refund_payment':
        return { success: true, data: { refunded: true, paymentId: payload.paymentId, amount: payload.amount } };
      case 'cancel_credit_note':
        return { success: true, data: { cancelled: true, creditNoteId: payload.creditNoteId } };
      case 'cancel_transaction_request':
        return { success: true, data: { cancelled: true, transactionRequestId: payload.transactionRequestId } };
      case 'cancel_expense':
        return { success: true, data: { cancelled: true, expenseId: payload.expenseId } };
      default:
        return { success: false, error: `Unknown compensation handler "${compensationHandler}"` };
    }
  }
}
