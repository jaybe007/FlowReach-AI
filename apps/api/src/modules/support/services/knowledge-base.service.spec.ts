import { Test, TestingModule } from '@nestjs/testing';
import { KnowledgeBaseService } from './knowledge-base.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConflictException } from '@nestjs/common';

describe('KnowledgeBaseService', () => {
  let service: KnowledgeBaseService;

  const mockPrisma = {
    supportKnowledgeCategory: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
    customerKnowledgeArticle: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    supportKnowledgeArticleVersion: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    supportKnowledgeFeedback: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        KnowledgeBaseService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<KnowledgeBaseService>(KnowledgeBaseService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createArticle', () => {
    it('should create article and log version 1 in audit trail', async () => {
      mockPrisma.customerKnowledgeArticle.findUnique.mockResolvedValue(null);
      mockPrisma.customerKnowledgeArticle.create.mockResolvedValue({
        id: 'art-1',
        title: 'How to setup Webhooks',
        slug: 'how-to-setup-webhooks',
        versionNumber: 1,
      });
      mockPrisma.supportKnowledgeArticleVersion.create.mockResolvedValue({ id: 'v-1' });

      const res = await service.createArticle('org-1', 'user-1', {
        title: 'How to setup Webhooks',
        content: 'Follow these steps...',
        categorySlug: 'integrations',
      });

      expect(res.slug).toBe('how-to-setup-webhooks');
      expect(mockPrisma.supportKnowledgeArticleVersion.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            articleId: 'art-1',
            versionNumber: 1,
          }),
        }),
      );
    });

    it('should throw ConflictException if slug already exists', async () => {
      mockPrisma.customerKnowledgeArticle.findUnique.mockResolvedValue({ id: 'existing' });

      await expect(
        service.createArticle('org-1', 'user-1', {
          title: 'Existing Article',
          content: 'Some content',
          categorySlug: 'general',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('recordFeedback & deflection', () => {
    it('should calculate deflection analytics accurately', async () => {
      mockPrisma.customerKnowledgeArticle.findMany.mockResolvedValue([
        { id: 'art-1', title: 'Article 1', viewCount: 100 },
        { id: 'art-2', title: 'Article 2', viewCount: 200 },
      ]);

      mockPrisma.supportKnowledgeFeedback.findMany.mockResolvedValue([
        { articleId: 'art-1', isHelpful: true },
        { articleId: 'art-1', isHelpful: true },
        { articleId: 'art-2', isHelpful: true },
        { articleId: 'art-2', isHelpful: false },
      ]);

      const analytics = await service.getDeflectionAnalytics('org-1');

      expect(analytics.totalArticles).toBe(2);
      expect(analytics.totalViews).toBe(300);
      expect(analytics.helpfulVotes).toBe(3);
      expect(analytics.unhelpfulVotes).toBe(1);
      expect(analytics.deflectionRatePercent).toBe(75); // 3 / 4 * 100
    });
  });
});
