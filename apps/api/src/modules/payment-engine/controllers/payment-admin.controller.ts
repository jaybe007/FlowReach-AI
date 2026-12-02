// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: ADMIN PAYMENT CONTROLLER
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Put,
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
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PrismaService } from '../../../prisma/prisma.service';
import { PaymentResponseSanitizerInterceptor } from '../interceptors/payment-response-sanitizer.interceptor';

import { PaymentGatewayConfigurationService } from '../services/payment-gateway-config.service';
import { PaymentProviderRegistryService } from '../services/payment-provider-registry.service';
import { PaymentTransactionService } from '../services/payment-transaction.service';
import { PaymentVerificationService } from '../services/payment-verification.service';
import { PaymentFulfillmentService } from '../services/payment-fulfillment.service';
import { PaymentRefundService } from '../services/payment-refund.service';
import { PaymentReconciliationService } from '../services/payment-reconciliation.service';
import { PaymentWebhookService } from '../services/payment-webhook.service';

import {
  UpdateGatewayConfigDto,
  RefundRequestDto,
  RunReconciliationDto,
  ResolveReconciliationExceptionDto,
} from '../dto/payment-engine.dto';
import { PaymentProviderType, PAYMENT_TRANSACTION_STATUS, PermissionCode } from '@flowreach/shared';

