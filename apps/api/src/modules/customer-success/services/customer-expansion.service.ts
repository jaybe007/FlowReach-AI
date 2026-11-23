import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateExpansionOpportunityDto } from '../dto/customer-success.dto';

@Injectable()
export class CustomerExpansionService {
  private readonly logger = new Logger(CustomerExpansionService.name);

  constructor(private readonly prisma: PrismaService) {}

  async generateExpansionRecommendations(organisationId: string, customerId: string) {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id: customerId, organisationId },
      include: {
        expansions: true,
      },
    });

    if (!customer) {
      throw new NotFoundException(`Customer ${customerId} not found`);
    }

    const recommendations = [];

    if (customer.healthScore >= 80 && customer.classification !== 'tier_1_enterprise') {
      recommendations.push({
        customerId,
        expansionType: 'upsell',
        productName: 'Enterprise Multi-Region Cluster & Dedicated CSM Upgrade',
        estimatedValue: Number(customer.arr) * 0.3 || 5000,
        currency: customer.currency,
        rationale: `Customer maintains high account health (${customer.healthScore}/100) and qualifies for enterprise tier upgrade.`,
        confidence: 85,
      });
    }

    recommendations.push({
      customerId,
      expansionType: 'cross_sell',
      productName: 'WhatsApp & Telegram Autonomous AI Outbound Package',
      estimatedValue: 2400,
      currency: customer.currency,
      rationale: 'Customer can expand reach with automated multichannel outbound sales agents.',
      confidence: 78,
    });

    const created = [];
    for (const rec of recommendations) {
      const existing = customer.expansions.find(
        (e) => e.productName === rec.productName && e.status !== 'declined',
      );
      if (!existing) {
        const item = await this.prisma.customerExpansionOpportunity.create({
          data: {
            customerId,
            expansionType: rec.expansionType,
            productName: rec.productName,
            estimatedValue: rec.estimatedValue,
            currency: rec.currency,
            rationale: rec.rationale,
            confidence: rec.confidence,
            status: 'identified',
          },
        });
        created.push(item);
      }
    }

    return created;
  }

  async listExpansionOpportunities(
    organisationId: string,
    params?: { customerId?: string; status?: string },
  ) {
    const { customerId, status } = params || {};
    const where: any = { customer: { organisationId } };

    if (customerId) where.customerId = customerId;
    if (status) where.status = status;

    return this.prisma.customerExpansionOpportunity.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, companyName: true, customerNumber: true, healthScore: true } },
      },
    });
  }

  async convertToOpportunity(
    organisationId: string,
    expansionId: string,
    userId: string,
  ) {
    const expansion = await this.prisma.customerExpansionOpportunity.findUnique({
      where: { id: expansionId },
      include: { customer: true },
    });

    if (!expansion || expansion.customer.organisationId !== organisationId) {
      throw new NotFoundException(`Expansion opportunity ${expansionId} not found`);
    }

    if (expansion.convertedOpportunityId) {
      throw new BadRequestException('Expansion already converted to sales opportunity');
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

    let leadId = expansion.customer.leadId;
    if (!leadId) {
      const lead = await this.prisma.lead.findFirst({
        where: { organisationId, businessName: expansion.customer.companyName },
      });
      if (lead) {
        leadId = lead.id;
      } else {
        const newLead = await this.prisma.lead.create({
          data: {
            organisationId,
            businessName: expansion.customer.companyName,
            title: `Account: ${expansion.customer.companyName}`,
            pipelineId,
            stageId,
            status: 'qualified',
            createdById: userId,
          },
        });
        leadId = newLead.id;
      }
      await this.prisma.customerAccount.update({
        where: { id: expansion.customerId },
        data: { leadId },
      });
    }

    const opp = await this.prisma.salesOpportunity.create({
      data: {
        organisationId,
        leadId: leadId!,
        pipelineId,
        stageId,
        name: `Expansion: ${expansion.productName} (${expansion.customer.companyName})`,
        description: `Expansion opportunity: ${expansion.rationale}`,
        estimatedValue: expansion.estimatedValue,
        currency: expansion.currency,
        status: 'open',
        priority: 'medium',
        assignedUserId: userId,
      },
    });

    const updated = await this.prisma.customerExpansionOpportunity.update({
      where: { id: expansionId },
      data: {
        convertedOpportunityId: opp.id,
        status: 'converted_to_opportunity',
      },
    });

    return {
      expansionId,
      opportunityId: opp.id,
      opportunityName: opp.name,
      estimatedValue: opp.estimatedValue,
    };
  }
}
