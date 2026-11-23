import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { QueryInvoicesDto } from '../dto/billing.dto';
import { Prisma } from '@prisma/client';
import { ISaasInvoiceItem } from '@flowreach/shared';

@Injectable()
export class SaasInvoiceService {
  private readonly logger = new Logger(SaasInvoiceService.name);

  constructor(private readonly prisma: PrismaService) {}

  async generateInvoice(params: {
    organisationId: string;
    subscriptionId?: string;
    lineItems: ISaasInvoiceItem[];
    currency?: string;
    discountAmount?: number;
    taxRatePercentage?: number;
    billingReason?: string;
    dueDate?: Date;
    periodStart?: Date;
    periodEnd?: Date;
  }) {
    const currency = (params.currency || 'USD').toUpperCase();
    const discount = params.discountAmount || 0;
    const taxRate = params.taxRatePercentage || 0;

    let subtotal = 0;
    for (const item of params.lineItems) {
      subtotal += Number((item.quantity * item.unitPrice).toFixed(2));
    }
    subtotal = Number(subtotal.toFixed(2));

    const discountedSubtotal = Math.max(0, subtotal - discount);
    const taxAmount = Number(((discountedSubtotal * taxRate) / 100).toFixed(2));
    const totalAmount = Number((discountedSubtotal + taxAmount).toFixed(2));

    const invoiceNumber = await this.generateUniqueInvoiceNumber();
    const dueDate = params.dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invoice = await this.prisma.saasInvoice.create({
      data: {
        invoiceNumber,
        organisationId: params.organisationId,
        subscriptionId: params.subscriptionId || null,
        status: totalAmount === 0 ? 'paid' : 'issued',
        type: params.billingReason === 'usage_overage' ? 'usage_overage' : 'subscription',
        currency,
        subtotal: new Prisma.Decimal(subtotal),
        discountAmount: new Prisma.Decimal(discount),
        taxAmount: new Prisma.Decimal(taxAmount),
        totalAmount: new Prisma.Decimal(totalAmount),
        paidAmount: totalAmount === 0 ? new Prisma.Decimal(0) : new Prisma.Decimal(0),
        billingPeriodStart: params.periodStart || null,
        billingPeriodEnd: params.periodEnd || null,
        dueDate,
        paidAt: totalAmount === 0 ? new Date() : null,
        notes: `FlowReach AI Automated Billing - ${params.billingReason || 'Subscription'}`,
        items: {
          create: params.lineItems.map((item) => ({
            description: item.description,
            quantity: new Prisma.Decimal(item.quantity),
            unitPrice: new Prisma.Decimal(item.unitPrice),
            amount: new Prisma.Decimal(Number((item.quantity * item.unitPrice).toFixed(2))),
            itemType: item.isOverage ? 'usage_overage' : 'plan',
          })),
        },
      },
      include: {
        items: true,
      },
    });

    this.logger.log(`Generated invoice ${invoiceNumber} for org ${params.organisationId}, Total: ${totalAmount} ${currency}`);
    return invoice;
  }

  private async generateUniqueInvoiceNumber(): Promise<string> {
    const datePrefix = new Date().toISOString().slice(0, 7).replace('-', '');
    const randomHex = Math.floor(1000 + Math.random() * 9000);
    const candidate = `INV-${datePrefix}-${randomHex}`;

    const existing = await this.prisma.saasInvoice.findUnique({
      where: { invoiceNumber: candidate },
    });
    if (existing) {
      return `INV-${datePrefix}-${Math.floor(10000 + Math.random() * 90000)}`;
    }
    return candidate;
  }

  async markInvoiceAsPaid(
    invoiceId: string,
    paidAmount: number,
    paidAt?: Date,
    provider?: string,
    reference?: string,
  ) {
    const invoice = await this.prisma.saasInvoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) {
      throw new NotFoundException(`Invoice ${invoiceId} not found`);
    }

    const currentPaid = Number(invoice.paidAmount);
    const total = Number(invoice.totalAmount);
    const newPaid = Number((currentPaid + paidAmount).toFixed(2));
    const isFullyPaid = newPaid >= total;
    const status = isFullyPaid ? 'paid' : 'issued';

