import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import {
  PRIVACY_REQUEST_TYPE,
  PRIVACY_REQUEST_STATUS,
  COMMERCIAL_EVENT_NAMES,
} from '@flowreach/shared';
import { CreatePrivacyRequestDto } from '../dto/commercial-customer.dto';

@Injectable()
export class CommercialPrivacyService {
  private readonly logger = new Logger(CommercialPrivacyService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Registers a customer data export request (GDPR Article 20 / CCPA).
   */
  async requestDataExport(
    organisationId: string,
    userId: string,
    notes?: string,
  ) {
    const rawDownloadToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawDownloadToken).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const request = await this.prisma.customerPrivacyRequest.create({
      data: {
        organisationId,
        requestedByUserId: userId,
        requestType: PRIVACY_REQUEST_TYPE.DATA_EXPORT,
        status: PRIVACY_REQUEST_STATUS.COMPLETED, // Pre-staged for immediate retrieval
        legalHold: false,
        retentionExemptions: [],
        downloadUrl: `/api/v1/customer-data-requests/download/${rawDownloadToken}`,
        downloadTokenHash: tokenHash,
        downloadExpiresAt: expiresAt,
        processedAt: new Date(),
        auditNotes: notes || 'Standard customer data export requested via self-service portal',
      },
    });

    await this.auditService.log({
      organisationId,
      userId,
      action: 'organisation.updated' as any,
      resource: 'CustomerPrivacyRequest',
      resourceId: request.id,
      details: { requestType: request.requestType },
    });

    return {
      ...request,
      downloadToken: rawDownloadToken,
    };
  }

  /**
   * Registers a customer data erasure request (GDPR Article 17 Right to Erasure / CCPA).
   * Assesses legal holds and financial retention obligations (financial records are legally retained).
   */
  async requestDataErasure(
    organisationId: string,
    userId: string,
    notes?: string,
  ) {
    // 1. Check for active legal holds or ongoing financial disputes
    const assessment = await this.assessLegalHoldAndRetention(organisationId);

    const request = await this.prisma.customerPrivacyRequest.create({
      data: {
        organisationId,
        requestedByUserId: userId,
        requestType: PRIVACY_REQUEST_TYPE.DATA_ERASURE,
        status: assessment.hasLegalHold
          ? PRIVACY_REQUEST_STATUS.REJECTED
          : PRIVACY_REQUEST_STATUS.PROCESSING,
        legalHold: assessment.hasLegalHold,
        legalHoldReason: assessment.legalHoldReason || null,
        retentionExemptions: assessment.retainedFinancialRecords,
        processedAt: assessment.hasLegalHold ? new Date() : null,
        rejectionReason: assessment.hasLegalHold
          ? `Erasure blocked by active legal hold: ${assessment.legalHoldReason}`
          : null,
        auditNotes: notes || 'Account erasure request registered with statutory retention exemptions',
      },
    });

    await this.auditService.log({
      organisationId,
      userId,
      action: 'organisation.updated' as any,
      resource: 'CustomerPrivacyRequest',
      resourceId: request.id,
      details: {
        legalHold: assessment.hasLegalHold,
        retainedRecords: assessment.retainedFinancialRecords,
      },
    });

    return {
      request,
      assessment,
    };
  }

  /**
   * Evaluates statutory financial and regulatory retention requirements.
   * Ensures issued invoices, payments, and tax audit records are not deleted.
   */
  async assessLegalHoldAndRetention(organisationId: string) {
    // Count financial and contractual records that must be retained under commercial tax law
    const invoiceCount = await this.prisma.saasInvoice.count({
      where: { organisationId },
    });

    const paymentCount = await this.prisma.saasPayment.count({
      where: { organisationId },
    });

    const unpaidInvoices = await this.prisma.saasInvoice.count({
      where: { organisationId, status: { in: ['issued', 'past_due', 'unpaid'] } },
    });

    const hasLegalHold = unpaidInvoices > 0;
    const legalHoldReason = hasLegalHold
      ? `Organisation has ${unpaidInvoices} outstanding/unpaid financial invoice(s) subject to debt recovery.`
      : undefined;

    const retainedFinancialRecords: string[] = [];
    if (invoiceCount > 0) retainedFinancialRecords.push(`SaasInvoice (${invoiceCount} records)`);
    if (paymentCount > 0) retainedFinancialRecords.push(`SaasPayment (${paymentCount} records)`);
    retainedFinancialRecords.push('FinancialLedgerEntry (statutory tax compliance)');

    return {
      hasLegalHold,
      legalHoldReason,
      retainedFinancialRecords,
      eligibleForDeletion: [
        'MarketingCampaigns',
        'TelegramBots',
        'DiscoverySearches',
        'SalesLeads',
        'TemporaryTokens',
      ],
      eligibleForAnonymization: ['UserProfiles', 'AuditLogActorReferences'],
    };
  }

  /**
   * Generates the tenant-isolated export payload.
   */
  async generateExportPayload(organisationId: string) {
    const org = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
      include: {
        commercialProfile: true,
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    if (!org) {
      throw new NotFoundException(`Organisation '${organisationId}' not found.`);
    }

    const invoices = await this.prisma.saasInvoice.findMany({
      where: { organisationId },
      select: {
        id: true,
        invoiceNumber: true,
        status: true,
        totalAmount: true,
        currency: true,
        createdAt: true,
      },
    });

    const workflows = await this.prisma.enterpriseWorkflow.findMany({
      where: { organisationId },
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
      },
    });

    return {
      exportMetadata: {
        organisationId,
        exportedAt: new Date().toISOString(),
        tenantName: org.name,
        complianceStandard: 'GDPR_ARTICLE_20_DATA_PORTABILITY',
      },
      organisation: {
        id: org.id,
        name: org.name,
        slug: org.slug,
        countryCode: org.countryCode,
        currency: org.currency,
        status: org.status,
      },
      commercialProfile: org.commercialProfile,
      teamMembers: org.members.map((m) => ({
        memberId: m.id,
        userId: m.userId,
        email: m.user.email,
        name: `${m.user.firstName} ${m.user.lastName}`,
        status: m.status,
      })),
      invoices,
      workflows,
    };
  }

  /**
   * Downloads an export payload using a single-use or expiring token.
   */
  async downloadExport(token: string) {
    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

    const request = await this.prisma.customerPrivacyRequest.findFirst({
      where: {
        downloadTokenHash: tokenHash,
        status: PRIVACY_REQUEST_STATUS.COMPLETED,
      },
    });

    if (!request) {
      throw new NotFoundException('Invalid or expired export download token.');
    }

    if (request.downloadExpiresAt && new Date() > request.downloadExpiresAt) {
      throw new BadRequestException('Download link has expired. Please submit a new export request.');
    }

    return this.generateExportPayload(request.organisationId);
  }

  /**
   * Lists privacy requests for an organisation.
   */
  async listPrivacyRequests(organisationId: string) {
    return this.prisma.customerPrivacyRequest.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
