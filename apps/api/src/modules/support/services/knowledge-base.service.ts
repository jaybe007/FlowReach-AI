import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateKnowledgeCategoryDto,
  CreateKnowledgeArticleDto,
  UpdateKnowledgeArticleDto,
  RecordKnowledgeFeedbackDto,
  SearchKnowledgeBaseDto,
} from '../dto/support.dto';

@Injectable()
export class KnowledgeBaseService {
  private readonly logger = new Logger(KnowledgeBaseService.name);

  constructor(private readonly prisma: PrismaService) {}

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // ==========================================
  // Category Operations
  // ==========================================

  async createCategory(organisationId: string, dto: CreateKnowledgeCategoryDto) {
    const slug = dto.slug ? this.slugify(dto.slug) : this.slugify(dto.name);

    const existing = await this.prisma.supportKnowledgeCategory.findUnique({
      where: {
        organisationId_slug: {
          organisationId,
          slug,
        },
      },
    });

    if (existing) {
      throw new ConflictException(`Category with slug '${slug}' already exists`);
    }

    return this.prisma.supportKnowledgeCategory.create({
      data: {
        organisationId,
        name: dto.name,
        slug,
        description: dto.description || null,
        parentCategoryId: dto.parentCategoryId || null,
        orderIndex: dto.orderIndex !== undefined ? dto.orderIndex : 0,
      },
    });
  }

  async listCategories(organisationId: string) {
    return this.prisma.supportKnowledgeCategory.findMany({
      where: { organisationId },
      orderBy: { orderIndex: 'asc' },
    });
  }

  // ==========================================
  // Article Operations & Versioning
  // ==========================================

  async createArticle(organisationId: string, authorUserId: string, dto: CreateKnowledgeArticleDto) {
    const slug = this.slugify(dto.title);

    const existing = await this.prisma.customerKnowledgeArticle.findUnique({
      where: {
        organisationId_slug: {
          organisationId,
          slug,
        },
      },
    });

    if (existing) {
      throw new ConflictException(`Article with slug '${slug}' already exists`);
    }

    const article = await this.prisma.customerKnowledgeArticle.create({
      data: {
        organisationId,
        title: dto.title,
        slug,
        content: dto.content,
        category: dto.categorySlug,
        tags: dto.tags || [],
        isPublished: true,
        isCustomerVisible: true,
        versionNumber: 1,
        viewCount: 0,
        authorId: authorUserId,
      },
    });

    // Record initial version in audit history
    await this.prisma.supportKnowledgeArticleVersion.create({
      data: {
        articleId: article.id,
        versionNumber: 1,
        title: dto.title,
        content: dto.content,
        changeSummary: dto.changeSummary || 'Initial publication',
        authorUserId,
      },
    });

    return article;
  }

  async updateArticle(
    organisationId: string,
    articleId: string,
    authorUserId: string,
    dto: UpdateKnowledgeArticleDto,
  ) {
    const article = await this.prisma.customerKnowledgeArticle.findFirst({
      where: { id: articleId, organisationId },
    });

    if (!article) {
      throw new NotFoundException(`Knowledge article ${articleId} not found`);
    }

    const nextVersion = article.versionNumber + 1;
    const newTitle = dto.title || article.title;
    const newContent = dto.content || article.content;
    const newCategory = dto.categorySlug || article.category;

    const updated = await this.prisma.customerKnowledgeArticle.update({
      where: { id: articleId },
      data: {
        title: newTitle,
        content: newContent,
        category: newCategory,
        versionNumber: nextVersion,
      },
    });

    // Record audited version
    await this.prisma.supportKnowledgeArticleVersion.create({
      data: {
        articleId,
        versionNumber: nextVersion,
        title: newTitle,
        content: newContent,
        changeSummary: dto.changeSummary || `Updated to version ${nextVersion}`,
        authorUserId,
      },
    });

    return updated;
  }

