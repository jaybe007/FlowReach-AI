// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: CUSTOMER PAYMENT CONTROLLER
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';
import { PaymentResponseSanitizerInterceptor } from '../interceptors/payment-response-sanitizer.interceptor';

import { PaymentOrchestrationService } from '../services/payment-orchestration.service';
import { PaymentTransactionService } from '../services/payment-transaction.service';
import { PaymentRefundService } from '../services/payment-refund.service';
import { InitializePaymentDto, CancelPaymentDto, RefundRequestDto } from '../dto/payment-engine.dto';

@ApiTags('Payment Engine — Customer API')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, PermissionsGuard)
@UseInterceptors(PaymentResponseSanitizerInterceptor)
@Controller('api/v1/payments')
export class PaymentCustomerController {
  constructor(
    private readonly orchestrationService: PaymentOrchestrationService,
    private readonly transactionService: PaymentTransactionService,
    private readonly refundService: PaymentRefundService,
  ) {}

  private resolveOrgId(tenant: string | { id: string }): string {
    return typeof tenant === 'string' ? tenant : tenant?.id;
  }

  @Post('initialize')
  @Permissions(PermissionCode.PAYMENTS_MANAGE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Initialize a customer payment checkout session' })
  async initializePayment(
    @CurrentTenant() tenant: string | { id: string },
    @CurrentUser() user: { id: string; email?: string; name?: string },
    @Body() dto: InitializePaymentDto,
  ) {
    const orgId = this.resolveOrgId(tenant);
    // Fill in default customer details if missing
    if (!dto.customerEmail && user.email) {
      dto.customerEmail = user.email;
    }
    if (!dto.customerName && user.name) {
      dto.customerName = user.name;
    }

    return this.orchestrationService.initializePayment(orgId, user.id, dto);
  }

  @Get('transactions')
  @Permissions(PermissionCode.PAYMENTS_READ)
  @ApiOperation({ summary: 'List customer payment transactions for tenant organization' })
  async listTransactions(
    @CurrentTenant() tenant: string | { id: string },
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.transactionService.listOrganisationTransactions(
      orgId,
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
      status,
    );
  }

  @Get('transactions/:reference')
  @Permissions(PermissionCode.PAYMENTS_READ)
  @ApiOperation({ summary: 'Get details of a specific payment transaction' })
  async getTransaction(
    @CurrentTenant() tenant: string | { id: string },
    @Param('reference') reference: string,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.transactionService.findTransactionByReference(reference, orgId);
  }

  @Get('transactions/:reference/verify')
  @Permissions(PermissionCode.PAYMENTS_READ)
  @ApiOperation({ summary: 'Verify and fulfill a payment transaction' })
  async verifyTransaction(
    @CurrentTenant() tenant: string | { id: string },
    @Param('reference') reference: string,
  ) {
    const orgId = this.resolveOrgId(tenant);
    // Verify tenant ownership
    await this.transactionService.findTransactionByReference(reference, orgId);
    return this.orchestrationService.verifyAndFulfill(reference);
  }

  @Post('transactions/:reference/cancel')
  @Permissions(PermissionCode.PAYMENTS_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel an initialized or pending payment transaction' })
  async cancelTransaction(
    @CurrentTenant() tenant: string | { id: string },
    @CurrentUser() user: { id: string },
    @Param('reference') reference: string,
    @Body() dto: CancelPaymentDto,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.orchestrationService.cancelPayment(orgId, reference, dto, user.id);
  }

  @Post('transactions/:reference/refund-request')
  @Permissions(PermissionCode.PAYMENTS_REFUND)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request a refund for a completed transaction' })
  async requestRefund(
    @CurrentTenant() tenant: string | { id: string },
    @CurrentUser() user: { id: string },
    @Param('reference') reference: string,
    @Body() dto: RefundRequestDto,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.orchestrationService.processRefund(orgId, reference, dto, user.id);
  }

  @Get('refunds')
  @Permissions(PermissionCode.PAYMENTS_READ)
  @ApiOperation({ summary: 'List refunds for tenant organization' })
  async listRefunds(
    @CurrentTenant() tenant: string | { id: string },
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const orgId = this.resolveOrgId(tenant);
    return this.refundService.listOrganisationRefunds(
      orgId,
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
    );
  }
}
