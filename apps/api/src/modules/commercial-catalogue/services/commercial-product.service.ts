// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL PRODUCT SERVICE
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
import {
  COMMERCIAL_STATUS,
  COMMERCIAL_DOMAIN_EVENTS,
} from '@flowreach/shared';
import { CreateProductDto, UpdateProductDto } from '../dto/commercial-catalogue.dto';

@Injectable()
export class CommercialProductService {
  private readonly logger = new Logger(CommercialProductService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Creates a commercial product entry in the catalogue.
   */
  async createProduct(dto: CreateProductDto, userId?: string) {
    const code = dto.code.trim().toLowerCase();
    const existing = await this.prisma.commercialProduct.findUnique({
      where: { code },
    });

    if (existing) {
      throw new ConflictException(`Commercial product with code "${code}" already exists.`);
    }

    const product = await this.prisma.commercialProduct.create({
      data: {
        code,
        name: dto.name.trim(),
        description: dto.description?.trim(),
        category: dto.category || 'platform',
        status: dto.status || COMMERCIAL_STATUS.ACTIVE,
        isPublic: dto.isPublic !== undefined ? dto.isPublic : true,
        metadata: dto.metadata || {},
      },
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialProduct',
      resourceId: product.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_PRODUCT_CREATED,
        code: product.code,
        name: product.name,
      },
    });

    this.logger.log(`Created commercial product ${product.code} (${product.id})`);
    return product;
  }

  /**
   * Updates an existing commercial product without altering its stable internal identifier.
   */
  async updateProduct(id: string, dto: UpdateProductDto, userId?: string) {
    const product = await this.prisma.commercialProduct.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Commercial product with ID "${id}" not found.`);
    }

    const updated = await this.prisma.commercialProduct.update({
      where: { id },
      data: {
        name: dto.name !== undefined ? dto.name.trim() : product.name,
        description: dto.description !== undefined ? dto.description.trim() : product.description,
        category: dto.category !== undefined ? dto.category : product.category,
        status: dto.status !== undefined ? dto.status : product.status,
        isPublic: dto.isPublic !== undefined ? dto.isPublic : product.isPublic,
        metadata: dto.metadata !== undefined ? dto.metadata : (product.metadata as any),
        updatedAt: new Date(),
      },
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialProduct',
      resourceId: updated.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_PRODUCT_UPDATED,
        code: updated.code,
        changes: dto,
      },
    });

    return updated;
  }

  /**
   * Retrieves a single product by ID or code with related plans and add-ons.
   */
  async getProduct(idOrCode: string) {
    const product = await this.prisma.commercialProduct.findFirst({
      where: {
        OR: [{ id: idOrCode }, { code: idOrCode.toLowerCase() }],
      },
      include: {
        plans: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
        addons: {
          where: { status: COMMERCIAL_STATUS.ACTIVE },
          orderBy: { name: 'asc' },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Commercial product "${idOrCode}" not found.`);
    }

    return product;
  }

  /**
   * Lists all products with optional filters.
   */
  async listProducts(filters?: { status?: string; isPublicOnly?: boolean }) {
    const where: any = {};
    if (filters?.status) {
      where.status = filters.status;
    }
    if (filters?.isPublicOnly) {
      where.isPublic = true;
      where.status = COMMERCIAL_STATUS.ACTIVE;
    }

    return this.prisma.commercialProduct.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      include: {
        _count: {
          select: { plans: true, addons: true },
        },
      },
    });
  }

  /**
   * Archives a product, preventing future associations.
   */
  async archiveProduct(id: string, userId?: string) {
    const product = await this.prisma.commercialProduct.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Commercial product "${id}" not found.`);
    }

    const archived = await this.prisma.commercialProduct.update({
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
      resource: 'CommercialProduct',
      resourceId: archived.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_PRODUCT_ARCHIVED,
        code: archived.code,
      },
    });

    return archived;
  }
}
