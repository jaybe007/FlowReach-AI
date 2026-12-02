// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: BILLING NOTIFICATION & EMAIL DISPATCH
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EmailService } from '../../email/email.service';
import {
  INVOICE_STATUS,
  BILLING_AUDIT_ACTION,
  formatMonetaryAmount,
} from '@flowreach/shared';

@Injectable()
export class BillingNotificationService {
  private readonly logger = new Logger(BillingNotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  /**
   * Dispatches invoice issuance email to designated accounting and finance contacts.
   */
  async notifyInvoiceIssued(invoiceId: string) {
    const invoice = await this.prisma.saasInvoice.findUnique({
      where: { id: invoiceId },
      include: {
        organisation: {
          include: {
            billingProfile: true,
            billingContacts: true,
          },
        },
      },
    });

    if (!invoice) return;

    const org = invoice.organisation;
    const recipients = new Set<string>();

    // Add contacts registered for invoice notifications
    org.billingContacts
      .filter((c) => c.isPrimary || (c.notificationTypes && c.notificationTypes.includes('invoice')))
      .forEach((c) => recipients.add(c.email));

    // Fallback to profile email
    if (recipients.size === 0 && org.billingProfile?.billingEmail) {
      recipients.add(org.billingProfile.billingEmail);
    }

    if (recipients.size === 0) {
      this.logger.warn(`No billing email recipients found for invoice ${invoice.invoiceNumber}`);
      return;
    }

    const totalFormatted = formatMonetaryAmount(invoice.totalMinorUnits, invoice.currency);
    const dueDateStr = invoice.dueDate.toISOString().slice(0, 10);

    for (const recipient of recipients) {
      await this.emailService.sendEmail({
        to: recipient,
        subject: `[FlowReach AI] Invoice ${invoice.invoiceNumber} Issued (${totalFormatted})`,
        template: 'invoice_issued',
        variables: {
          recipientEmail: recipient,
          organisationName: org.name,
          invoiceNumber: invoice.invoiceNumber,
          totalAmount: totalFormatted,
          dueDate: dueDateStr,
          status: invoice.status,
          actionUrl: `http://localhost:5173/billing`,
        },
      });
      this.logger.log(`Dispatched invoice issuance notification to ${recipient} for ${invoice.invoiceNumber}`);
    }

    // Mark invoice status as SENT if currently ISSUED
    if (invoice.status === INVOICE_STATUS.ISSUED) {
      await this.prisma.saasInvoice.update({
        where: { id: invoiceId },
        data: { status: INVOICE_STATUS.SENT },
      });
    }
  }

  /**
   * Dispatches payment receipt notification upon successful payment allocation.
   */
  async notifyPaymentAllocated(allocationId: string) {
    const allocation = await this.prisma.invoicePaymentAllocation.findUnique({
      where: { id: allocationId },
      include: {
        invoice: true,
        transaction: true,
        organisation: {
          include: {
            billingProfile: true,
            billingContacts: true,
          },
        },
      },
    });

    if (!allocation) return;

    const org = allocation.organisation;
    const recipients = new Set<string>();

    org.billingContacts
      .filter((c) => c.isPrimary || (c.notificationTypes && c.notificationTypes.includes('receipt')))
      .forEach((c) => recipients.add(c.email));

    if (recipients.size === 0 && org.billingProfile?.billingEmail) {
      recipients.add(org.billingProfile.billingEmail);
    }

    const allocatedFormatted = formatMonetaryAmount(
      allocation.allocatedAmountMinorUnits,
      allocation.currency,
    );
    const remainingBalance = formatMonetaryAmount(
      allocation.invoice.balanceDueMinorUnits,
      allocation.currency,
    );

    for (const recipient of recipients) {
      await this.emailService.sendEmail({
        to: recipient,
        subject: `[FlowReach AI] Payment Receipt for Invoice ${allocation.invoice.invoiceNumber}`,
        template: 'payment_received',
        variables: {
          recipientEmail: recipient,
          organisationName: org.name,
          invoiceNumber: allocation.invoice.invoiceNumber,
          allocatedAmount: allocatedFormatted,
          balanceDue: remainingBalance,
          provider: allocation.transaction.provider,
          reference: allocation.transaction.transactionReference,
          actionUrl: `http://localhost:5173/billing`,
        },
      });
    }
  }

  /**
   * Dispatches credit note issuance notification.
   */
  async notifyCreditNoteIssued(creditNoteId: string) {
    const creditNote = await this.prisma.creditNote.findUnique({
      where: { id: creditNoteId },
      include: {
        invoice: true,
        organisation: {
          include: {
            billingProfile: true,
            billingContacts: true,
          },
        },
      },
    });

    if (!creditNote) return;

    const org = creditNote.organisation;
    const recipients = new Set<string>();

    org.billingContacts
      .filter((c) => c.isPrimary)
      .forEach((c) => recipients.add(c.email));

    if (recipients.size === 0 && org.billingProfile?.billingEmail) {
      recipients.add(org.billingProfile.billingEmail);
    }

    const creditedFormatted = formatMonetaryAmount(creditNote.totalMinorUnits, creditNote.currency);

    for (const recipient of recipients) {
      await this.emailService.sendEmail({
        to: recipient,
        subject: `[FlowReach AI] Credit Note ${creditNote.creditNoteNumber} Issued`,
        template: 'credit_note_issued',
        variables: {
          recipientEmail: recipient,
          organisationName: org.name,
          creditNoteNumber: creditNote.creditNoteNumber,
          originalInvoiceNumber: creditNote.invoice.invoiceNumber,
          creditedAmount: creditedFormatted,
          reason: creditNote.reason,
          actionUrl: `http://localhost:5173/billing`,
        },
      });
    }
  }
}
