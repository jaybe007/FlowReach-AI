import { Injectable, Logger, NotFoundException, ConflictException, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreatePlanDto, UpdatePlanDto, QueryPlansDto } from '../dto/billing.dto';
import { DEFAULT_SAAS_PLANS } from '@flowreach/shared';
import { Prisma } from '@prisma/client';

@Injectable()
export class SaasPlanService implements OnModuleInit {
  private readonly logger = new Logger(SaasPlanService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.seedDefaultPlans();
  }

  async seedDefaultPlans(): Promise<void> {
    try {
      const existingCount = await this.prisma.saasPlan.count();
      if (existingCount > 0) {
        return;
      }

      this.logger.log('Seeding default FlowReach AI SaaS subscription plans...');

      for (const p of DEFAULT_SAAS_PLANS) {
        await this.prisma.saasPlan.create({
          data: {
            name: p.name!,
            code: p.code!.toLowerCase(),
            category: p.tier || 'standard',
            pricingModel: p.pricingModel || 'tiered',
            description: p.description,
            currency: p.currency || 'USD',
            monthlyPrice: new Prisma.Decimal(p.monthlyPrice || 0),
            annualPrice: new Prisma.Decimal(p.annualPrice || 0),
            quarterlyPrice: p.quarterlyPrice ? new Prisma.Decimal(p.quarterlyPrice) : new Prisma.Decimal(0),
            trialDurationDays: p.trialDays ?? 14,
            gracePeriodDays: 3,
            isPublic: p.isPublic ?? true,
            isActive: p.isActive ?? true,
            sortOrder: p.sortOrder ?? 0,
            features: (p.features || []) as any,
            limits: (p.limits || {}) as any,
            supportLevel: p.tier === 'enterprise' ? 'dedicated_csm' : p.tier === 'business' ? 'priority' : 'standard',
            metadata: (p.overageRates || {}) as any,
          },
        });
      }

      this.logger.log(`Successfully seeded ${DEFAULT_SAAS_PLANS.length} default SaaS plans.`);
    } catch (err: any) {
      this.logger.warn(`Could not seed default plans: ${err.message}`);
    }
  }

  async createPlan(dto: CreatePlanDto) {
    const code = dto.code.toLowerCase();
    const existing = await this.prisma.saasPlan.findUnique({
      where: { code },
    });

    if (existing) {
      throw new ConflictException(`A plan with code "${dto.code}" already exists`);
    }

    return this.prisma.saasPlan.create({
      data: {
        name: dto.name,
        code,
        category: dto.tier,
        pricingModel: dto.pricingModel,
        description: dto.description,
        currency: dto.currency.toUpperCase(),
        monthlyPrice: new Prisma.Decimal(dto.monthlyPrice),
        annualPrice: new Prisma.Decimal(dto.annualPrice),
        quarterlyPrice: dto.quarterlyPrice ? new Prisma.Decimal(dto.quarterlyPrice) : new Prisma.Decimal(0),
        trialDurationDays: dto.trialDays ?? 14,
        gracePeriodDays: dto.gracePeriodDays ?? 3,
        isPublic: dto.isPublic ?? true,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 0,
        features: dto.features as any,
        limits: dto.limits as any,
        supportLevel: dto.supportLevel || 'standard',
        metadata: dto.metadata || {},
      },
    });
  }

  async updatePlan(id: string, dto: UpdatePlanDto) {
    const plan = await this.prisma.saasPlan.findUnique({ where: { id } });
    if (!plan) {
      throw new NotFoundException(`Plan with id ${id} not found`);
    }

    const data: Prisma.SaasPlanUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.monthlyPrice !== undefined) data.monthlyPrice = new Prisma.Decimal(dto.monthlyPrice);
    if (dto.annualPrice !== undefined) data.annualPrice = new Prisma.Decimal(dto.annualPrice);
    if (dto.quarterlyPrice !== undefined)
      data.quarterlyPrice = dto.quarterlyPrice ? new Prisma.Decimal(dto.quarterlyPrice) : new Prisma.Decimal(0);
    if (dto.trialDays !== undefined) data.trialDurationDays = dto.trialDays;
    if (dto.isPublic !== undefined) data.isPublic = dto.isPublic;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.sortOrder !== undefined) data.sortOrder = dto.sortOrder;
    if (dto.features !== undefined) data.features = dto.features as any;
    if (dto.limits !== undefined) data.limits = dto.limits as any;
    if (dto.supportLevel !== undefined) data.supportLevel = dto.supportLevel;

    return this.prisma.saasPlan.update({
      where: { id },
      data,
    });
  }

  async getPlanById(id: string) {
    const plan = await this.prisma.saasPlan.findUnique({ where: { id } });
    if (!plan) {
      throw new NotFoundException(`Plan with id ${id} not found`);
    }
    return plan;
  }

  async getPlanByCode(code: string) {
    const plan = await this.prisma.saasPlan.findUnique({ where: { code: code.toLowerCase() } });
    if (!plan) {
      throw new NotFoundException(`Plan with code ${code} not found`);
    }
    return plan;
  }

  async listPlans(query?: QueryPlansDto) {
    const where: Prisma.SaasPlanWhereInput = {};
    if (query?.isPublicOnly) {
      where.isPublic = true;
      where.isActive = true;
    }
    if (query?.currency) {
      where.currency = query.currency.toUpperCase();
    }

    return this.prisma.saasPlan.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
    });
  }

  async listPublicPlans() {
    return this.prisma.saasPlan.findMany({
      where: { isPublic: true, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async deactivatePlan(id: string) {
    return this.prisma.saasPlan.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
