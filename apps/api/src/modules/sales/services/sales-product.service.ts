import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateProductDto, UpdateProductDto } from '../dto/sales.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class SalesProductServiceCatalog {
  private readonly logger = new Logger(SalesProductServiceCatalog.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new product or service in catalog
   */
  async createProduct(organisationId: string, dto: CreateProductDto) {
    const existing = await this.prisma.salesProductService.findUnique({
      where: {
        organisationId_code: {
          organisationId,
          code: dto.code,
        },
      },
    });

    if (existing) {
      throw new ConflictException(`Product with code "${dto.code}" already exists in this organisation.`);
    }

    return this.prisma.salesProductService.create({
      data: {
        organisationId,
        name: dto.name,
        code: dto.code,
        description: dto.description || null,
        category: dto.category,
        unitPrice: new Prisma.Decimal(dto.unitPrice),
        currency: dto.currency || 'USD',
        taxRate: new Prisma.Decimal(dto.taxRate || 0.0),
        billingFrequency: dto.billingFrequency || 'one_off',
      },
    });
  }

  /**
   * List catalog items
   */
  async getProducts(organisationId: string, category?: string, search?: string) {
    const where: Prisma.SalesProductServiceWhereInput = { organisationId, isActive: true };

    if (category) where.category = category;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.salesProductService.findMany({
      where,
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Get product by ID
   */
  async getProductById(organisationId: string, id: string) {
    const product = await this.prisma.salesProductService.findFirst({
      where: { id, organisationId },
    });

    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }

    return product;
  }

  /**
   * Update product
   */
  async updateProduct(organisationId: string, id: string, dto: UpdateProductDto) {
    await this.getProductById(organisationId, id);

    const data: Prisma.SalesProductServiceUpdateInput = {};
    if (dto.name) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.category) data.category = dto.category;
    if (dto.unitPrice !== undefined) data.unitPrice = new Prisma.Decimal(dto.unitPrice);
    if (dto.taxRate !== undefined) data.taxRate = new Prisma.Decimal(dto.taxRate);
    if (dto.billingFrequency) data.billingFrequency = dto.billingFrequency;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    return this.prisma.salesProductService.update({
      where: { id },
      data,
    });
  }
}
