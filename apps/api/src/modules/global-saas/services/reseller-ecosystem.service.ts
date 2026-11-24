import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class ResellerEcosystemService {
  private readonly logger = new Logger(ResellerEcosystemService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Submit an application to become a FlowReach AI reseller
   */
  async submitApplication(applicationData: {
    companyName: string;
    applicantName: string;
    applicantEmail: string;
    applicantPhone?: string;
    websiteUrl?: string;
    countryCode: string;
    category: string;
    annualExpectedDeals?: number;
    businessProposal: string;
  }) {
    const application = await this.prisma.resellerApplication.create({
      data: {
        companyName: applicationData.companyName,
        applicantName: applicationData.applicantName,
        applicantEmail: applicationData.applicantEmail,
        applicantPhone: applicationData.applicantPhone,
        websiteUrl: applicationData.websiteUrl,
        countryCode: applicationData.countryCode,
        category: applicationData.category,
        annualExpectedDeals: applicationData.annualExpectedDeals || 10,
        businessProposal: applicationData.businessProposal,
        status: 'submitted',
      },
    });

    this.logger.log(`Received Reseller Application from '${applicationData.companyName}' (${applicationData.applicantEmail})`);
    return application;
  }

  /**
   * Review, approve or reject a reseller application
   */
  async reviewApplication(
    applicationId: string,
    reviewedByUserId: string,
    status: 'approved' | 'rejected',
    reviewNotes?: string,
  ) {
    const application = await this.prisma.resellerApplication.findUnique({
      where: { id: applicationId },
    });
    if (!application) {
      throw new NotFoundException(`Application '${applicationId}' not found`);
    }

    const updated = await this.prisma.resellerApplication.update({
      where: { id: applicationId },
      data: {
        status,
        reviewedByUserId,
        reviewNotes,
        reviewedAt: new Date(),
      },
    });

    this.logger.log(`Application '${applicationId}' reviewed by '${reviewedByUserId}': ${status}`);
    return updated;
  }

  /**
   * Register or initialize an accredited Reseller Account
   */
  async registerResellerAccount(
    organisationId: string,
    partnerCategory: string = 'referral',
    partnerTier: string = 'bronze',
    commissionRate: number = 20.0,
    referralCode?: string,
  ) {
    const existing = await this.prisma.resellerAccount.findUnique({
      where: { organisationId },
    });
    if (existing) {
      return existing;
    }

    const code = referralCode || `REF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const account = await this.prisma.resellerAccount.create({
      data: {
        organisationId,
        partnerCategory,
        partnerTier,
        defaultCommissionRate: new Prisma.Decimal(commissionRate),
        referralCode: code,
        status: 'active',
        totalEarned: new Prisma.Decimal(0.0),
        totalPaid: new Prisma.Decimal(0.0),
      },
    });

    this.logger.log(`Registered Reseller Account '${account.id}' for Org '${organisationId}' with code '${code}'`);
    return account;
  }

  /**
   * Assign a customer sub-tenant to a reseller for commission attribution
   */
  async assignCustomerToReseller(
    resellerAccountId: string,
    customerOrgId: string,
    attributionType: string = 'referral_link',
    customRate?: number,
  ) {
    const reseller = await this.prisma.resellerAccount.findUnique({
      where: { id: resellerAccountId },
    });
    if (!reseller) {
      throw new NotFoundException(`Reseller Account '${resellerAccountId}' not found`);
    }

    const existingAssignment = await this.prisma.resellerCustomerAssignment.findUnique({
      where: { customerOrgId },
    });
    if (existingAssignment) {
      throw new BadRequestException(`Customer '${customerOrgId}' is already assigned to a reseller`);
    }

    const assignment = await this.prisma.resellerCustomerAssignment.create({
      data: {
        resellerAccountId,
        customerOrgId,
        attributionType,
        customCommissionRate: customRate ? new Prisma.Decimal(customRate) : null,
        isActive: true,
      },
    });

    this.logger.log(`Assigned Customer '${customerOrgId}' to Reseller '${resellerAccountId}'`);
    return assignment;
  }

  /**
   * Calculate and record commission from a verified customer payment
   * Strict Rule: Never compute commission on failed or zero payments
   */
  async calculateCommission(
    customerOrgId: string,
    sourceAmount: number,
    sourceCurrency: string,
    invoiceId?: string,
    paymentId?: string,
  ) {
    if (sourceAmount <= 0) {
      return null;
    }

    const assignment = await this.prisma.resellerCustomerAssignment.findUnique({
      where: { customerOrgId },
      include: { resellerAccount: true },
    });

    if (!assignment || !assignment.isActive) {
      return null; // Not referred or inactive attribution
    }

    const rate = assignment.customCommissionRate
      ? Number(assignment.customCommissionRate)
      : Number(assignment.resellerAccount.defaultCommissionRate);

    const commissionAmount = (sourceAmount * rate) / 100.0;

    const commission = await this.prisma.resellerCommission.create({
      data: {
        resellerAccountId: assignment.resellerAccountId,
        customerOrgId,
        invoiceId,
        paymentId,
        sourceAmount: new Prisma.Decimal(sourceAmount),
        sourceCurrency,
        commissionRate: new Prisma.Decimal(rate),
        commissionAmount: new Prisma.Decimal(commissionAmount),
        status: 'approved',
      },
    });

    // Update reseller totalEarned balance
    await this.prisma.resellerAccount.update({
      where: { id: assignment.resellerAccountId },
      data: {
        totalEarned: { increment: new Prisma.Decimal(commissionAmount) },
      },
    });

    this.logger.log(
      `Recorded Reseller Commission: $${commissionAmount} (${rate}%) for Reseller '${assignment.resellerAccountId}' from Customer '${customerOrgId}'`,
    );
    return commission;
  }

  /**
   * Reverse an existing commission on refund or chargeback
   */
  async reverseCommission(commissionId: string, reason: string) {
    const commission = await this.prisma.resellerCommission.findUnique({
      where: { id: commissionId },
    });
    if (!commission) {
      throw new NotFoundException(`Commission '${commissionId}' not found`);
    }

    if (commission.status === 'reversed') {
      return commission;
    }

    const updated = await this.prisma.resellerCommission.update({
      where: { id: commissionId },
      data: {
        status: 'reversed',
        reversalReason: reason,
      },
    });

    // Deduct from totalEarned
    await this.prisma.resellerAccount.update({
      where: { id: commission.resellerAccountId },
      data: {
        totalEarned: { decrement: commission.commissionAmount },
      },
    });

    this.logger.warn(`Reversed Commission '${commissionId}' for Reseller '${commission.resellerAccountId}'. Reason: ${reason}`);
    return updated;
  }

  /**
   * Create a payout batch disbursement for eligible commissions
   */
  async createPayoutBatch(resellerAccountId: string, payoutMethod: string, paymentReference?: string) {
    const pendingCommissions = await this.prisma.resellerCommission.findMany({
      where: {
        resellerAccountId,
        status: 'approved',
        payoutId: null,
      },
    });

    if (pendingCommissions.length === 0) {
      throw new BadRequestException('No approved commissions available for payout');
    }

    const totalAmount = pendingCommissions.reduce((sum, c) => sum + Number(c.commissionAmount), 0);
    const payoutRef = `PAYOUT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const payout = await this.prisma.resellerPayout.create({
      data: {
        resellerAccountId,
        payoutRef,
        totalAmount: new Prisma.Decimal(totalAmount),
        currency: 'USD',
        payoutMethod,
        paymentReference,
        status: 'completed',
        disbursedAt: new Date(),
      },
    });

    // Mark commissions as paid and link to payout
    await this.prisma.resellerCommission.updateMany({
      where: {
        id: { in: pendingCommissions.map(c => c.id) },
      },
      data: {
        status: 'paid',
        payoutId: payout.id,
      },
    });

    // Update totalPaid in reseller account
    await this.prisma.resellerAccount.update({
      where: { id: resellerAccountId },
      data: {
        totalPaid: { increment: new Prisma.Decimal(totalAmount) },
      },
    });

    this.logger.log(`Disbursed Payout '${payoutRef}' for Reseller '${resellerAccountId}': $${totalAmount}`);
    return payout;
  }

  /**
   * Get reseller performance and summary stats
   */
  async getResellerPerformance(resellerAccountId: string) {
    const reseller = await this.prisma.resellerAccount.findUnique({
      where: { id: resellerAccountId },
      include: {
        customerAssignments: true,
        commissions: { take: 10, orderBy: { earnedAt: 'desc' } },
        payouts: { take: 5, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!reseller) {
      throw new NotFoundException(`Reseller Account '${resellerAccountId}' not found`);
    }
    return reseller;
  }
}
