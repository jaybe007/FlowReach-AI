import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateCustomerAccountDto,
  UpdateCustomerAccountDto,
  CreateCustomerContactDto,
  UpdateCustomerContactDto,
} from '../dto/customer-success.dto';
import { randomBytes } from 'crypto';

@Injectable()
export class Customer360Service {
  private readonly logger = new Logger(Customer360Service.name);

  constructor(private readonly prisma: PrismaService) {}

  private generateCustomerNumber(): string {
    return `CUST-${randomBytes(4).toString('hex').toUpperCase()}`;
  }

  async createCustomerAccount(
    organisationId: string,
    dto: CreateCustomerAccountDto,
  ) {
    const customerNumber = this.generateCustomerNumber();

    if (dto.leadId) {
      const lead = await this.prisma.lead.findFirst({
        where: { id: dto.leadId, organisationId },
      });
      if (!lead) {
        throw new NotFoundException(`Lead ${dto.leadId} not found in organisation`);
      }
    }

    const customer = await this.prisma.customerAccount.create({
      data: {
        organisationId,
        leadId: dto.leadId || null,
        customerNumber,
        companyName: dto.companyName,
        industry: dto.industry || null,
        website: dto.website || null,
        countryCode: dto.countryCode || 'NG',
        city: dto.city || null,
        customerStatus: 'onboarding',
        classification: dto.classification || 'standard',
        healthScore: 85,
        healthClassification: 'healthy',
        assignedAccountManagerId: dto.assignedAccountManagerId || null,
        assignedCsmId: dto.assignedCsmId || null,
        mrr: dto.mrr ?? 0,
        arr: dto.arr ?? (dto.mrr ? dto.mrr * 12 : 0),
        currency: dto.currency || 'USD',
        contractRenewalDate: dto.contractRenewalDate ? new Date(dto.contractRenewalDate) : null,
      },
      include: {
        contacts: true,
        accountManager: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        csm: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    this.logger.log(`Created customer account ${customer.customerNumber} (${customer.companyName})`);
    return customer;
  }

  async listCustomerAccounts(
    organisationId: string,
    params?: {
      search?: string;
      status?: string;
      healthClassification?: string;
      skip?: number;
      take?: number;
    },
  ) {
    const { search, status, healthClassification, skip = 0, take = 50 } = params || {};
    const where: any = { organisationId };

    if (status) where.customerStatus = status;
    if (healthClassification) where.healthClassification = healthClassification;
    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { customerNumber: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.customerAccount.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          contacts: true,
          accountManager: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          csm: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          _count: {
            select: {
              supportTickets: true,
              onboardingRecords: true,
              renewals: true,
            },
          },
        },
      }),
      this.prisma.customerAccount.count({ where }),
    ]);

