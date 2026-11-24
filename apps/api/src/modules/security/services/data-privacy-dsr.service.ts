import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateDataSubjectRequestDto,
  UpdateDataSubjectRequestDto,
  QueryDataSubjectRequestsDto,
} from '../dto/security.dto';
import { DsrStatus, DsrType, SecuritySeverity } from '@flowreach/shared';

@Injectable()
export class DataPrivacyDsrService {
  private readonly logger = new Logger(DataPrivacyDsrService.name);
  private readonly STATUTORY_DAYS = 30; // GDPR / NDPA 30-day response statutory requirement

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Submits a formal Data Subject Request (DSR)
   */
  async createRequest(dto: CreateDataSubjectRequestDto, defaultOrgId?: string) {
    const email = dto.subjectEmail.toLowerCase().trim();
    const now = new Date();
    const dueAt = new Date(now.getTime() + this.STATUTORY_DAYS * 24 * 60 * 60 * 1000);

    const dsr = await this.prisma.securityDataSubjectRequest.create({
      data: {
        organisationId: dto.organisationId || defaultOrgId || null,
        requesterEmail: email,
        requestType: dto.requestType,
        status: DsrStatus.PENDING,
        regulation: 'GDPR_NDPA',
        details: (dto.notes ? { notes: dto.notes } : {}) as any,
        dueAt,
      },
    });

    // Record security event
    await this.prisma.securityEvent.create({
      data: {
        organisationId: dsr.organisationId,
        eventType: 'PRIVACY_DSR_CREATED',
        severity: SecuritySeverity.LOW,
        details: {
          dsrId: dsr.id,
          requestType: dsr.requestType,
          requesterEmail: email,
          dueAt: dueAt.toISOString(),
        },
      },
    });

    this.logger.log(`DSR #${dsr.id} created: [${dsr.requestType}] for ${email}`);
    return dsr;
  }

  /**
   * Queries paginated DSR requests
   */
  async queryRequests(
    query: QueryDataSubjectRequestsDto,
    organisationId?: string,
    isSuperAdmin: boolean = false,
  ) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 25));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (!isSuperAdmin) {
      if (!organisationId) {
        return { data: [], total: 0, page, limit, totalPages: 0 };
      }
      where.organisationId = organisationId;
    } else if (organisationId) {
      where.organisationId = organisationId;
    }

    if (query.status) where.status = query.status;
    if (query.requestType) where.requestType = query.requestType;
    if (query.subjectEmail) {
      where.requesterEmail = { contains: query.subjectEmail.toLowerCase().trim(), mode: 'insensitive' };
    }

    const [requests, total] = await Promise.all([
      this.prisma.securityDataSubjectRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.securityDataSubjectRequest.count({ where }),
    ]);

    return {
      data: requests,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Retrieves single DSR request
   */
  async getRequestById(id: string, organisationId?: string, isSuperAdmin: boolean = false) {
    const request = await this.prisma.securityDataSubjectRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new NotFoundException(`Data Subject Request #${id} not found`);
    }

    if (!isSuperAdmin && organisationId && request.organisationId !== organisationId) {
      throw new NotFoundException(`Data Subject Request #${id} not found`);
    }

    return request;
  }

  /**
   * Updates DSR processing status and notes
   */
  async updateRequestStatus(
    id: string,
    dto: UpdateDataSubjectRequestDto,
    organisationId?: string,
    isSuperAdmin: boolean = false,
  ) {
    const existing = await this.getRequestById(id, organisationId, isSuperAdmin);

    const isCompleted = dto.status === DsrStatus.COMPLETED;
    const completedAt = isCompleted ? new Date() : existing.completedAt;

    const existingDetails = (existing.details as any) || {};
    const updatedDetails = {
      ...existingDetails,
      notes: dto.notes !== undefined ? dto.notes : existingDetails.notes,
      exportDataUrl: dto.exportDataUrl !== undefined ? dto.exportDataUrl : existingDetails.exportDataUrl,
    };

    const updated = await this.prisma.securityDataSubjectRequest.update({
      where: { id: existing.id },
      data: {
        status: dto.status,
        details: updatedDetails,
        completedAt,
      },
    });

    this.logger.log(`DSR #${id} status updated to ${dto.status}`);
    return updated;
  }

  /**
   * Aggregates subject personal data across the multi-tenant database for GDPR/NDPA Export/Access
   */
  async executeDataExport(id: string, organisationId?: string, isSuperAdmin: boolean = false) {
    const dsr = await this.getRequestById(id, organisationId, isSuperAdmin);

    // Look for user
    const user = await this.prisma.user.findUnique({
      where: { email: dsr.requesterEmail },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });

    // Look for contact in CRM
    const contact = await this.prisma.lead.findFirst({
      where: { businessEmail: dsr.requesterEmail },
      select: {
        id: true,
        businessName: true,
        contactName: true,
        businessEmail: true,
        businessPhone: true,
        industry: true,
        city: true,
        status: true,
        createdAt: true,
      },
    });

    const exportBundle = {
      exportMetadata: {
        dsrId: dsr.id,
        generatedAt: new Date().toISOString(),
        requesterEmail: dsr.requesterEmail,
        regulation: 'GDPR / NDPA Data Portability & Access Request',
      },
      userProfile: user || null,
      crmContact: contact || null,
      dataRetentionPolicy: 'Active data stored according to enterprise retention guidelines.',
    };

    // Update DSR status
    await this.prisma.securityDataSubjectRequest.update({
      where: { id: dsr.id },
      data: {
        status: DsrStatus.COMPLETED,
        completedAt: new Date(),
        details: {
          ...((dsr.details as any) || {}),
          resolution: `Data bundle prepared successfully. Contains ${user ? '1 User Profile' : '0 User Profile'} and ${contact ? '1 CRM Record' : '0 CRM Record'}.`,
        },
      },
    });

    return exportBundle;
  }

  /**
   * Executes data erasure / anonymization under the "Right to be Forgotten"
   */
  async executeDataErasure(id: string, organisationId?: string, isSuperAdmin: boolean = false) {
    const dsr = await this.getRequestById(id, organisationId, isSuperAdmin);

    let anonymizedCount = 0;

    // 1. Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { email: dsr.requesterEmail },
    });

    if (user) {
      // Anonymize user details (preserve foreign key integrity while erasing PII)
      const anonymousId = `erased-${user.id.substring(0, 8)}@deleted.flowreach.ai`;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          email: anonymousId,
          firstName: 'Anonymized',
          lastName: 'Subject',
          phone: null,
          isActive: false,
          mfaSecret: null,
          mfaRecoveryCodes: [],
        },
      });
      anonymizedCount++;
    }

    // 2. Anonymize CRM lead records if any
    const leadUpdate = await this.prisma.lead.updateMany({
      where: { businessEmail: dsr.requesterEmail },
      data: {
        businessEmail: null,
        businessPhone: null,
        contactName: 'Anonymized Contact',
      },
    });

    anonymizedCount += leadUpdate.count;

    await this.prisma.securityDataSubjectRequest.update({
      where: { id: dsr.id },
      data: {
        status: DsrStatus.COMPLETED,
        completedAt: new Date(),
        details: {
          ...((dsr.details as any) || {}),
          resolution: `Erasure completed. Anonymized ${anonymizedCount} records matching email.`,
        },
      },
    });

    this.logger.warn(`Data erasure completed for ${dsr.requesterEmail}: ${anonymizedCount} records sanitized.`);
    return { success: true, anonymizedCount, subjectEmail: dsr.requesterEmail };
  }
}
