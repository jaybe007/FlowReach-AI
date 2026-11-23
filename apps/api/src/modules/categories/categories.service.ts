import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MASTER_INDUSTRIES } from '@flowreach/shared';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(filter?: { parentOnly?: boolean; search?: string }) {
    let whereClause: any = { isActive: true };

    if (filter?.parentOnly) {
      whereClause.parentId = null;
    }

    if (filter?.search) {
      whereClause.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { code: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    let categories = await this.prisma.businessCategory.findMany({
      where: whereClause,
      include: {
        children: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    if (categories.length === 0) {
      await this.seedDefaults();
      categories = await this.prisma.businessCategory.findMany({
        where: whereClause,
        include: {
          children: {
            where: { isActive: true },
            orderBy: { name: 'asc' },
          },
        },
        orderBy: { name: 'asc' },
      });
    }

    return categories;
  }

  async findByCode(code: string) {
    const category = await this.prisma.businessCategory.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        children: { where: { isActive: true } },
        parent: true,
      },
    });

    if (!category) {
      throw new NotFoundException(`Category with code '${code}' not found`);
    }

    return category;
  }

  async create(data: {
    code: string;
    name: string;
    description?: string;
    icon?: string;
    parentId?: string;
  }) {
    return this.prisma.businessCategory.create({
      data: {
        code: data.code.toUpperCase(),
        name: data.name,
        description: data.description,
        icon: data.icon,
        parentId: data.parentId,
      },
    });
  }

  private async seedDefaults() {
    this.logger.log('Seeding Master Industries into BusinessCategory table...');
    for (const ind of MASTER_INDUSTRIES) {
      await this.prisma.businessCategory.upsert({
        where: { code: ind.code },
        update: {
          name: ind.name,
          description: ind.description,
          icon: ind.icon,
        },
        create: {
          code: ind.code,
          name: ind.name,
          description: ind.description,
          icon: ind.icon,
        },
      });
    }
    this.logger.log(`Master Industries seeded successfully (${MASTER_INDUSTRIES.length} entries).`);
  }
}