    return { items, total, skip, take };
  }

  async getCustomerAccountById(organisationId: string, id: string) {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id, organisationId },
      include: {
        contacts: true,
        accountManager: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        csm: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        lead: true,
      },
    });

    if (!customer) {
      throw new NotFoundException(`Customer account ${id} not found`);
    }

    return customer;
  }

  async updateCustomerAccount(
    organisationId: string,
    id: string,
    dto: UpdateCustomerAccountDto,
  ) {
    await this.getCustomerAccountById(organisationId, id);

    const updated = await this.prisma.customerAccount.update({
      where: { id },
      data: {
        companyName: dto.companyName,
        industry: dto.industry,
        website: dto.website,
        countryCode: dto.countryCode,
        city: dto.city,
        customerStatus: dto.customerStatus,
        classification: dto.classification,
        assignedAccountManagerId: dto.assignedAccountManagerId,
        assignedCsmId: dto.assignedCsmId,
        mrr: dto.mrr,
        arr: dto.arr,
        contractRenewalDate: dto.contractRenewalDate ? new Date(dto.contractRenewalDate) : undefined,
      },
      include: {
        contacts: true,
        accountManager: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        csm: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    return updated;
  }

  async getCustomer360Overview(organisationId: string, id: string) {
    const customer = await this.getCustomerAccountById(organisationId, id);

    const [
      onboardingRecords,
      healthHistory,
      recentTickets,
      renewals,
      expansions,
      feedbackResponses,
      retentionAssessments,
    ] = await Promise.all([
      this.prisma.customerOnboardingRecord.findMany({
        where: { customerId: id },
        include: { tasks: { orderBy: { stageIndex: 'asc' } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.customerHealthHistory.findMany({
        where: { customerId: id },
        orderBy: { recordedAt: 'desc' },
        take: 10,
      }),
      this.prisma.customerSupportTicket.findMany({
        where: { customerId: id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { comments: { orderBy: { createdAt: 'desc' }, take: 1 } },
      }),
      this.prisma.customerRenewal.findMany({
        where: { customerId: id },
        orderBy: { renewalDate: 'asc' },
      }),
      this.prisma.customerExpansionOpportunity.findMany({
        where: { customerId: id },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.customerFeedbackResponse.findMany({
        where: { customerId: id },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.customerRetentionAssessment.findMany({
        where: { customerId: id },
        orderBy: { assessedAt: 'desc' },
        take: 5,
      }),
    ]);

    return {
      customer,
      onboarding: onboardingRecords[0] || null,
      health: {
        currentScore: customer.healthScore,
        classification: customer.healthClassification,
        history: healthHistory,
      },
      support: {
        recentTickets,
        openTicketsCount: recentTickets.filter((t) => t.status !== 'resolved' && t.status !== 'closed').length,
        criticalTicketsCount: recentTickets.filter((t) => t.priority === 'urgent' && t.status !== 'closed').length,
      },
      renewals,
      expansions,
      feedback: feedbackResponses,
      retention: retentionAssessments[0] || null,
    };
  }

  async addContact(
    organisationId: string,
    customerId: string,
    dto: CreateCustomerContactDto,
  ) {
    await this.getCustomerAccountById(organisationId, customerId);

    if (dto.isPrimary) {
      await this.prisma.customerContact.updateMany({
        where: { customerId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    const contact = await this.prisma.customerContact.create({
      data: {
        customerId,
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email.toLowerCase().trim(),
        phone: dto.phone || null,
        jobTitle: dto.jobTitle || null,
        isPrimary: dto.isPrimary ?? false,
        portalRole: dto.portalRole || 'viewer',
      },
    });

    return contact;
  }

  async updateContact(
    organisationId: string,
    customerId: string,
    contactId: string,
    dto: UpdateCustomerContactDto,
  ) {
    await this.getCustomerAccountById(organisationId, customerId);

    const contact = await this.prisma.customerContact.findFirst({
      where: { id: contactId, customerId },
    });

    if (!contact) {
      throw new NotFoundException(`Contact ${contactId} not found`);
    }

    if (dto.isPrimary) {
      await this.prisma.customerContact.updateMany({
        where: { customerId, isPrimary: true, id: { not: contactId } },
        data: { isPrimary: false },
      });
    }

    const updated = await this.prisma.customerContact.update({
      where: { id: contactId },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email ? dto.email.toLowerCase().trim() : undefined,
        phone: dto.phone,
        jobTitle: dto.jobTitle,
        isPrimary: dto.isPrimary,
        portalRole: dto.portalRole,
      },
    });

    return updated;
  }

  async deleteContact(
    organisationId: string,
    customerId: string,
    contactId: string,
  ) {
    await this.getCustomerAccountById(organisationId, customerId);

    const contact = await this.prisma.customerContact.findFirst({
      where: { id: contactId, customerId },
    });

    if (!contact) {
      throw new NotFoundException(`Contact ${contactId} not found`);
    }

    await this.prisma.customerContact.delete({
      where: { id: contactId },
    });

    return { message: 'Contact deleted successfully' };
  }
}
