import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateKnowledgeArticleDto,
  UpdateKnowledgeArticleDto,
} from '../dto/customer-success.dto';

@Injectable()
export class CustomerKnowledgeService {
  private readonly logger = new Logger(CustomerKnowledgeService.name);

  constructor(private readonly prisma: PrismaService) {}

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async createArticle(
    organisationId: string,
    authorUserId: string,
    dto: CreateKnowledgeArticleDto,
  ) {
    const baseSlug = this.generateSlug(dto.title);
    const existing = await this.prisma.customerKnowledgeArticle.findFirst({
      where: { organisationId, slug: baseSlug },
    });

    const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const article = await this.prisma.customerKnowledgeArticle.create({
      data: {
        organisationId,
        authorId: authorUserId,
        title: dto.title,
        slug,
        category: dto.category,
        content: dto.content,
        tags: dto.tags || [],
        isPublished: dto.isPublished ?? true,
        isCustomerVisible: dto.isCustomerVisible ?? true,
        viewCount: 0,
      },
      include: {
        author: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    this.logger.log(`Created knowledge article '${article.title}' (${article.slug})`);
    return article;
  }

  async listArticles(
    organisationId: string,
    params?: {
      category?: string;
      search?: string;
      isCustomerVisibleOnly?: boolean;
      skip?: number;
      take?: number;
    },
  ) {
    const {
      category,
      search,
      isCustomerVisibleOnly = false,
      skip = 0,
      take = 50,
    } = params || {};

    const where: any = { organisationId };

    if (isCustomerVisibleOnly) {
      where.isCustomerVisible = true;
      where.isPublished = true;
    }

    if (category) {
      where.category = category;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.customerKnowledgeArticle.findMany({
        where,
        skip,
        take,
        orderBy: [{ viewCount: 'desc' }, { createdAt: 'desc' }],
        include: {
          author: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
      }),
      this.prisma.customerKnowledgeArticle.count({ where }),
    ]);

    return { items, total, skip, take };
  }

  async getArticleById(
    organisationId: string,
    idOrSlug: string,
    isPortalCustomer = false,
  ) {
    const article = await this.prisma.customerKnowledgeArticle.findFirst({
      where: {
        organisationId,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        author: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    if (!article) {
      throw new NotFoundException(`Article ${idOrSlug} not found`);
    }

    if (isPortalCustomer && (!article.isPublished || !article.isCustomerVisible)) {
      throw new NotFoundException(`Article ${idOrSlug} not available`);
    }

    await this.prisma.customerKnowledgeArticle.update({
      where: { id: article.id },
      data: { viewCount: { increment: 1 } },
    });

    return article;
  }

  async updateArticle(
    organisationId: string,
    id: string,
    dto: UpdateKnowledgeArticleDto,
  ) {
    await this.getArticleById(organisationId, id);

    const updated = await this.prisma.customerKnowledgeArticle.update({
      where: { id },
      data: {
        title: dto.title,
        content: dto.content,
        category: dto.category,
        tags: dto.tags,
        isPublished: dto.isPublished,
        isCustomerVisible: dto.isCustomerVisible,
      },
      include: {
        author: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    return updated;
  }

  async deleteArticle(organisationId: string, id: string) {
    await this.getArticleById(organisationId, id);

    await this.prisma.customerKnowledgeArticle.delete({
      where: { id },
    });

    return { message: 'Knowledge article deleted successfully' };
  }
}
