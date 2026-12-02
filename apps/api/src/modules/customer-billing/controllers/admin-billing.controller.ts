// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: PLATFORM ADMIN BILLING CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';

import { InvoiceService } from '../services/invoice.service';
import { InvoicePaymentAllocationService } from '../services/invoice-payment-allocation.service';
import { CreditNoteService } from '../services/credit-note.service';
import { BillingNotificationService } from '../services/billing-notification.service';
import {
  CreateInvoiceDto,
  VoidInvoiceDto,
  AllocatePaymentDto,
  CreateCreditNoteDto,
} from '../dto/customer-billing.dto';

@ApiTags('Admin Billing Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('api/v1/admin/billing')
export class AdminBillingController {
  constructor(
    private readonly invoiceService: InvoiceService,
    private readonly allocationService: InvoicePaymentAllocationService,
    private readonly creditNoteService: CreditNoteService,
    private readonly notificationService: BillingNotificationService,
    private readonly prisma: PrismaService,
  ) {}

  // ----------------------------------------------------------------------------
  // INVOICE LIFECYCLE MANAGEMENT
  // ----------------------------------------------------------------------------

  @Post('invoices')
  @Permissions(PermissionCode.BILLING_MANAGE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Admin manual invoice generation for any organisation' })
  async createInvoice(
    @CurrentUser() user: { id: string },
    @Body() dto: CreateInvoiceDto,
  ) {
    if (!dto.organisationId) {
      throw new BadRequestException('Target organisationId is required for admin invoice creation');
    }
    const invoice = await this.invoiceService.createInvoice(dto, dto.organisationId, user?.id);

    if (dto.autoIssue) {
      await this.notificationService.notifyInvoiceIssued(invoice.id);
    }

    return invoice;
  }

  @Post('invoices/:id/issue')
  @Permissions(PermissionCode.BILLING_MANAGE)
  @ApiOperation({ summary: 'Issue draft invoice and sign immutable snapshot' })
  async issueInvoice(
    @CurrentUser() user: { id: string },
    @Param('id') invoiceId: string,
    @Body('sendNotification') sendNotification = true,
  ) {
    const invoice = await this.invoiceService.issueInvoice(invoiceId, undefined, user?.id);

    if (sendNotification) {
      await this.notificationService.notifyInvoiceIssued(invoiceId);
    }

    return invoice;
  }

  @Post('invoices/:id/void')
  @Permissions(PermissionCode.BILLING_MANAGE)
  @ApiOperation({ summary: 'Void unpaid or partially paid invoice' })
  async voidInvoice(
    @CurrentUser() user: { id: string },
    @Param('id') invoiceId: string,
    @Body() dto: VoidInvoiceDto,
  ) {
    return this.invoiceService.voidInvoice(invoiceId, dto.reason, undefined, user?.id);
  }

  // ----------------------------------------------------------------------------
  // PAYMENT ALLOCATIONS
  // ----------------------------------------------------------------------------

  @Post('allocations')
  @Permissions(PermissionCode.BILLING_MANAGE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Manually allocate payment transaction to invoice' })
  async allocatePayment(
    @CurrentUser() user: { id: string },
    @Body() dto: AllocatePaymentDto,
    @Body('sendNotification') sendNotification = true,
  ) {
    // Look up transaction to obtain organisationId
    const tx = await this.prisma.paymentTransaction.findUnique({
      where: { id: dto.transactionId },
    });
    if (!tx) {
      throw new BadRequestException(`Transaction ${dto.transactionId} not found`);
    }

    const result = await this.allocationService.allocatePayment(dto, tx.organisationId, user?.id);

    if (sendNotification) {
      await this.notificationService.notifyPaymentAllocated(result.allocation.id);
    }

    return result;
  }

  @Delete('allocations/:id')
  @Permissions(PermissionCode.BILLING_MANAGE)
  @ApiOperation({ summary: 'Reverse payment allocation' })
  async reverseAllocation(
    @CurrentUser() user: { id: string },
    @Param('id') allocationId: string,
    @Body('reason') reason?: string,
  ) {
    return this.allocationService.reverseAllocation(allocationId, undefined, user?.id, reason);
  }

  // ----------------------------------------------------------------------------
  // CREDIT NOTES
  // ----------------------------------------------------------------------------

  @Post('credit-notes')
  @Permissions(PermissionCode.BILLING_MANAGE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Issue credit note referencing original invoice' })
  async createCreditNote(
    @CurrentUser() user: { id: string },
    @Body() dto: CreateCreditNoteDto,
    @Body('sendNotification') sendNotification = true,
  ) {
    const inv = await this.prisma.saasInvoice.findUnique({
      where: { id: dto.invoiceId },
    });
    if (!inv) {
      throw new BadRequestException(`Invoice ${dto.invoiceId} not found`);
    }

    const creditNote = await this.creditNoteService.createCreditNote(dto, inv.organisationId, user?.id);

    if (sendNotification) {
      await this.notificationService.notifyCreditNoteIssued(creditNote.id);
    }

    return creditNote;
  }

  // ----------------------------------------------------------------------------
  // PLATFORM REVENUE & BILLING SUMMARY REPORT
  // ----------------------------------------------------------------------------

  @Get('reports/summary')
  @Permissions(PermissionCode.BILLING_MANAGE)
  @ApiOperation({ summary: 'Aggregate platform billing summary metrics' })
  async getPlatformBillingSummary() {
    const [invoiceStats, totalAllocations, totalCreditNotes] = await Promise.all([
      this.prisma.saasInvoice.groupBy({
        by: ['status', 'currency'],
        _sum: {
          totalMinorUnits: true,
          amountPaidMinorUnits: true,
          balanceDueMinorUnits: true,
        },
        _count: {
          id: true,
        },
      }),
      this.prisma.invoicePaymentAllocation.aggregate({
        where: { status: 'ALLOCATED' },
        _count: { id: true },
        _sum: { allocatedAmountMinorUnits: true },
      }),
      this.prisma.creditNote.aggregate({
        where: { status: 'ISSUED' },
        _count: { id: true },
        _sum: { totalMinorUnits: true },
      }),
    ]);

    return {
      invoiceStats,
      totalActiveAllocationsCount: totalAllocations._count.id,
      totalAllocatedMinorUnits: totalAllocations._sum.allocatedAmountMinorUnits?.toString() || '0',
      totalCreditNotesCount: totalCreditNotes._count.id,
      totalCreditNotesMinorUnits: totalCreditNotes._sum.totalMinorUnits?.toString() || '0',
    };
  }
}
