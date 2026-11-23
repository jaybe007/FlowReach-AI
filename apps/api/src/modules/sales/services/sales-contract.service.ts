import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ContractStatus } from '@flowreach/shared';
import {
  CreateContractDto,
  UpdateContractDto,
  QueryContractsDto,
} from '../dto/sales.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class SalesContractService {
  private readonly logger = new Logger(SalesContractService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new sales contract
   */
  async createContract(
    organisationId: string,
    responsibleUserId: string,
    dto: CreateContractDto,
  ) {
    const opp = await this.prisma.salesOpportunity.findFirst({
      where: { id: dto.opportunityId, organisationId },
      include: { lead: true },
    });

    if (!opp) {
      throw new NotFoundException(`Opportunity ${dto.opportunityId} not found`);
    }

    const count = await this.prisma.salesContract.count({ where: { organisationId } });
    const contractNumber = `CTR-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    return this.prisma.salesContract.create({
      data: {
        organisationId,
        opportunityId: dto.opportunityId,
        proposalId: dto.proposalId || null,
        contractNumber,
        contractType: dto.contractType || 'service_agreement',
        status: ContractStatus.DRAFT,
        contractValue: new Prisma.Decimal(dto.contractValue || opp.estimatedValue || 0),
        currency: dto.currency || opp.currency || 'USD',
        startDate: dto.startDate ? new Date(dto.startDate) : new Date(),
        endDate: dto.endDate ? new Date(dto.endDate) : new Date(Date.now() + 365 * 24 * 3600 * 1000), // 1 Year Default
        renewalDate: dto.renewalDate ? new Date(dto.renewalDate) : null,
        paymentTerms: dto.paymentTerms || '30_days_net',
        signProvider: dto.signProvider || 'flowreach_internal',
        responsibleUserId,
      },
      include: {
        opportunity: true,
        responsibleUser: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
  }

  /**
   * List contracts
   */
  async getContracts(organisationId: string, query: QueryContractsDto) {
    const where: Prisma.SalesContractWhereInput = { organisationId };

    if (query.opportunityId) where.opportunityId = query.opportunityId;
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { contractNumber: { contains: query.search, mode: 'insensitive' } },
        { opportunity: { name: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.salesContract.findMany({
        where,
        include: {
          opportunity: { select: { id: true, name: true, lead: { select: { id: true, businessName: true } } } },
          proposal: { select: { id: true, proposalNumber: true } },
          responsibleUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.salesContract.count({ where }),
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
   * Get contract by ID
   */
  async getContractById(organisationId: string, contractId: string) {
    const contract = await this.prisma.salesContract.findFirst({
      where: { id: contractId, organisationId },
      include: {
        opportunity: {
          include: {
            lead: true,
            stage: true,
          },
        },
        proposal: true,
        responsibleUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        onboardingRecord: true,
      },
    });

    if (!contract) {
      throw new NotFoundException(`Contract ${contractId} not found`);
    }

    return contract;
  }

  /**
   * Update Contract
   */
  async updateContract(
    organisationId: string,
    userId: string,
    contractId: string,
    dto: UpdateContractDto,
  ) {
    await this.getContractById(organisationId, contractId);

    const data: Prisma.SalesContractUpdateInput = {};
    if (dto.contractType) data.contractType = dto.contractType;
    if (dto.status) data.status = dto.status;
    if (dto.contractValue !== undefined) data.contractValue = new Prisma.Decimal(dto.contractValue);
    if (dto.currency) data.currency = dto.currency;
    if (dto.startDate) data.startDate = new Date(dto.startDate);
    if (dto.endDate) data.endDate = new Date(dto.endDate);
    if (dto.renewalDate) data.renewalDate = new Date(dto.renewalDate);
    if (dto.paymentTerms) data.paymentTerms = dto.paymentTerms;
    if (dto.signProvider) data.signProvider = dto.signProvider;
    if (dto.responsibleUserId) data.responsibleUser = { connect: { id: dto.responsibleUserId } };

    return this.prisma.salesContract.update({
      where: { id: contractId },
      data,
    });
  }

  /**
   * Mark Contract as Signed and Active
   */
  async signContract(organisationId: string, contractId: string) {
    const contract = await this.getContractById(organisationId, contractId);

    return this.prisma.salesContract.update({
      where: { id: contractId },
      data: {
        status: ContractStatus.SIGNED,
        signedAt: new Date(),
      },
    });
  }
}
