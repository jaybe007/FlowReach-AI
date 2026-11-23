import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateRenewalDto,
  UpdateRenewalDto,
} from '../dto/customer-success.dto';
import { RENEWAL_REMINDER_DAYS } from '@flowreach/shared';

@Injectable()
export class CustomerRenewalService {
  private readonly logger = new Logger(CustomerRenewalService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createRenewal(organisationId: string, dto: CreateRenewalDto) {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id: dto.customerId, organisationId },
    });

    if (!customer) {
      throw new NotFoundException(`Customer ${dto.customerId} not found`);
    }

    const renewal = await this.prisma.customerRenewal.create({
      data: {
        organisationId,
        customerId: dto.customerId,
        renewalDate: new Date(dto.renewalDate),
        renewalAmount: dto.renewalAmount,
        currency: dto.currency || 'USD',
        renewalStatus: 'upcoming',
        remindersSent: [],
        assignedUserId: dto.assignedUserId || customer.assignedAccountManagerId || customer.assignedCsmId,
      },
    });

    this.logger.log(`Created renewal record for ${customer.companyName} on ${dto.renewalDate}`);
    return renewal;
  }

  async listRenewals(
    organisationId: string,
    params?: {
      customerId?: string;
      renewalStatus?: string;
      daysWithin?: number;
      skip?: number;
      take?: number;
    },
  ) {
    const { customerId, renewalStatus, daysWithin, skip = 0, take = 50 } = params || {};
    const where: any = { organisationId };

    if (customerId) where.customerId = customerId;
    if (renewalStatus) where.renewalStatus = renewalStatus;

    if (daysWithin) {
      const maxDate = new Date(Date.now() + daysWithin * 24 * 60 * 60 * 1000);
      where.renewalDate = { lte: maxDate };
    }

    const [items, total] = await Promise.all([
      this.prisma.customerRenewal.findMany({
        where,
        skip,
        take,
        orderBy: { renewalDate: 'asc' },
        include: {
          customer: {
            select: { id: true, companyName: true, customerNumber: true, healthScore: true },
          },
          assignedUser: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
      }),
      this.prisma.customerRenewal.count({ where }),
    ]);

    const enriched = items.map((item) => {
      const days = Math.ceil((new Date(item.renewalDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      return { ...item, daysToExpiration: days };
    });

    return { items: enriched, total, skip, take };
  }

  async updateRenewal(
    organisationId: string,
    id: string,
    dto: UpdateRenewalDto,
  ) {
    const renewal = await this.prisma.customerRenewal.findFirst({
      where: { id, organisationId },
    });

    if (!renewal) {
      throw new NotFoundException(`Renewal ${id} not found`);
    }

    const updated = await this.prisma.customerRenewal.update({
      where: { id },
      data: {
        renewalAmount: dto.renewalAmount,
        renewalStatus: dto.renewalStatus,
        assignedUserId: dto.assignedUserId,
      },
      include: {
        customer: true,
        assignedUser: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    return updated;
  }

  async convertToSalesOpportunity(
    organisationId: string,
    renewalId: string,
    userId: string,
  ) {
    const renewal = await this.prisma.customerRenewal.findFirst({
      where: { id: renewalId, organisationId },
      include: { customer: true },
    });

    if (!renewal) {
      throw new NotFoundException(`Renewal ${renewalId} not found`);
    }

    if (renewal.renewalOpportunityId) {
      throw new BadRequestException('Sales opportunity already created for this renewal');
    }

    let pipeline = await this.prisma.salesPipeline.findFirst({
      where: { organisationId, isDefault: true },
      include: { stages: { orderBy: { orderIndex: 'asc' } } },
    });

    if (!pipeline || pipeline.stages.length === 0) {
      pipeline = await this.prisma.salesPipeline.findFirst({
        where: { organisationId },
        include: { stages: { orderBy: { orderIndex: 'asc' } } },
      });
    }

    if (!pipeline || pipeline.stages.length === 0) {
      throw new BadRequestException('No active sales pipeline found for organisation');
    }

    const pipelineId = pipeline.id;
    const stageId = pipeline.stages[0].id;

    let leadId = renewal.customer.leadId;
    if (!leadId) {
      const lead = await this.prisma.lead.findFirst({
        where: { organisationId, businessName: renewal.customer.companyName },
      });
      if (lead) {
        leadId = lead.id;
      } else {
        const newLead = await this.prisma.lead.create({
          data: {
            organisationId,
            businessName: renewal.customer.companyName,
            title: `Account: ${renewal.customer.companyName}`,
            pipelineId,
            stageId,
            status: 'qualified',
            createdById: userId,
          },
        });
        leadId = newLead.id;
      }
      await this.prisma.customerAccount.update({
        where: { id: renewal.customerId },
        data: { leadId },
      });
    }

    const opportunity = await this.prisma.salesOpportunity.create({
      data: {
        organisationId,
        leadId: leadId!,
        pipelineId,
        stageId,
        name: `Contract Renewal: ${renewal.customer.companyName}`,
        description: `Renewal opportunity expiring on ${renewal.renewalDate.toISOString().split('T')[0]}`,
        estimatedValue: renewal.renewalAmount,
        currency: renewal.currency,
        status: 'open',
        priority: 'high',
        assignedUserId: renewal.assignedUserId || userId,
      },
    });

    await this.prisma.customerRenewal.update({
      where: { id: renewalId },
      data: {
        renewalOpportunityId: opportunity.id,
        renewalStatus: 'in_negotiation',
      },
    });

    this.logger.log(`Created renewal sales opportunity ${opportunity.id}`);
    return {
      renewalId,
      opportunityId: opportunity.id,
      opportunityName: opportunity.name,
      estimatedValue: opportunity.estimatedValue,
    };
  }

  async checkExpiringRenewals(organisationId: string) {
    const now = Date.now();
    const renewals = await this.prisma.customerRenewal.findMany({
      where: {
        organisationId,
        renewalStatus: { in: ['upcoming', 'in_negotiation'] },
      },
      include: { customer: true },
    });

    const flagged: any[] = [];

    for (const item of renewals) {
      const days = Math.ceil((new Date(item.renewalDate).getTime() - now) / (1000 * 60 * 60 * 24));
      const reminders = Array.isArray(item.remindersSent) ? (item.remindersSent as string[]) : [];

      for (const threshold of RENEWAL_REMINDER_DAYS) {
        const key = `${threshold}d`;
        if (days <= threshold && !reminders.includes(key)) {
          reminders.push(key);
          flagged.push({
            renewalId: item.id,
            customerName: item.customer.companyName,
            daysRemaining: days,
            threshold: key,
          });
        }
      }

      await this.prisma.customerRenewal.update({
        where: { id: item.id },
        data: {
          remindersSent: reminders,
        },
      });
    }

    return { scanned: renewals.length, remindersTriggered: flagged };
  }
}
