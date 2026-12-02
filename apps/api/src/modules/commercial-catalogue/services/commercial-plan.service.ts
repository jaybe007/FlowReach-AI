// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL PLAN & VERSIONING SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { CommercialPriceBookService } from './commercial-price-book.service';
import { Prisma } from '@prisma/client';
import {
  COMMERCIAL_STATUS,
  PROPOSED_COMMERCIAL_PLANS,
  COMMERCIAL_DOMAIN_EVENTS,
  SupportedCurrency,
} from '@flowreach/shared';
import {
  CreateCommercialPlanDto,
  UpdateCommercialPlanDto,
  PublishPlanVersionDto,
  CatalogueQueryDto,
} from '../dto/commercial-catalogue.dto';

@Injectable()
export class CommercialPlanService implements OnModuleInit {
  private readonly logger = new Logger(CommercialPlanService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly priceBookService: CommercialPriceBookService,
  ) {}

  async onModuleInit() {
    await this.seedProposedPlans();
  }

  /**
   * Seeds the proposed commercial pricing plans with multi-currency price books if not already present.
   */
  async seedProposedPlans(): Promise<void> {
    try {
      this.logger.log('Checking proposed commercial pricing plans in catalogue...');

      for (const proposed of PROPOSED_COMMERCIAL_PLANS) {
        const existing = await this.prisma.saasPlan.findUnique({
          where: { code: proposed.code.toLowerCase() },
        });

        let planId: string;

        if (!existing) {
          const usdPrice = proposed.prices.find((p) => p.currency === 'USD');
          const created = await this.prisma.saasPlan.create({
            data: {
              code: proposed.code.toLowerCase(),
              name: proposed.name,
              category: proposed.category,
              description: proposed.description,
              pricingModel: proposed.prices.length > 0 ? 'tiered' : 'enterprise_custom',
              currency: 'USD',
              monthlyPrice: new Prisma.Decimal(usdPrice?.monthlyDecimal || 0),
              annualPrice: new Prisma.Decimal(usdPrice?.annualDecimal || 0),
              isPublic: proposed.code !== 'enterprise_custom',
              isActive: true,
              sortOrder: proposed.sortOrder,
              features: proposed.features as any,
              limits: proposed.limits as any,
              status: COMMERCIAL_STATUS.ACTIVE,
              version: 1,
            },
          });
          planId = created.id;
          this.logger.log(`Seeded commercial plan: ${proposed.name} (${proposed.code})`);
        } else {
          planId = existing.id;
        }

        // Seed multi-currency prices for this plan
        for (const priceSpec of proposed.prices) {
          // Monthly
          const existingMonthly = await this.prisma.commercialPrice.findFirst({
            where: {
              planId,
              currency: priceSpec.currency,
              billingInterval: 'monthly',
              market: 'GLOBAL',
              status: COMMERCIAL_STATUS.ACTIVE,
            },
          });

          if (!existingMonthly) {
            await this.priceBookService.createPrice({
              planId,
              currency: priceSpec.currency as SupportedCurrency,
              billingInterval: 'monthly',
              amountDecimal: priceSpec.monthlyDecimal,
              market: 'GLOBAL',
              isPublic: true,
            });
          }

          // Annual
          const existingAnnual = await this.prisma.commercialPrice.findFirst({
            where: {
              planId,
              currency: priceSpec.currency,
              billingInterval: 'annual',
              market: 'GLOBAL',
              status: COMMERCIAL_STATUS.ACTIVE,
            },
          });

          if (!existingAnnual) {
            await this.priceBookService.createPrice({
              planId,
              currency: priceSpec.currency as SupportedCurrency,
              billingInterval: 'annual',
              amountDecimal: priceSpec.annualDecimal,
              market: 'GLOBAL',
              isPublic: true,
            });
          }
        }
      }
    } catch (err: any) {
      this.logger.warn(`Could not complete proposed plan seeding: ${err.message}`);
    }
  }

