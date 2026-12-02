// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL ADD-ON CATALOGUE SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { CommercialPriceBookService } from './commercial-price-book.service';
import {
  COMMERCIAL_STATUS,
  ADDON_CATEGORY,
  ADDON_PRICING_TYPE,
  COMMERCIAL_DOMAIN_EVENTS,
} from '@flowreach/shared';
import {
  CreateAddonDto,
  UpdateAddonDto,
  AttachPlanAddonDto,
} from '../dto/commercial-catalogue.dto';

@Injectable()
export class CommercialAddonService {
  private readonly logger = new Logger(CommercialAddonService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly priceBookService: CommercialPriceBookService,
  ) {}

  /**
   * Creates a commercial add-on in the catalogue.
   */
  async createAddon(dto: CreateAddonDto, userId?: string) {
    const code = dto.code.trim().toLowerCase();
    const existing = await this.prisma.commercialAddon.findUnique({
      where: { code },
    });

    if (existing) {
      throw new ConflictException(`Commercial add-on with code "${code}" already exists.`);
    }

    if (dto.maxQuantity && dto.minQuantity && dto.maxQuantity < dto.minQuantity) {
      throw new BadRequestException('maxQuantity cannot be less than minQuantity.');
    }

    const addon = await this.prisma.commercialAddon.create({
      data: {
        productId: dto.productId || null,
        code,
        name: dto.name.trim(),
        description: dto.description?.trim(),
        category: dto.category || ADDON_CATEGORY.EXECUTION_CAPACITY,
        pricingType: dto.pricingType || ADDON_PRICING_TYPE.RECURRING,
        unitName: dto.unitName || 'unit',
        minQuantity: dto.minQuantity || 1,
        maxQuantity: dto.maxQuantity || null,
        status: dto.status || COMMERCIAL_STATUS.ACTIVE,
        isPublic: dto.isPublic !== undefined ? dto.isPublic : true,
        entitlementEffects: dto.entitlementEffects || {},
        metadata: dto.metadata || {},
      },
    });

    // Create initial prices if supplied
    if (dto.initialPrices && dto.initialPrices.length > 0) {
      for (const priceDto of dto.initialPrices) {
        await this.priceBookService.createPrice(
          {
            ...priceDto,
            addonId: addon.id,
          },
          userId,
        );
      }
    }

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialAddon',
      resourceId: addon.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_ADDON_CREATED,
        code: addon.code,
        name: addon.name,
      },
    });

    this.logger.log(`Created commercial add-on: ${addon.name} (${addon.code})`);
    return this.getAddonById(addon.id);
  }

  /**
   * Updates an existing add-on definition.
   */
  async updateAddon(id: string, dto: UpdateAddonDto, userId?: string) {
    const addon = await this.prisma.commercialAddon.findUnique({ where: { id } });
    if (!addon) {
      throw new NotFoundException(`Commercial add-on "${id}" not found.`);
    }

    const updated = await this.prisma.commercialAddon.update({
      where: { id },
      data: {
        name: dto.name !== undefined ? dto.name.trim() : addon.name,
        description: dto.description !== undefined ? dto.description.trim() : addon.description,
        category: dto.category !== undefined ? dto.category : addon.category,
        pricingType: dto.pricingType !== undefined ? dto.pricingType : addon.pricingType,
        unitName: dto.unitName !== undefined ? dto.unitName : addon.unitName,
        minQuantity: dto.minQuantity !== undefined ? dto.minQuantity : addon.minQuantity,
        maxQuantity: dto.maxQuantity !== undefined ? dto.maxQuantity : addon.maxQuantity,
        status: dto.status !== undefined ? dto.status : addon.status,
        isPublic: dto.isPublic !== undefined ? dto.isPublic : addon.isPublic,
        entitlementEffects: dto.entitlementEffects !== undefined ? dto.entitlementEffects : (addon.entitlementEffects as any),
        metadata: dto.metadata !== undefined ? dto.metadata : (addon.metadata as any),
        updatedAt: new Date(),
      },
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialAddon',
      resourceId: updated.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_ADDON_UPDATED,
        code: updated.code,
        changes: dto,
      },
    });

    return this.getAddonById(updated.id);
  }

  /**
   * Retrieves add-on by ID or code with active price book entries.
   */
  async getAddonById(idOrCode: string) {
    const addon = await this.prisma.commercialAddon.findFirst({
      where: {
        OR: [{ id: idOrCode }, { code: idOrCode.toLowerCase() }],
      },
      include: {
        prices: {
          where: { status: COMMERCIAL_STATUS.ACTIVE },
          orderBy: [{ currency: 'asc' }, { billingInterval: 'asc' }],
        },
        planEligibility: {
          include: {
            plan: {
              select: { id: true, code: true, name: true, category: true },
            },
          },
        },
      },
    });

    if (!addon) {
      throw new NotFoundException(`Commercial add-on "${idOrCode}" not found.`);
    }

    return {
      ...addon,
      prices: addon.prices.map((p) => this.priceBookService.serializePrice(p)),
    };
  }

  /**
   * Lists add-ons with optional filters.
   */
  async listAddons(filters?: { category?: string; status?: string; isPublicOnly?: boolean; currency?: string }) {
    const where: any = {};
    if (filters?.category) where.category = filters.category;
    if (filters?.status) where.status = filters.status;
    if (filters?.isPublicOnly) {
      where.isPublic = true;
      where.status = COMMERCIAL_STATUS.ACTIVE;
    }

    const addons = await this.prisma.commercialAddon.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      include: {
        prices: {
          where: {
            status: COMMERCIAL_STATUS.ACTIVE,
            ...(filters?.currency ? { currency: filters.currency.toUpperCase() } : {}),
          },
        },
      },
    });

    return addons.map((a) => ({
      ...a,
      prices: a.prices.map((p) => this.priceBookService.serializePrice(p)),
    }));
  }

  /**
   * Attaches an add-on to an existing SaaS plan.
   */
  async attachAddonToPlan(planId: string, dto: AttachPlanAddonDto, userId?: string) {
    const plan = await this.prisma.saasPlan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundException(`Plan "${planId}" not found.`);

    const addon = await this.prisma.commercialAddon.findUnique({ where: { id: dto.addonId } });
    if (!addon) throw new NotFoundException(`Addon "${dto.addonId}" not found.`);

    const link = await this.prisma.commercialPlanAddon.upsert({
      where: {
        planId_addonId: {
          planId,
          addonId: dto.addonId,
        },
      },
      create: {
        planId,
        addonId: dto.addonId,
        isIncludedDefault: dto.isIncludedDefault || false,
        maxAllowed: dto.maxAllowed || null,
      },
      update: {
        isIncludedDefault: dto.isIncludedDefault || false,
        maxAllowed: dto.maxAllowed || null,
      },
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialPlanAddon',
      resourceId: link.id,
      details: {
        event: 'COMMERCIAL_PLAN_ADDON_ATTACHED',
        planCode: plan.code,
        addonCode: addon.code,
      },
    });

    return link;
  }

  /**
   * Detaches an add-on from a plan.
   */
  async detachAddonFromPlan(planId: string, addonId: string, userId?: string) {
    await this.prisma.commercialPlanAddon.deleteMany({
      where: { planId, addonId },
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialPlanAddon',
      resourceId: `${planId}:${addonId}`,
      details: {
        event: 'COMMERCIAL_PLAN_ADDON_DETACHED',
        planId,
        addonId,
      },
    });

    return { success: true };
  }

  /**
   * Archives an add-on safely.
   */
  async archiveAddon(id: string, userId?: string) {
    const addon = await this.prisma.commercialAddon.findUnique({ where: { id } });
    if (!addon) throw new NotFoundException(`Commercial add-on "${id}" not found.`);

    const archived = await this.prisma.commercialAddon.update({
      where: { id },
      data: {
        status: COMMERCIAL_STATUS.ARCHIVED,
        isPublic: false,
        updatedAt: new Date(),
      },
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialAddon',
      resourceId: archived.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_ADDON_ARCHIVED,
        code: archived.code,
      },
    });

    return archived;
  }
}
