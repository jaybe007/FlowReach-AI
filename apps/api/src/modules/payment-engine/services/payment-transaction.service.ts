// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT TRANSACTION SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { Prisma } from '@prisma/client';
import * as crypto from 'crypto';
import {
  PAYMENT_TRANSACTION_STATUS,
  VALID_PAYMENT_TRANSITIONS,
  PaymentTransactionStatusType,
  PaymentProviderType,
  PaymentPurposeType,
  CURRENCY_METADATA,
  SupportedCurrency,
  toMinorUnits,
  toDecimalUnits,
} from '@flowreach/shared';

export interface CreateTransactionParams {
  organisationId: string;
  customerId?: string;
  subscriptionId?: string;
  planId?: string;
  productCode?: string;
  provider: PaymentProviderType;
  currency: SupportedCurrency;
  amountDecimal: number;
  paymentPurpose: PaymentPurposeType;
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  idempotencyKey?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class PaymentTransactionService {
  private readonly logger = new Logger(PaymentTransactionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Generates a collision-resistant internal payment reference.
   */
  public generateTransactionReference(): string {
    const timestamp = Date.now();
    const entropy = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `TXN_FR_${timestamp}_${entropy}`;
  }

  /**
   * Calculates exact integer minor units from decimal amount based on ISO currency metadata.
   */
  public calculateMinorUnits(currency: SupportedCurrency | string, amountDecimal: number): bigint {
    return toMinorUnits(amountDecimal, currency);
  }

  /**
   * Creates an internal payment transaction record with strict idempotency.
   */
  async createTransaction(
    paramsOrOrgId: CreateTransactionParams | string,
    userIdOrDto?: any,
    providerOrUndefined?: any,
    dtoOrUndefined?: any,
  ) {
    let params: CreateTransactionParams;
    let userId: string | undefined;

    if (typeof paramsOrOrgId === 'string') {
      const organisationId = paramsOrOrgId;
      userId = typeof userIdOrDto === 'string' ? userIdOrDto : undefined;
      const provider = providerOrUndefined as PaymentProviderType;
      const dto = (dtoOrUndefined || userIdOrDto) as any;

      // Determine amount using exact minor units
      let amountDecimal = dto.amountDecimal || 0;
      if (!amountDecimal && dto.amountMinor !== undefined && dto.amountMinor !== null) {
        amountDecimal = toDecimalUnits(dto.amountMinor, dto.currency);
      }
      if (amountDecimal <= 0) {
        amountDecimal = 100; // default for initialization checkout if plan not loaded
      }

      params = {
        organisationId,
        customerId: userId,
        subscriptionId: dto.subscriptionId,
        planId: dto.planId,
        productCode: dto.productCode,
        provider,
        currency: dto.currency,
        amountDecimal,
        paymentPurpose: dto.paymentPurpose,
        customerEmail: dto.customerEmail || 'customer@flowreach.ai',
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        idempotencyKey: dto.idempotencyKey,
        metadata: dto.metadata,
      };
    } else {
      params = paramsOrOrgId;
      userId = userIdOrDto?.userId;
    }

    // 1. Idempotency Check
    const idempotencyKey =
      params.idempotencyKey ||
      `idem_${params.organisationId}_${params.paymentPurpose}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    const existingTx = await this.prisma.paymentTransaction.findUnique({
      where: { idempotencyKey },
    });

    if (existingTx) {
      this.logger.log(`Idempotency hit for transaction key ${idempotencyKey}`);
      return existingTx;
    }

    const transactionReference = this.generateTransactionReference();
    const amountMinorUnits = this.calculateMinorUnits(params.currency, params.amountDecimal);

    const transaction = await this.prisma.paymentTransaction.create({
      data: {
        transactionReference,
        organisationId: params.organisationId,
        customerId: params.customerId,
        subscriptionId: params.subscriptionId,
        planId: params.planId,
        productCode: params.productCode,
        provider: params.provider,
        idempotencyKey,
        currency: params.currency,
        amountDecimal: new Prisma.Decimal(params.amountDecimal),
        amountMinorUnits,
        paymentPurpose: params.paymentPurpose,
        status: PAYMENT_TRANSACTION_STATUS.CREATED,
        customerEmail: params.customerEmail,
        customerName: params.customerName,
        customerPhone: params.customerPhone,
        metadata: params.metadata || {},
      },
    });

    await this.auditService.log({
      action: 'payment.initialized',
      resource: 'PaymentTransaction',
      resourceId: transaction.id,
      organisationId: params.organisationId,
      userId: params.customerId,
      details: {
        transactionReference,
        provider: params.provider,
        amountDecimal: params.amountDecimal,
        currency: params.currency,
        paymentPurpose: params.paymentPurpose,
      },
    });

    return transaction;
  }

  /**
   * Updates transaction authorization parameters from provider response.
   */
  async markInitialized(
    transactionId: string,
    data: {
      providerReference?: string;
      authorizationUrl?: string;
      accessCode?: string;
      clientSecret?: string;
      gatewayResponse?: Record<string, any>;
    },
  ) {
    return this.prisma.paymentTransaction.update({
      where: { id: transactionId },
      data: {
        status: PAYMENT_TRANSACTION_STATUS.INITIALIZED,
        providerReference: data.providerReference,
        authorizationUrl: data.authorizationUrl,
        accessCode: data.accessCode,
        clientSecret: data.clientSecret,
        gatewayResponse: (data.gatewayResponse as any) || {},
      },
    });
  }

  /**
   * Transitions transaction to a new state with strict state machine validation.
   */
  async transitionStatus(
    transactionId: string,
    toStatus: PaymentTransactionStatusType,
    updateData?: {
      providerTransactionId?: string;
      paidAt?: Date;
      verifiedAt?: Date;
      verificationMethod?: string;
      verificationEvidence?: Record<string, any>;
      failureReason?: string;
      paymentMethodType?: string;
      paymentChannel?: string;
      gatewayResponse?: Record<string, any>;
    },
    context?: { userId?: string },
  ) {
    const tx = await this.prisma.paymentTransaction.findUnique({
      where: { id: transactionId },
    });
    if (!tx) throw new NotFoundException(`Transaction "${transactionId}" not found.`);

    const currentStatus = tx.status;
    const allowed = VALID_PAYMENT_TRANSITIONS[currentStatus] || [];

    if (currentStatus !== toStatus && !allowed.includes(toStatus)) {
      throw new BadRequestException(
        `Illegal payment transition: Cannot move from "${currentStatus}" to "${toStatus}". Allowed: [${allowed.join(', ')}]`,
      );
    }

    const data: any = {
      status: toStatus,
    };

    if (updateData?.providerTransactionId) data.providerTransactionId = updateData.providerTransactionId;
    if (updateData?.paidAt) data.paidAt = updateData.paidAt;
    if (updateData?.verifiedAt) data.verifiedAt = updateData.verifiedAt;
    if (updateData?.verificationMethod) data.verificationMethod = updateData.verificationMethod;
    if (updateData?.verificationEvidence) data.verificationEvidence = updateData.verificationEvidence;
    if (updateData?.failureReason) data.failureReason = updateData.failureReason;
    if (updateData?.paymentMethodType) data.paymentMethodType = updateData.paymentMethodType;
    if (updateData?.paymentChannel) data.paymentChannel = updateData.paymentChannel;
    if (updateData?.gatewayResponse) data.gatewayResponse = updateData.gatewayResponse;

    const updated = await this.prisma.paymentTransaction.update({
      where: { id: transactionId },
      data,
    });

    const auditAction =
      toStatus === PAYMENT_TRANSACTION_STATUS.SUCCEEDED
        ? 'payment.succeeded'
        : toStatus === PAYMENT_TRANSACTION_STATUS.FAILED
        ? 'payment.failed'
        : 'payment.verified';

    await this.auditService.log({
      action: auditAction as any,
      resource: 'PaymentTransaction',
      resourceId: tx.id,
      organisationId: tx.organisationId,
      userId: context?.userId,
      details: {
        fromStatus: currentStatus,
        toStatus,
        transactionReference: tx.transactionReference,
        provider: tx.provider,
        amount: Number(tx.amountDecimal),
        currency: tx.currency,
      },
    });

    return updated;
  }

  /**
   * Retrieves transaction by internal reference.
   */
  async getByReference(reference: string) {
    const tx = await this.prisma.paymentTransaction.findUnique({
      where: { transactionReference: reference },
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
        subscription: true,
        plan: true,
        refunds: true,
        fulfillments: true,
      },
    });
    if (!tx) throw new NotFoundException(`Transaction "${reference}" not found.`);
    return tx;
  }

  /**
   * Lists transactions for an organization or all organizations (admin).
   */
  async listTransactions(params: {
    organisationId?: string;
    status?: string;
    provider?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.max(1, Math.min(100, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.organisationId) where.organisationId = params.organisationId;
    if (params.status) where.status = params.status;
    if (params.provider) where.provider = params.provider;
    if (params.search) {
      where.OR = [
        { transactionReference: { contains: params.search, mode: 'insensitive' } },
        { customerEmail: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.paymentTransaction.findMany({
        where,
        include: {
          organisation: { select: { id: true, name: true, slug: true } },
          plan: { select: { id: true, name: true, code: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.paymentTransaction.count({ where }),
    ]);

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Computes overview summary metrics for payments.
   */
  async getOverviewMetrics() {
    const [total, succeeded, failed, refunded, volume] = await Promise.all([
      this.prisma.paymentTransaction.count(),
      this.prisma.paymentTransaction.count({ where: { status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED } }),
      this.prisma.paymentTransaction.count({ where: { status: PAYMENT_TRANSACTION_STATUS.FAILED } }),
      this.prisma.paymentTransaction.count({
        where: { status: { in: [PAYMENT_TRANSACTION_STATUS.REFUNDED, PAYMENT_TRANSACTION_STATUS.PARTIALLY_REFUNDED] } },
      }),
      this.prisma.paymentTransaction.aggregate({
        where: { status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED },
        _sum: { amountDecimal: true },
      }),
    ]);

    return {
      totalTransactions: total,
      successfulTransactions: succeeded,
      failedTransactions: failed,
      refundedTransactions: refunded,
      totalVolumeDecimal: Number(volume._sum.amountDecimal || 0),
    };
  }

  async listOrganisationTransactions(organisationId: string, page = 1, limit = 20, status?: string) {
    return this.listTransactions({ organisationId, page, limit, status });
  }

  async findTransactionByReference(reference: string, organisationId?: string) {
    const tx = await this.prisma.paymentTransaction.findUnique({
      where: { transactionReference: reference },
      include: {
        organisation: true,
        subscription: true,
        plan: true,
        refunds: true,
        fulfillments: true,
      },
    });
    if (!tx || (organisationId && tx.organisationId !== organisationId)) {
      throw new NotFoundException(`Transaction "${reference}" not found.`);
    }
    return tx;
  }

  async cancelTransaction(id: string, reason?: string, userId?: string) {
    return this.transitionStatus(id, PAYMENT_TRANSACTION_STATUS.CANCELLED, { failureReason: reason }, { userId });
  }

  async updateTransactionStatus(
    id: string,
    status: PaymentTransactionStatusType,
    data?: {
      providerReference?: string;
      checkoutUrl?: string;
      gatewayResponse?: Record<string, any>;
      failureReason?: string;
    },
  ) {
    return this.prisma.paymentTransaction.update({
      where: { id },
      data: {
        status,
        providerReference: data?.providerReference,
        authorizationUrl: data?.checkoutUrl,
        gatewayResponse: (data?.gatewayResponse as any) || {},
        failureReason: data?.failureReason,
      },
    });
  }
}