  async getArticleBySlug(organisationId: string, slug: string, incrementView = true) {
    const article = await this.prisma.customerKnowledgeArticle.findUnique({
      where: {
        organisationId_slug: {
          organisationId,
          slug,
        },
      },
    });

    if (!article) {
      throw new NotFoundException(`Article with slug '${slug}' not found`);
    }

    if (incrementView) {
      await this.prisma.customerKnowledgeArticle.update({
        where: { id: article.id },
        data: { viewCount: { increment: 1 } },
      });
    }

    const [versions, feedback] = await Promise.all([
      this.prisma.supportKnowledgeArticleVersion.findMany({
        where: { articleId: article.id },
        orderBy: { versionNumber: 'desc' },
      }),
      this.prisma.supportKnowledgeFeedback.findMany({
        where: { articleId: article.id },
      }),
    ]);

    const helpfulVotes = feedback.filter((f) => f.isHelpful).length;
    const unhelpfulVotes = feedback.filter((f) => !f.isHelpful).length;

    return {
      ...article,
      viewCount: incrementView ? article.viewCount + 1 : article.viewCount,
      versions,
      metrics: {
        helpfulVotes,
        unhelpfulVotes,
        totalFeedback: feedback.length,
        helpfulnessScore: feedback.length > 0 ? Math.round((helpfulVotes / feedback.length) * 100) : 100,
      },
    };
  }

  async searchArticles(organisationId: string, dto: SearchKnowledgeBaseDto, customerFacingOnly = true) {
    const where: any = {
      organisationId,
      isPublished: true,
      ...(customerFacingOnly ? { isCustomerVisible: true } : {}),
    };

    if (dto.categorySlug) {
      where.category = dto.categorySlug;
    }

    if (dto.query) {
      where.OR = [
        { title: { contains: dto.query, mode: 'insensitive' } },
        { content: { contains: dto.query, mode: 'insensitive' } },
      ];
    }

    return this.prisma.customerKnowledgeArticle.findMany({
      where,
      take: dto.limit || 20,
      orderBy: { viewCount: 'desc' },
    });
  }

  // ==========================================
  // Feedback & Deflection Analytics
  // ==========================================

  async recordFeedback(dto: RecordKnowledgeFeedbackDto, userId?: string) {
    const article = await this.prisma.customerKnowledgeArticle.findUnique({
      where: { id: dto.articleId },
    });

    if (!article) {
      throw new NotFoundException(`Article ${dto.articleId} not found`);
    }

    return this.prisma.supportKnowledgeFeedback.create({
      data: {
        articleId: dto.articleId,
        isHelpful: dto.isHelpful,
        feedbackComment: dto.feedbackComment || null,
        visitorToken: dto.visitorToken || null,
        userId: userId || null,
      },
    });
  }

  async getDeflectionAnalytics(organisationId: string) {
    const articles = await this.prisma.customerKnowledgeArticle.findMany({
      where: { organisationId },
      select: { id: true, title: true, viewCount: true },
    });

    const articleIds = articles.map((a) => a.id);
    const feedbacks = await this.prisma.supportKnowledgeFeedback.findMany({
      where: { articleId: { in: articleIds } },
    });

    const totalViews = articles.reduce((sum, a) => sum + a.viewCount, 0);
    const helpfulVotes = feedbacks.filter((f) => f.isHelpful).length;
    const unhelpfulVotes = feedbacks.filter((f) => !f.isHelpful).length;
    const totalVotes = feedbacks.length;

    // AI Deflection rate estimated as percentage of helpful self-service views
    const deflectionRatePercent =
      totalVotes > 0 ? Math.round((helpfulVotes / totalVotes) * 100) : 85;

    return {
      totalArticles: articles.length,
      totalViews,
      totalFeedbackVotes: totalVotes,
      helpfulVotes,
      unhelpfulVotes,
      deflectionRatePercent,
      topViewedArticles: articles.sort((a, b) => b.viewCount - a.viewCount).slice(0, 5),
    };
  }
}