    return this.prisma.saasInvoice.update({
      where: { id: invoiceId },
      data: {
        paidAmount: new Prisma.Decimal(newPaid),
        status,
        paidAt: isFullyPaid ? (paidAt || new Date()) : null,
        paymentProvider: provider || invoice.paymentProvider,
        paymentReference: reference || invoice.paymentReference,
      },
    });
  }

  async getInvoiceById(id: string, organisationId?: string) {
    const where: Prisma.SaasInvoiceWhereInput = { id };
    if (organisationId) {
      where.organisationId = organisationId;
    }

    const invoice = await this.prisma.saasInvoice.findFirst({
      where,
      include: {
        items: true,
        payments: true,
        organisation: {
          select: { id: true, name: true, slug: true },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice ${id} not found`);
    }

    return invoice;
  }

  async listInvoices(organisationId?: string, query?: QueryInvoicesDto) {
    const where: Prisma.SaasInvoiceWhereInput = {};
    if (organisationId) {
      where.organisationId = organisationId;
    }
    if (query?.status) {
      where.status = query.status;
    }

    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const [invoices, total] = await Promise.all([
      this.prisma.saasInvoice.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.saasInvoice.count({ where }),
    ]);

    return {
      data: invoices,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async renderInvoiceHtml(id: string, organisationId?: string): Promise<string> {
    const invoice = await this.getInvoiceById(id, organisationId);

    const itemsHtml = invoice.items
      .map(
        (it) => `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${it.description}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: center;">${it.quantity}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right;">${invoice.currency} ${Number(it.unitPrice).toFixed(2)}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">${invoice.currency} ${Number(it.amount).toFixed(2)}</td>
        </tr>`,
      )
      .join('');

    const balanceDue = Math.max(0, Number(invoice.totalAmount) - Number(invoice.paidAmount));

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Invoice ${invoice.invoiceNumber}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1e293b; background: #fff; padding: 40px; }
          .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 40px; border-bottom: 2px solid #6366f1; padding-bottom: 20px; }
          .logo { font-size: 26px; font-weight: 800; color: #4338ca; letter-spacing: -0.5px; }
          .tagline { font-size: 13px; color: #64748b; margin-top: 4px; }
          .inv-title { font-size: 22px; font-weight: 700; color: #0f172a; text-align: right; }
          .inv-num { font-size: 15px; color: #64748b; }
          .meta-grid { display: flex; justify-content: space-between; margin-bottom: 30px; font-size: 14px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          th { background: #f8fafc; padding: 12px 10px; text-align: left; font-size: 13px; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 2px solid #e2e8f0; }
          .totals-table { width: 320px; margin-left: auto; margin-bottom: 40px; }
          .totals-table td { padding: 8px 12px; }
          .grand-total { font-size: 18px; font-weight: 800; color: #4338ca; border-top: 2px solid #4338ca; }
          .footer { font-size: 12px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 20px; margin-top: 60px; }
          .status-badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-weight: 600; font-size: 12px; text-transform: uppercase; background: ${invoice.status === 'paid' ? '#dcfce7' : '#fee2e2'}; color: ${invoice.status === 'paid' ? '#15803d' : '#b91c1c'}; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="logo">FlowReach AI</div>
            <div class="tagline">Discover. Connect. Automate. Grow.</div>
            <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Cloud Current International Limited</div>
          </div>
          <div>
            <div class="inv-title">TAX INVOICE</div>
            <div class="inv-num">${invoice.invoiceNumber}</div>
            <div style="margin-top: 8px;"><span class="status-badge">${invoice.status}</span></div>
          </div>
        </div>

        <div class="meta-grid">
          <div>
            <strong>Billed To:</strong><br />
            ${invoice.organisation?.name || 'Customer Organization'}<br />
            Org ID: ${invoice.organisationId}<br />
            Type: ${invoice.type}
          </div>
          <div style="text-align: right;">
            <strong>Invoice Date:</strong> ${new Date(invoice.createdAt).toLocaleDateString()}<br />
            <strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}<br />
            ${invoice.paidAt ? `<strong>Paid Date:</strong> ${new Date(invoice.paidAt).toLocaleDateString()}<br />` : ''}
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th style="text-align: center;">Qty</th>
              <th style="text-align: right;">Unit Price</th>
              <th style="text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <table class="totals-table">
          <tr>
            <td>Subtotal:</td>
            <td style="text-align: right;">${invoice.currency} ${Number(invoice.subtotal).toFixed(2)}</td>
          </tr>
          ${Number(invoice.discountAmount) > 0 ? `
          <tr>
            <td>Discount:</td>
            <td style="text-align: right; color: #16a34a;">-${invoice.currency} ${Number(invoice.discountAmount).toFixed(2)}</td>
          </tr>` : ''}
          <tr>
            <td>Tax:</td>
            <td style="text-align: right;">${invoice.currency} ${Number(invoice.taxAmount).toFixed(2)}</td>
          </tr>
          <tr class="grand-total">
            <td>Total:</td>
            <td style="text-align: right;">${invoice.currency} ${Number(invoice.totalAmount).toFixed(2)}</td>
          </tr>
          <tr>
            <td>Amount Paid:</td>
            <td style="text-align: right;">${invoice.currency} ${Number(invoice.paidAmount).toFixed(2)}</td>
          </tr>
          <tr>
            <td><strong>Balance Due:</strong></td>
            <td style="text-align: right; font-weight: bold; color: ${balanceDue > 0 ? '#b91c1c' : '#15803d'};">
              ${invoice.currency} ${balanceDue.toFixed(2)}
            </td>
          </tr>
        </table>

        <div class="footer">
          FlowReach AI by Cloud Current International Limited &bull; Global SaaS Automated Billing &bull; All Rights Reserved
        </div>
      </body>
      </html>
    `;
  }
}
