import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ApprovalService } from '../../approvals/services/approval.service';
import { DISCOUNT_THRESHOLDS } from '@flowreach/shared';
import { RequestDiscountApprovalDto } from '../dto/sales.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class SalesGovernanceService {
  private readonly logger = new Logger(SalesGovernanceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly approvalService: ApprovalService,
  ) {}

  /**
   * Submit a discount request for governance approval
   */
  async requestDiscount(
    organisationId: string,
    requestedById: string,
    dto: RequestDiscountApprovalDto,
  ) {
    const quotation = await this.prisma.salesQuotation.findFirst({
      where: { id: dto.quotationId, organisationId },
      include: { opportunity: true },
    });

    if (!quotation) {
      throw new NotFoundException(`Quotation ${dto.quotationId} not found`);
    }

    const discountPct = Number(dto.discountPercent);
    let riskLevel = 'category_b_low_risk';
    let approvalRole = 'Sales Manager';

    if (discountPct > DISCOUNT_THRESHOLDS.MAX_MANAGER_DISCOUNT_PERCENT) {
      riskLevel = 'category_c_high_impact';
      approvalRole = 'Managing Director';
    } else if (discountPct > DISCOUNT_THRESHOLDS.MAX_SALESPERSON_DISCOUNT_PERCENT) {
      riskLevel = 'category_c_high_impact';
      approvalRole = 'Sales Manager';
    }

    // 1. Create SalesDiscountRequest
    const discountRequest = await this.prisma.salesDiscountRequest.create({
      data: {
        organisationId,
        quotationId: dto.quotationId,
        originalPrice: quotation.subtotal,
        proposedPrice: new Prisma.Decimal(dto.proposedPrice),
        discountPercent: new Prisma.Decimal(dto.discountPercent),
        reason: dto.reason,
        status: 'pending',
        requestedById,
      },
      include: {
        quotation: true,
        requestedByUser: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    // 2. Delegate to Phase 5 ApprovalService for unified human approval inbox & Telegram alerts
    try {
      await this.approvalService.createApproval(organisationId, requestedById, {
        actionType: 'sales_discount_approval',
        riskCategory: riskLevel as any,
        targetEntity: 'sales_quotation',
        targetEntityId: quotation.id,
        proposedPayload: {
          quotationNumber: quotation.quotationNumber,
          dealName: quotation.opportunity.name,
          discountPercent: discountPct,
          originalPrice: Number(quotation.subtotal),
          proposedPrice: Number(dto.proposedPrice),
          requiredAuthority: approvalRole,
          reason: dto.reason,
          discountRequestId: discountRequest.id,
        },
      });
    } catch (err: any) {
      this.logger.warn(`Could not dispatch unified approval notification: ${err.message}`);
    }

    return discountRequest;
  }

  /**
   * Get pending discount requests
   */
  async getPendingDiscountRequests(organisationId: string) {
    return this.prisma.salesDiscountRequest.findMany({
      where: { organisationId, status: 'pending' },
      include: {
        quotation: {
          include: {
            opportunity: {
              select: { id: true, name: true, lead: { select: { id: true, businessName: true } } },
            },
          },
        },
        requestedByUser: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Review and decide on a discount request
   */
  async reviewDiscountRequest(
    organisationId: string,
    approvedById: string,
    requestId: string,
    approved: boolean,
    decisionNotes?: string,
  ) {
    const request = await this.prisma.salesDiscountRequest.findFirst({
      where: { id: requestId, organisationId },
      include: { quotation: true },
    });

    if (!request) {
      throw new NotFoundException(`Discount request ${requestId} not found`);
    }

    if (request.status !== 'pending') {
      throw new BadRequestException(`Discount request has already been ${request.status}`);
    }

    const newStatus = approved ? 'approved' : 'rejected';

    const updated = await this.prisma.salesDiscountRequest.update({
      where: { id: requestId },
      data: {
        status: newStatus,
        approvedById,
        decidedAt: new Date(),
        decisionNotes: decisionNotes || (approved ? 'Discount approved by sales management.' : 'Discount rejected due to margin limits.'),
      },
    });

    // If approved, update quotation status to approved and adjust grand total
    if (approved) {
      await this.prisma.salesQuotation.update({
        where: { id: request.quotationId },
        data: {
          status: 'approved',
          discountPercent: request.discountPercent,
          grandTotal: request.proposedPrice,
          approvedById,
          approvedAt: new Date(),
        },
      });

      // Also update opportunity estimated value
      await this.prisma.salesOpportunity.update({
        where: { id: request.quotation.opportunityId },
        data: { estimatedValue: request.proposedPrice },
      });
    } else {
      await this.prisma.salesQuotation.update({
        where: { id: request.quotationId },
        data: { status: 'rejected' },
      });
    }

    return updated;
  }
}
