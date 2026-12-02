// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: CUSTOMER BILLING PORTAL CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Res,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

import { InvoiceService } from '../services/invoice.service';
import { InvoicePaymentAllocationService } from '../services/invoice-payment-allocation.service';
import { CreditNoteService } from '../services/credit-note.service';
import { BillingProfileService } from '../services/billing-profile.service';
import { BillingPdfService } from '../services/billing-pdf.service';
import {
  UpdateBillingProfileDto,
  CreateBillingContactDto,
  UpdateBillingContactDto,
  QueryInvoicesDto,
} from '../dto/customer-billing.dto';

@ApiTags('Customer Billing Portal')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, PermissionsGuard)
@Controller('api/v1/billing')
export class CustomerBillingController {
  constructor(
    private readonly invoiceService: InvoiceService,
    private readonly allocationService: InvoicePaymentAllocationService,
    private readonly creditNoteService: CreditNoteService,
    private readonly profileService: BillingProfileService,
    private readonly pdfService: BillingPdfService,
  ) {}

  private resolveOrgId(tenant: string | { id: string }): string {
    return typeof tenant === 'string' ? tenant : tenant?.id;
  }

  // ----------------------------------------------------------------------------
  // BILLING OVERVIEW
  // ----------------------------------------------------------------------------

  @Get('overview')
  @Permissions(PermissionCode.BILLING_READ)
  @ApiOperation({ summary: 'Get high-level customer billing portal overview' })
  async getOverview(@CurrentTenant() tenant: string | { id: string }) {
    const orgId = this.resolveOrgId(tenant);
    return this.invoiceService.getOverview(orgId);
  }

  // ----------------------------------------------------------------------------
  // INVOICES & PDF DOWNLOADS
  // ----------------------------------------------------------------------------

  @Get('invoices')
  @Permissions(PermissionCode.BILLING_INVOICES_READ)
  @ApiOperation({ summary: 'List customer invoices with search and filters' })
  async listInvoices(
    @CurrentTenant() tenant: string | { id: string },
    @Query() query: QueryInvoicesDto,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.invoiceService.listInvoices(orgId, query);
  }

  @Get('invoices/:id')
  @Permissions(PermissionCode.BILLING_INVOICES_READ)
  @ApiOperation({ summary: 'Get detailed invoice with items, allocations and credit notes' })
  async getInvoiceById(
    @CurrentTenant() tenant: string | { id: string },
    @Param('id') id: string,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.invoiceService.getInvoiceById(id, orgId);
  }

  @Get('invoices/:id/pdf')
  @Permissions(PermissionCode.BILLING_INVOICES_DOWNLOAD)
  @ApiOperation({ summary: 'Download authoritative vector PDF invoice' })
  async downloadInvoicePdf(
    @CurrentTenant() tenant: string | { id: string },
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const orgId = this.resolveOrgId(tenant);
    const { buffer, filename, documentRecord } = await this.pdfService.generateInvoicePdf(id, orgId);

    if (documentRecord?.id) {
      await this.pdfService.trackDocumentDownload(documentRecord.id);
    }

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length.toString(),
    });
    res.end(buffer);
  }

  // ----------------------------------------------------------------------------
  // PAYMENT HISTORY
  // ----------------------------------------------------------------------------

  @Get('payments')
  @Permissions(PermissionCode.BILLING_PAYMENTS_READ)
  @ApiOperation({ summary: 'List customer payment transactions and allocation records' })
  async listPayments(
    @CurrentTenant() tenant: string | { id: string },
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.allocationService.listPayments(orgId, Number(page), Number(limit));
  }

  // ----------------------------------------------------------------------------
  // CREDIT NOTES
  // ----------------------------------------------------------------------------

  @Get('credit-notes')
  @Permissions(PermissionCode.BILLING_CREDIT_NOTES_READ)
  @ApiOperation({ summary: 'List customer credit notes' })
  async listCreditNotes(
    @CurrentTenant() tenant: string | { id: string },
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.creditNoteService.listCreditNotes(orgId, Number(page), Number(limit));
  }

  @Get('credit-notes/:id')
  @Permissions(PermissionCode.BILLING_CREDIT_NOTES_READ)
  @ApiOperation({ summary: 'Get single credit note details' })
  async getCreditNoteById(
    @CurrentTenant() tenant: string | { id: string },
    @Param('id') id: string,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.creditNoteService.getCreditNoteById(id, orgId);
  }

  @Get('credit-notes/:id/pdf')
  @Permissions(PermissionCode.BILLING_INVOICES_DOWNLOAD)
  @ApiOperation({ summary: 'Download vector PDF credit note' })
  async downloadCreditNotePdf(
    @CurrentTenant() tenant: string | { id: string },
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const orgId = this.resolveOrgId(tenant);
    const { buffer, filename, documentRecord } = await this.pdfService.generateCreditNotePdf(id, orgId);

    if (documentRecord?.id) {
      await this.pdfService.trackDocumentDownload(documentRecord.id);
    }

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length.toString(),
    });
    res.end(buffer);
  }

  // ----------------------------------------------------------------------------
  // BILLING PROFILE & CONTACTS
  // ----------------------------------------------------------------------------

  @Get('profile')
  @Permissions(PermissionCode.BILLING_PROFILE_READ)
  @ApiOperation({ summary: 'Get organisation billing profile' })
  async getProfile(@CurrentTenant() tenant: string | { id: string }) {
    const orgId = this.resolveOrgId(tenant);
    return this.profileService.getProfile(orgId);
  }

  @Put('profile')
  @Permissions(PermissionCode.BILLING_PROFILE_MANAGE)
  @ApiOperation({ summary: 'Update organisation billing profile, address and tax IDs' })
  async updateProfile(
    @CurrentTenant() tenant: string | { id: string },
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateBillingProfileDto,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.profileService.upsertProfile(orgId, dto, user?.id);
  }

  @Get('contacts')
  @Permissions(PermissionCode.BILLING_PROFILE_READ)
  @ApiOperation({ summary: 'List designated billing and accounting contacts' })
  async getContacts(@CurrentTenant() tenant: string | { id: string }) {
    const orgId = this.resolveOrgId(tenant);
    return this.profileService.getContacts(orgId);
  }

  @Post('contacts')
  @Permissions(PermissionCode.BILLING_CONTACTS_MANAGE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create new billing contact' })
  async createContact(
    @CurrentTenant() tenant: string | { id: string },
    @CurrentUser() user: { id: string },
    @Body() dto: CreateBillingContactDto,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.profileService.createContact(orgId, dto, user?.id);
  }

  @Put('contacts/:id')
  @Permissions(PermissionCode.BILLING_CONTACTS_MANAGE)
  @ApiOperation({ summary: 'Update billing contact' })
  async updateContact(
    @CurrentTenant() tenant: string | { id: string },
    @CurrentUser() user: { id: string },
    @Param('id') contactId: string,
    @Body() dto: UpdateBillingContactDto,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.profileService.updateContact(orgId, contactId, dto, user?.id);
  }

  @Delete('contacts/:id')
  @Permissions(PermissionCode.BILLING_CONTACTS_MANAGE)
  @ApiOperation({ summary: 'Delete billing contact' })
  async deleteContact(
    @CurrentTenant() tenant: string | { id: string },
    @CurrentUser() user: { id: string },
    @Param('id') contactId: string,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.profileService.deleteContact(orgId, contactId, user?.id);
  }
}