  /**
   * Creates a commercial plan extending SaasPlan.
   */
  async createPlan(dto: CreateCommercialPlanDto, userId?: string) {
    const code = dto.code.trim().toLowerCase();
    const existing = await this.prisma.saasPlan.findUnique({
      where: { code },
    });

    if (existing) {
      throw new ConflictException(`Plan with code "${code}" already exists.`);
    }

    const usdPrice = dto.prices?.find((p) => p.currency.toUpperCase() === 'USD' && p.billingInterval === 'monthly');
    const usdAnnual = dto.prices?.find((p) => p.currency.toUpperCase() === 'USD' && p.billingInterval === 'annual');

    const plan = await this.prisma.saasPlan.create({
      data: {
        code,
        name: dto.name.trim(),
        description: dto.description?.trim(),
        category: dto.category || 'standard',
        pricingModel: dto.pricingModel || 'tiered',
        currency: 'USD',
        monthlyPrice: new Prisma.Decimal(usdPrice?.amountDecimal || 0),
        annualPrice: new Prisma.Decimal(usdAnnual?.amountDecimal || 0),
        isPublic: dto.isPublic !== undefined ? dto.isPublic : true,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
        sortOrder: dto.sortOrder || 0,
        features: (dto.features || []) as any,
        limits: (dto.limits || {}) as any,
        supportLevel: dto.supportLevel || 'standard',
        trialDurationDays: dto.trialDurationDays ?? 14,
        gracePeriodDays: dto.gracePeriodDays ?? 3,
        productId: dto.productId || null,
        status: COMMERCIAL_STATUS.DRAFT,
        version: 1,
        market: dto.market?.toUpperCase() || 'GLOBAL',
        isCustom: dto.isCustom || false,
      },
    });

    // Create prices if supplied
    if (dto.prices && dto.prices.length > 0) {
      for (const p of dto.prices) {
        await this.priceBookService.createPrice({
          ...p,
          planId: plan.id,
        }, userId);
      }
    }

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialPlan',
      resourceId: plan.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_PLAN_CREATED,
        code: plan.code,
        name: plan.name,
      },
    });

    return this.getPlanDetails(plan.id);
  }

  /**
   * Updates an existing plan.
   */
  async updatePlan(id: string, dto: UpdateCommercialPlanDto, userId?: string) {
    const plan = await this.prisma.saasPlan.findUnique({ where: { id } });
    if (!plan) throw new NotFoundException(`Plan "${id}" not found.`);

    const data: Prisma.SaasPlanUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.description !== undefined) data.description = dto.description?.trim();
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.isPublic !== undefined) data.isPublic = dto.isPublic;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.sortOrder !== undefined) data.sortOrder = dto.sortOrder;
    if (dto.features !== undefined) data.features = dto.features as any;
    if (dto.limits !== undefined) data.limits = dto.limits as any;
    if (dto.supportLevel !== undefined) data.supportLevel = dto.supportLevel;
    if (dto.market !== undefined) data.market = dto.market;
    if (dto.isCustom !== undefined) data.isCustom = dto.isCustom;
    if (dto.metadata !== undefined) data.metadata = dto.metadata;
    data.updatedAt = new Date();

    const updated = await this.prisma.saasPlan.update({
      where: { id },
      data,
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialPlan',
      resourceId: updated.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_PLAN_UPDATED,
        code: updated.code,
        changes: dto,
      },
    });

    return this.getPlanDetails(updated.id);
  }

  /**
   * Publishes a plan and generates an immutable version snapshot.
   */
  async publishPlanVersion(planId: string, dto: PublishPlanVersionDto, userId?: string) {
    const plan = await this.getPlanDetails(planId);
    if (!plan) throw new NotFoundException(`Plan "${planId}" not found.`);

    const nextVersion = (plan.version || 1) + 1;

    // Build immutable snapshot of plan configuration, features, limits, and prices
    const snapshot = {
      planId: plan.id,
      code: plan.code,
      name: plan.name,
      category: plan.category,
      features: plan.features,
      limits: plan.limits,
      supportLevel: plan.supportLevel,
      prices: plan.commercialPrices,
      eligibleAddons: plan.eligibleAddons,
      version: nextVersion,
      snapshotTimestamp: new Date().toISOString(),
    };

    // Save version in a transaction
    const [versionRecord, updatedPlan] = await this.prisma.$transaction([
      this.prisma.commercialPlanVersion.create({
        data: {
          planId: plan.id,
          version: nextVersion,
          changeReason: dto.changeReason || 'Commercial plan published',
          snapshot: snapshot as any,
          publishedByUserId: userId || null,
          effectiveFrom: dto.effectiveFrom ? new Date(dto.effectiveFrom) : new Date(),
          effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        },
      }),
      this.prisma.saasPlan.update({
        where: { id: plan.id },
        data: {
          status: COMMERCIAL_STATUS.ACTIVE,
          version: nextVersion,
          isActive: true,
          isPublic: true,
          effectiveFrom: dto.effectiveFrom ? new Date(dto.effectiveFrom) : plan.effectiveFrom || new Date(),
          effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : plan.effectiveTo,
          updatedAt: new Date(),
        },
      }),
    ]);

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialPlanVersion',
      resourceId: versionRecord.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_PLAN_VERSION_CREATED,
        planCode: plan.code,
        version: nextVersion,
        changeReason: dto.changeReason,
      },
    });

    this.logger.log(`Published plan ${plan.code} at version ${nextVersion}`);
    return {
      plan: updatedPlan,
      version: versionRecord,
    };
  }

  /**
   * Archives a plan, retaining it for existing subscriptions while hiding it from new purchases.
   */
  async archivePlan(id: string, userId?: string) {
    const plan = await this.prisma.saasPlan.findUnique({ where: { id } });
    if (!plan) throw new NotFoundException(`Plan "${id}" not found.`);

    const archived = await this.prisma.saasPlan.update({
      where: { id },
      data: {
        status: COMMERCIAL_STATUS.ARCHIVED,
        isPublic: false,
        isActive: false,
        updatedAt: new Date(),
      },
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialPlan',
      resourceId: archived.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_PLAN_ARCHIVED,
        code: archived.code,
      },
    });

    return archived;
  }

  /**
   * Retrieves full plan details including prices, add-on rules, and versions.
   */
  async getPlanDetails(idOrCode: string) {
    const plan = await this.prisma.saasPlan.findFirst({
      where: {
        OR: [{ id: idOrCode }, { code: idOrCode.toLowerCase() }],
      },
      include: {
        commercialPrices: {
          where: { status: COMMERCIAL_STATUS.ACTIVE },
          orderBy: [{ currency: 'asc' }, { billingInterval: 'asc' }],
        },
        eligibleAddons: {
          include: {
            addon: {
              include: {
                prices: {
                  where: { status: COMMERCIAL_STATUS.ACTIVE },
                },
              },
            },
          },
        },
        planVersions: {
          orderBy: { version: 'desc' },
          take: 5,
        },
      },
    });

    if (!plan) {
      throw new NotFoundException(`Commercial plan "${idOrCode}" not found.`);
    }

    return {
      ...plan,
      monthlyPrice: Number(plan.monthlyPrice),
      annualPrice: Number(plan.annualPrice),
      quarterlyPrice: Number(plan.quarterlyPrice),
      commercialPrices: plan.commercialPrices.map((p) => this.priceBookService.serializePrice(p)),
      eligibleAddons: plan.eligibleAddons.map((ea) => ({
        ...ea,
        addon: {
          ...ea.addon,
          prices: ea.addon.prices.map((p) => this.priceBookService.serializePrice(p)),
        },
      })),
    };
  }

  /**
   * Customer-facing public plan catalogue listing.
   * Strips administrative metadata, draft plans, and unrequested currencies.
   */
  async listPublicPlans(query?: CatalogueQueryDto) {
    const targetCurrency = query?.currency ? query.currency.toUpperCase() : 'USD';
    const targetInterval = query?.interval?.toLowerCase();

    const plans = await this.prisma.saasPlan.findMany({
      where: {
        isPublic: true,
        isActive: true,
        status: COMMERCIAL_STATUS.ACTIVE,
      },
      orderBy: { sortOrder: 'asc' },
      include: {
        commercialPrices: {
          where: {
            status: COMMERCIAL_STATUS.ACTIVE,
            currency: targetCurrency,
            ...(targetInterval ? { billingInterval: targetInterval } : {}),
            OR: [{ effectiveTo: null }, { effectiveTo: { gt: new Date() } }],
          },
        },
        eligibleAddons: query?.includeAddons
          ? {
              include: {
                addon: {
                  include: {
                    prices: {
                      where: {
                        status: COMMERCIAL_STATUS.ACTIVE,
                        currency: targetCurrency,
                      },
                    },
                  },
                },
              },
            }
          : false,
      },
    });

    return plans.map((plan) => ({
      id: plan.id,
      code: plan.code,
      name: plan.name,
      description: plan.description,
      category: plan.category,
      pricingModel: plan.pricingModel,
      trialDurationDays: plan.trialDurationDays,
      features: (plan.features as string[]) || [],
      limits: (plan.limits as Record<string, any>) || {},
      supportLevel: plan.supportLevel,
      prices: plan.commercialPrices.map((p) => this.priceBookService.serializePrice(p)),
      eligibleAddons: query?.includeAddons && plan.eligibleAddons
        ? (plan.eligibleAddons as any[]).map((ea) => ({
            addonId: ea.addon.id,
            code: ea.addon.code,
            name: ea.addon.name,
            description: ea.addon.description,
            category: ea.addon.category,
            unitName: ea.addon.unitName,
            isIncludedDefault: ea.isIncludedDefault,
            prices: ea.addon.prices.map((p: any) => this.priceBookService.serializePrice(p)),
          }))
        : undefined,
    }));
  }

  /**
   * Admin plan listing (includes drafts, archived, and custom plans).
   */
  async listAdminPlans(filters?: { status?: string; isCustom?: boolean }) {
    const where: Prisma.SaasPlanWhereInput = {};
    if (filters?.status) where.status = filters.status;
    if (filters?.isCustom !== undefined) where.isCustom = filters.isCustom;

    const plans = await this.prisma.saasPlan.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: {
          select: { subscriptions: true, commercialPrices: true, eligibleAddons: true },
        },
      },
    });

    return plans.map((p) => ({
      ...p,
      monthlyPrice: Number(p.monthlyPrice),
      annualPrice: Number(p.annualPrice),
    }));
  }
}
