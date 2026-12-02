// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: VECTOR PDF GENERATION SERVICE (PDFKit)
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import PDFDocument from 'pdfkit';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  BILLING_DOCUMENT_TYPE,
  formatMonetaryAmount,
  toDecimalUnits,
} from '@flowreach/shared';

@Injectable()
export class BillingPdfService {
  private readonly logger = new Logger(BillingPdfService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generates a high-fidelity vector PDF for a SaaS Invoice.
   */
  async generateInvoicePdf(invoiceId: string, organisationId?: string) {
    const invoice = await this.prisma.saasInvoice.findUnique({
      where: { id: invoiceId },
      include: {
        items: true,
        organisation: {
          include: { billingProfile: true },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice ${invoiceId} not found`);
    }

    if (organisationId && invoice.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant invoice');
    }

    const org = invoice.organisation;
    const profile = org.billingProfile;
    const currency = invoice.currency;

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      // 1. Accent top bar
      doc.rect(40, 20, 515, 6).fill('#4f46e5');

      // 2. Header: Logo & Branding
      doc.fontSize(22).font('Helvetica-Bold').fillColor('#0f172a').text('FlowReach AI', 40, 40);
      doc.fontSize(8).font('Helvetica').fillColor('#64748b').text('Discover. Connect. Automate. Grow.', 40, 65);
      doc.fontSize(9).font('Helvetica').fillColor('#475569').text('A Cloud Current International Limited Product', 40, 78);

      // 3. Document Details (Right side)
      doc.fontSize(20).font('Helvetica-Bold').fillColor('#1e293b').text('INVOICE', 350, 40, { align: 'right' });
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#4f46e5').text(invoice.invoiceNumber, 350, 65, { align: 'right' });

      // Status pill
      const statusText = invoice.status.toUpperCase();
      const statusColor = invoice.status === 'PAID' ? '#16a34a' : invoice.status === 'VOID' ? '#dc2626' : '#d97706';
      doc.fontSize(10).font('Helvetica-Bold').fillColor(statusColor).text(`[ ${statusText} ]`, 350, 80, { align: 'right' });

      doc.moveTo(40, 105).lineTo(555, 105).strokeColor('#e2e8f0').lineWidth(1).stroke();

      // 4. Two-Column Metadata (Issuer vs Buyer)
      const colTop = 115;
      // Left: Issuer
      const sellerTaxId =
        (invoice.billingAddress as any)?.sellerTaxId ||
        process.env.SELLER_TAX_REGISTRATION_NUMBER?.trim() ||
        null;
      const sellerTaxLabel = process.env.SELLER_TAX_REGISTRATION_TYPE?.trim() || 'Tax/VAT ID';
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#0f172a').text('ISSUER / SERVICE PROVIDER:', 40, colTop);
      doc.fontSize(9).font('Helvetica').fillColor('#334155');
      doc.text('Cloud Current International Limited', 40, colTop + 14);
      doc.text(
        sellerTaxId
          ? `${sellerTaxLabel}: ${sellerTaxId}`
          : 'Enterprise SaaS Operations & Licensing',
        40,
        colTop + 26,
      );
      doc.text('Support & Inquiries: billing@flowreach.ai', 40, colTop + 38);
      doc.text('Web: https://flowreach.ai', 40, colTop + 50);

      // Right: Billed To
      const billedToX = 300;
      const legalName = profile?.legalName || org.name;
      const buyerTaxVerified = Boolean((invoice.billingAddress as any)?.taxIdVerified);
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#0f172a').text('BILLED TO:', billedToX, colTop);
      doc.fontSize(9).font('Helvetica').fillColor('#334155');
      doc.text(legalName, billedToX, colTop + 14);
      if (profile?.addressLine1) {
        doc.text(profile.addressLine1, billedToX, colTop + 26);
      }
      const cityCountry = [profile?.city, profile?.stateOrRegion, profile?.country].filter(Boolean).join(', ');
      if (cityCountry) {
        doc.text(cityCountry, billedToX, colTop + 38);
      }
      doc.text(`Email: ${profile?.billingEmail || 'billing@customer.local'}`, billedToX, colTop + 50);
      if (profile?.taxId) {
        const verificationTag = buyerTaxVerified ? 'Verified' : 'Unverified';
        doc.text(
          `Tax ID: ${profile.taxId} (${profile.taxType || 'VAT'} — ${verificationTag})`,
          billedToX,
          colTop + 62,
        );
      }

      // Metadata summary strip
      const stripY = 190;
      doc.rect(40, stripY, 515, 26).fill('#f8fafc');
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#475569');
      const issueDateStr = (invoice.issuedAt || invoice.createdAt).toISOString().slice(0, 10);
      const dueDateStr = invoice.dueDate.toISOString().slice(0, 10);
      doc.text(`Issue Date: ${issueDateStr}`, 50, stripY + 8);
      doc.text(`Due Date: ${dueDateStr}`, 170, stripY + 8);
      doc.text(`Currency: ${currency}`, 280, stripY + 8);
      const poRef = profile?.purchaseOrderRef || (invoice.billingAddress as any)?.purchaseOrderRef || 'None';
      doc.text(`PO Ref: ${poRef}`, 380, stripY + 8);

      // 5. Line Items Table
      let tableY = 230;
      doc.rect(40, tableY, 515, 20).fill('#1e293b');
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#ffffff');
      doc.text('DESCRIPTION', 50, tableY + 6);
      doc.text('TYPE', 260, tableY + 6);
      doc.text('QTY', 350, tableY + 6, { align: 'center', width: 40 });
      doc.text('UNIT PRICE', 400, tableY + 6, { align: 'right', width: 70 });
      doc.text('AMOUNT', 480, tableY + 6, { align: 'right', width: 70 });

      tableY += 20;

      invoice.items.forEach((item, idx) => {
        const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
        doc.rect(40, tableY, 515, 20).fill(bg);

        doc.fontSize(8).font('Helvetica').fillColor('#1e293b');
        doc.text(item.description, 50, tableY + 6, { width: 200, ellipsis: true });
        doc.text(item.itemType || 'SUBSCRIPTION', 260, tableY + 6);
        doc.text(Number(item.quantity).toString(), 350, tableY + 6, { align: 'center', width: 40 });
        doc.text(Number(item.unitPrice).toFixed(2), 400, tableY + 6, { align: 'right', width: 70 });
        doc.text(Number(item.amount).toFixed(2), 480, tableY + 6, { align: 'right', width: 70 });

        tableY += 20;
      });

      // 6. Totals Box (Right aligned)
      tableY += 15;
      const totalsX = 350;
      doc.fontSize(8).font('Helvetica').fillColor('#475569');
      doc.text('Subtotal:', totalsX, tableY);
      doc.text(`${formatMonetaryAmount(invoice.subtotalMinorUnits, currency)}`, 450, tableY, { align: 'right', width: 100 });
      tableY += 16;

      if (invoice.discountMinorUnits > BigInt(0)) {
        doc.text('Discount:', totalsX, tableY);
        doc.text(`-${formatMonetaryAmount(invoice.discountMinorUnits, currency)}`, 450, tableY, { align: 'right', width: 100 });
        tableY += 16;
      }

      // Tax note
      const taxLabel = invoice.taxMinorUnits > BigInt(0) ? 'Tax (VAT/GST):' : 'Tax (0% / Exempt / Reverse Charge):';
      doc.text(taxLabel, totalsX, tableY);
      doc.text(`${formatMonetaryAmount(invoice.taxMinorUnits, currency)}`, 450, tableY, { align: 'right', width: 100 });
      tableY += 16;

      doc.moveTo(totalsX, tableY).lineTo(555, tableY).strokeColor('#e2e8f0').lineWidth(1).stroke();
      tableY += 8;

      doc.fontSize(10).font('Helvetica-Bold').fillColor('#0f172a');
      doc.text('Total Amount:', totalsX, tableY);
      doc.text(`${formatMonetaryAmount(invoice.totalMinorUnits, currency)}`, 450, tableY, { align: 'right', width: 100 });
      tableY += 18;

      doc.fontSize(9).font('Helvetica').fillColor('#16a34a');
      doc.text('Amount Paid:', totalsX, tableY);
      doc.text(`${formatMonetaryAmount(invoice.amountPaidMinorUnits, currency)}`, 450, tableY, { align: 'right', width: 100 });
      tableY += 16;

      doc.fontSize(10).font('Helvetica-Bold').fillColor('#dc2626');
      doc.text('Balance Due:', totalsX, tableY);
      doc.text(`${formatMonetaryAmount(invoice.balanceDueMinorUnits, currency)}`, 450, tableY, { align: 'right', width: 100 });
      tableY += 30;

      // 7. Footer / Cryptographic Verification
      doc.moveTo(40, 720).lineTo(555, 720).strokeColor('#e2e8f0').lineWidth(1).stroke();
      doc.fontSize(7).font('Helvetica').fillColor('#64748b');
      doc.text(
        'FlowReach AI is a trademark and enterprise product of Cloud Current International Limited. All rights reserved.',
        40,
        730,
        { align: 'center', width: 515 },
      );
      const hashStr = invoice.snapshotHash ? invoice.snapshotHash : 'DRAFT-UNVERIFIED';
      doc.text(`Cryptographic Audit Snapshot Hash: ${hashStr}`, 40, 742, { align: 'center', width: 515 });

      doc.end();
    });

    const filename = `${invoice.invoiceNumber}.pdf`;
    const contentHash = crypto.createHash('sha256').update(buffer).digest('hex');

    // Record document manifest
    const documentRecord = await this.prisma.billingDocument.create({
      data: {
        organisationId: invoice.organisationId,
        invoiceId: invoice.id,
        documentType: BILLING_DOCUMENT_TYPE.INVOICE_PDF,
        filename,
        fileSize: buffer.length,
        mimeType: 'application/pdf',
        storagePath: `/documents/invoices/${filename}`,
        contentHash,
      },
    });

    // Update invoice document url
    await this.prisma.saasInvoice.update({
      where: { id: invoice.id },
      data: {
        pdfDocumentUrl: `/documents/invoices/${filename}`,
        pdfGeneratedAt: new Date(),
      },
    });

    this.logger.log(`Generated vector PDF for invoice ${invoice.invoiceNumber} (${buffer.length} bytes, hash: ${contentHash})`);

    return {
      buffer,
      filename,
      contentHash,
      documentRecord,
    };
  }

  /**
   * Generates a high-fidelity vector PDF for a Credit Note.
   */
  async generateCreditNotePdf(creditNoteId: string, organisationId?: string) {
    const creditNote = await this.prisma.creditNote.findUnique({
      where: { id: creditNoteId },
      include: {
        lineItems: true,
        invoice: true,
        organisation: {
          include: { billingProfile: true },
        },
      },
    });

    if (!creditNote) {
      throw new NotFoundException(`Credit Note ${creditNoteId} not found`);
    }

    if (organisationId && creditNote.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant credit note');
    }

    const org = creditNote.organisation;
    const profile = org.billingProfile;
    const currency = creditNote.currency;

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      // 1. Accent top bar (Emerald for credit notes)
      doc.rect(40, 20, 515, 6).fill('#059669');

      // 2. Header
      doc.fontSize(22).font('Helvetica-Bold').fillColor('#0f172a').text('FlowReach AI', 40, 40);
      doc.fontSize(8).font('Helvetica').fillColor('#64748b').text('Discover. Connect. Automate. Grow.', 40, 65);
      doc.fontSize(9).font('Helvetica').fillColor('#475569').text('A Cloud Current International Limited Product', 40, 78);

      // 3. Document Details (Right side)
      doc.fontSize(20).font('Helvetica-Bold').fillColor('#1e293b').text('CREDIT NOTE', 350, 40, { align: 'right' });
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#059669').text(creditNote.creditNoteNumber, 350, 65, { align: 'right' });
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#059669').text(`[ ${creditNote.status} ]`, 350, 80, { align: 'right' });

      doc.moveTo(40, 105).lineTo(555, 105).strokeColor('#e2e8f0').lineWidth(1).stroke();

      // 4. Two columns
      const colTop = 115;
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#0f172a').text('ISSUER:', 40, colTop);
      doc.fontSize(9).font('Helvetica').fillColor('#334155');
      doc.text('Cloud Current International Limited', 40, colTop + 14);
      doc.text('Enterprise SaaS Operations', 40, colTop + 26);
      doc.text('Support: billing@flowreach.ai', 40, colTop + 38);

      const billedToX = 300;
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#0f172a').text('CREDITED CUSTOMER:', billedToX, colTop);
      doc.fontSize(9).font('Helvetica').fillColor('#334155');
      doc.text(profile?.legalName || org.name, billedToX, colTop + 14);
      doc.text(`Email: ${profile?.billingEmail || 'billing@customer.local'}`, billedToX, colTop + 26);
      doc.text(`Original Invoice Ref: ${creditNote.invoice.invoiceNumber}`, billedToX, colTop + 38);
      doc.text(`Reason: ${creditNote.reason}`, billedToX, colTop + 50);

      // 5. Line items
      let tableY = 195;
      doc.rect(40, tableY, 515, 20).fill('#064e3b');
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#ffffff');
      doc.text('DESCRIPTION', 50, tableY + 6);
      doc.text('QTY', 350, tableY + 6, { align: 'center', width: 40 });
      doc.text('AMOUNT', 480, tableY + 6, { align: 'right', width: 70 });

      tableY += 20;

      creditNote.lineItems.forEach((item, idx) => {
        const bg = idx % 2 === 0 ? '#ffffff' : '#f0fdf4';
        doc.rect(40, tableY, 515, 20).fill(bg);

        doc.fontSize(8).font('Helvetica').fillColor('#1e293b');
        doc.text(item.description, 50, tableY + 6, { width: 280, ellipsis: true });
        doc.text(Number(item.quantity).toString(), 350, tableY + 6, { align: 'center', width: 40 });
        doc.text(Number(item.amountDecimal).toFixed(2), 480, tableY + 6, { align: 'right', width: 70 });

        tableY += 20;
      });

      // Total
      tableY += 20;
      const totalsX = 350;
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#047857');
      doc.text('Total Credited:', totalsX, tableY);
      doc.text(`${formatMonetaryAmount(creditNote.totalMinorUnits, currency)}`, 450, tableY, { align: 'right', width: 100 });

      // Footer
      doc.moveTo(40, 720).lineTo(555, 720).strokeColor('#e2e8f0').lineWidth(1).stroke();
      doc.fontSize(7).font('Helvetica').fillColor('#64748b');
      doc.text(
        'FlowReach AI is a trademark and enterprise product of Cloud Current International Limited. All rights reserved.',
        40,
        730,
        { align: 'center', width: 515 },
      );
      doc.text(`Cryptographic Audit Snapshot Hash: ${creditNote.snapshotHash || 'N/A'}`, 40, 742, { align: 'center', width: 515 });

      doc.end();
    });

    const filename = `${creditNote.creditNoteNumber}.pdf`;
    const contentHash = crypto.createHash('sha256').update(buffer).digest('hex');

    const documentRecord = await this.prisma.billingDocument.create({
      data: {
        organisationId: creditNote.organisationId,
        creditNoteId: creditNote.id,
        documentType: BILLING_DOCUMENT_TYPE.CREDIT_NOTE_PDF,
        filename,
        fileSize: buffer.length,
        mimeType: 'application/pdf',
        storagePath: `/documents/credit-notes/${filename}`,
        contentHash,
      },
    });

    return {
      buffer,
      filename,
      contentHash,
      documentRecord,
    };
  }

  /**
   * Tracks document download event.
   */
  async trackDocumentDownload(documentId: string) {
    return this.prisma.billingDocument.update({
      where: { id: documentId },
      data: {
        downloadCount: { increment: 1 },
        lastDownloadedAt: new Date(),
      },
    });
  }
}
