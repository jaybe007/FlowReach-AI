import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { OnboardingStatus } from '@flowreach/shared';
import {
  UpdateOnboardingDto,
  QueryOnboardingsDto,
} from '../dto/sales.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class SalesOnboardingService {
  private readonly logger = new Logger(SalesOnboardingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * List customer onboarding records
   */
  async getOnboardings(organisationId: string, query: QueryOnboardingsDto) {
    const where: Prisma.SalesOnboardingRecordWhereInput = { organisationId };

    if (query.status) where.status = query.status;
    if (query.assignedAccountManagerId) where.assignedAccountManagerId = query.assignedAccountManagerId;
    if (query.search) {
      where.OR = [
        { opportunity: { name: { contains: query.search, mode: 'insensitive' } } },
        { lead: { businessName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.salesOnboardingRecord.findMany({
        where,
        include: {
          opportunity: { select: { id: true, name: true } },
          lead: { select: { id: true, businessName: true, businessPhone: true, businessEmail: true } },
          assignedAccountManager: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.salesOnboardingRecord.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get Onboarding Record by ID
   */
  async getOnboardingById(organisationId: string, id: string) {
    const record = await this.prisma.salesOnboardingRecord.findFirst({
      where: { id, organisationId },
      include: {
        opportunity: {
          include: {
            pipeline: true,
            stage: true,
            quotations: { where: { status: 'accepted' } },
            proposals: { where: { status: 'accepted' } },
          },
        },
        lead: {
          include: {
            contacts: true,
          },
        },
        contract: true,
        assignedAccountManager: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    if (!record) {
      throw new NotFoundException(`Onboarding record ${id} not found`);
    }

    return record;
  }

  /**
   * Update Onboarding Record
   */
  async updateOnboarding(
    organisationId: string,
    userId: string,
    id: string,
    dto: UpdateOnboardingDto,
  ) {
    await this.getOnboardingById(organisationId, id);

    const data: Prisma.SalesOnboardingRecordUpdateInput = {};
    if (dto.status) data.status = dto.status;
    if (dto.assignedAccountManagerId) {
      data.assignedAccountManager = { connect: { id: dto.assignedAccountManagerId } };
    }
    if (dto.deliverables !== undefined) data.deliverables = dto.deliverables as any;
    if (dto.paymentMilestones !== undefined) data.paymentMilestones = dto.paymentMilestones as any;
    if (dto.specialRequirements !== undefined) data.specialRequirements = dto.specialRequirements;
    if (dto.kickoffDate) data.kickoffDate = new Date(dto.kickoffDate);
    if (dto.targetCompletionDate) data.targetCompletionDate = new Date(dto.targetCompletionDate);

    return this.prisma.salesOnboardingRecord.update({
      where: { id },
      data,
      include: {
        opportunity: true,
        assignedAccountManager: true,
      },
    });
  }

  /**
   * Complete Onboarding Handover
   */
  async completeOnboarding(organisationId: string, id: string) {
    const record = await this.getOnboardingById(organisationId, id);

    const updated = await this.prisma.salesOnboardingRecord.update({
      where: { id },
      data: {
        status: OnboardingStatus.HANDOVER_COMPLETED,
        completedAt: new Date(),
      },
    });

    // Update opportunity onboarding status
    await this.prisma.salesOpportunity.update({
      where: { id: record.opportunityId },
      data: { onboardingStatus: OnboardingStatus.HANDOVER_COMPLETED },
    });

    return updated;
  }
}