@ApiTags('Payment Engine — Enterprise Admin API')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@UseInterceptors(PaymentResponseSanitizerInterceptor)
@Controller('api/v1/admin/payments')
export class PaymentAdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gatewayConfigService: PaymentGatewayConfigurationService,
    private readonly providerRegistry: PaymentProviderRegistryService,
    private readonly transactionService: PaymentTransactionService,
    private readonly verificationService: PaymentVerificationService,
    private readonly fulfillmentService: PaymentFulfillmentService,
    private readonly refundService: PaymentRefundService,
    private readonly reconciliationService: PaymentReconciliationService,
    private readonly webhookService: PaymentWebhookService,
  ) {}

  @Get('overview')
  @Permissions(PermissionCode.PAYMENTS_READ_ALL)
  @ApiOperation({ summary: 'Get enterprise payment system aggregated metrics & overview' })
  async getOverview() {
    const [
      totalTransactions,
      succeededTransactions,
      failedTransactions,
      refundedTransactions,
      gateways,
      recentTransactions,
    ] = await Promise.all([
      this.prisma.paymentTransaction.count(),
      this.prisma.paymentTransaction.count({ where: { status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED } }),
      this.prisma.paymentTransaction.count({ where: { status: PAYMENT_TRANSACTION_STATUS.FAILED } }),
      this.prisma.paymentTransaction.count({
        where: {
          status: { in: [PAYMENT_TRANSACTION_STATUS.REFUNDED, PAYMENT_TRANSACTION_STATUS.PARTIALLY_REFUNDED] },
        },
      }),
      this.gatewayConfigService.listConfigurations(),
      this.prisma.paymentTransaction.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { organisation: { select: { id: true, name: true } } },
      }),
    ]);

    // Volume by currency
    const volumeByCurrency = await this.prisma.paymentTransaction.groupBy({
      by: ['currency'],
      where: { status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED },
      _sum: {
        amountDecimal: true,
      },
      _count: {
        id: true,
      },
    });

    const successRate = totalTransactions > 0 ? Number(((succeededTransactions / totalTransactions) * 100).toFixed(2)) : 100;

    return {
      metrics: {
        totalTransactions,
        succeededTransactions,
        failedTransactions,
        refundedTransactions,
        successRate,
      },
      volumeByCurrency: volumeByCurrency.map((v) => ({
        currency: v.currency,
        count: v._count?.id || 0,
        totalVolume: v._sum?.amountDecimal ? Number(v._sum.amountDecimal) : 0,
      })),
      gateways,
      recentTransactions: recentTransactions.map((tx: any) => ({
        ...tx,
        amountMinorUnits: tx.amountMinorUnits.toString(),
      })),
    };
  }

  @Get('transactions')
  @Permissions(PermissionCode.PAYMENTS_READ_ALL)
  @ApiOperation({ summary: 'List all transactions across organizations with filtering' })
  async listTransactions(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
    @Query('provider') provider?: string,
    @Query('search') search?: string,
  ) {
    const pageNum = page ? Number(page) : 1;
    const limitNum = limit ? Number(limit) : 20;
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};
    if (status) where.status = status;
    if (provider) where.provider = provider;
    if (search) {
      where.OR = [
        { transactionReference: { contains: search, mode: 'insensitive' } },
        { providerReference: { contains: search, mode: 'insensitive' } },
        { customerEmail: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [transactions, total] = await Promise.all([
      this.prisma.paymentTransaction.findMany({
        where,
        include: {
          organisation: { select: { id: true, name: true } },
          plan: { select: { id: true, name: true, code: true } },
          fulfillments: true,
          refunds: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      this.prisma.paymentTransaction.count({ where }),
    ]);

    return {
      transactions: transactions.map((t: any) => ({
        ...t,
        amountMinorUnits: t.amountMinorUnits.toString(),
      })),
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    };
  }

  @Get('transactions/:reference')
  @Permissions(PermissionCode.PAYMENTS_READ_ALL)
  @ApiOperation({ summary: 'Get full details of a specific payment transaction' })
  async getTransactionDetails(@Param('reference') reference: string) {
    const tx = await this.prisma.paymentTransaction.findUnique({
      where: { transactionReference: reference },
      include: {
        organisation: true,
        subscription: true,
        plan: true,
        fulfillments: true,
        refunds: true,
      },
    });

    if (!tx) {
      throw new NotFoundException(`Transaction not found: ${reference}`);
    }

    return {
      ...tx,
      amountMinorUnits: tx.amountMinorUnits.toString(),
      refunds: tx.refunds.map((r: any) => ({
        ...r,
        refundAmountMinorUnits: r.refundAmountMinorUnits.toString(),
      })),
    };
  }

  @Post('transactions/:reference/verify')
  @Permissions(PermissionCode.PAYMENTS_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Manually trigger authoritative gateway verification' })
  async forceVerify(@Param('reference') reference: string) {
    return this.verificationService.verifyTransaction(reference);
  }

  @Post('transactions/:reference/fulfill')
  @Permissions(PermissionCode.PAYMENTS_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Manually force fulfillment for a succeeded transaction' })
  async forceFulfill(@Param('reference') reference: string) {
    const tx = await this.prisma.paymentTransaction.findUnique({
      where: { transactionReference: reference },
    });
    if (!tx) throw new NotFoundException(`Transaction not found: ${reference}`);
    return this.fulfillmentService.fulfillPayment(tx.id);
  }

  @Post('transactions/:reference/refund')
  @Permissions(PermissionCode.PAYMENTS_REFUND_APPROVE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Execute administrative refund for a transaction' })
  async adminRefund(
    @Param('reference') reference: string,
    @Body() dto: RefundRequestDto,
    @CurrentUser() user: { id: string },
  ) {
    const tx = await this.prisma.paymentTransaction.findUnique({
      where: { transactionReference: reference },
    });
    if (!tx) throw new NotFoundException(`Transaction not found: ${reference}`);
    return this.refundService.processRefund(tx.organisationId, reference, dto, user.id);
  }

  @Post('refunds/:refundId/approve')
  @Permissions(PermissionCode.PAYMENTS_REFUND_APPROVE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve a pending refund request' })
  async approveRefund(
    @Param('refundId') refundId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.refundService.approveRefund(refundId, user.id);
  }

  // --- GATEWAY CONFIGURATION ---

  @Get('gateways')
  @Permissions(PermissionCode.PAYMENTS_GATEWAY_MANAGE)
  @ApiOperation({ summary: 'List all payment gateway configurations' })
  async listGateways() {
    return this.gatewayConfigService.listConfigurations();
  }

  @Get('gateways/:provider')
  @Permissions(PermissionCode.PAYMENTS_GATEWAY_MANAGE)
  @ApiOperation({ summary: 'Get configuration for a specific gateway' })
  async getGateway(@Param('provider') provider: PaymentProviderType) {
    return this.gatewayConfigService.getConfiguration(provider);
  }

  @Put('gateways/:provider')
  @Permissions(PermissionCode.PAYMENTS_GATEWAY_MANAGE)
  @ApiOperation({ summary: 'Update gateway configuration settings' })
  async updateGateway(
    @Param('provider') provider: PaymentProviderType,
    @Body() dto: UpdateGatewayConfigDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.gatewayConfigService.updateConfiguration(provider, dto, { userId: user.id });
  }

  @Post('gateways/:provider/test')
  @Permissions(PermissionCode.PAYMENTS_GATEWAY_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Test connectivity and health of a payment gateway' })
  async testGateway(@Param('provider') provider: PaymentProviderType) {
    return this.gatewayConfigService.testGatewayConnectivity(provider);
  }

  // --- RECONCILIATION ENGINE ---

  @Post('reconciliation/run')
  @Permissions(PermissionCode.PAYMENTS_RECONCILIATION_EXECUTE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Run automated payment reconciliation audit' })
  async runReconciliation(
    @Body() dto: RunReconciliationDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.reconciliationService.runReconciliation(dto, user.id);
  }

  @Get('reconciliation/batches')
  @Permissions(PermissionCode.PAYMENTS_RECONCILIATION_READ)
  @ApiOperation({ summary: 'List all reconciliation batches' })
  async listBatches(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.reconciliationService.listBatches(
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
    );
  }

  @Get('reconciliation/batches/:batchId')
  @Permissions(PermissionCode.PAYMENTS_RECONCILIATION_READ)
  @ApiOperation({ summary: 'Get reconciliation batch details and discrepancies' })
  async getBatchDetails(@Param('batchId') batchId: string) {
    return this.reconciliationService.getBatchDetails(batchId);
  }

  @Post('reconciliation/exceptions/:exceptionId/resolve')
  @Permissions(PermissionCode.PAYMENTS_RECONCILIATION_EXECUTE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resolve a reconciliation discrepancy/exception' })
  async resolveException(
    @Param('exceptionId') exceptionId: string,
    @Body() dto: ResolveReconciliationExceptionDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.reconciliationService.resolveException(exceptionId, dto, user.id);
  }

  // --- WEBHOOK MONITORING & CRASH RECOVERY ---

  @Get('webhooks')
  @Permissions(PermissionCode.PAYMENTS_WEBHOOKS_READ)
  @ApiOperation({ summary: 'List received webhook events for audit and monitoring' })
  async listWebhooks(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
    @Query('provider') provider?: string,
  ) {
    return this.webhookService.listWebhookEvents(
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
      status,
      provider,
    );
  }

  @Post('webhooks/recover')
  @Permissions(PermissionCode.PAYMENTS_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Trigger automated recovery scan for unprocessed webhook events' })
  async triggerWebhookRecovery(@Query('limit') limit?: number) {
    return this.webhookService.recoverUnprocessedWebhooks(limit ? Number(limit) : 50);
  }

  @Post('fulfillments/recover')
  @Permissions(PermissionCode.PAYMENTS_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Trigger automated recovery scan for unfulfilled or interrupted payment fulfillments' })
  async triggerFulfillmentRecovery(@Query('limit') limit?: number) {
    return this.fulfillmentService.recoverUnfulfilledPayments(limit ? Number(limit) : 50);
  }
}
