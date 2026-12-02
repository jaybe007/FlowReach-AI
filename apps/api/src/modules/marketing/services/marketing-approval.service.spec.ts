import { Test, TestingModule } from '@nestjs/testing';
import { MarketingApprovalService } from './marketing-approval.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  MARKETING_CAMPAIGN_STATUS,
  MARKETING_APPROVAL_STATUS,
} from '@flowreach/shared';

describe('MarketingApprovalService', () => {
  let service: MarketingApprovalService;

  const mockPrisma: any = {
    $transaction: jest.fn((cb: any) => cb(mockPrisma)),
    marketingCampaign: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    marketingCampaignApproval: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    marketingCampaignEvent: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MarketingApprovalService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MarketingApprovalService>(MarketingApprovalService);
  });

  describe('submitForApproval', () => {
    it('should submit a draft campaign for review', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-1',
        status: MARKETING_CAMPAIGN_STATUS.DRAFT,
      });

      mockPrisma.marketingCampaignApproval.create.mockResolvedValue({
        id: 'appr-1',
        status: 'pending',
      });

      const res = await service.submitForApproval('org-1', 'camp-1', 'user-1', {
        submissionNotes: 'Ready for Q4 review',
      });

      expect(res.id).toBe('appr-1');
      expect(mockPrisma.marketingCampaign.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'camp-1' },
          data: expect.objectContaining({
            status: MARKETING_CAMPAIGN_STATUS.AWAITING_APPROVAL,
            approvalStatus: MARKETING_APPROVAL_STATUS.PENDING,
          }),
        }),
      );
    });
  });

  describe('reviewApproval', () => {
    it('should prevent campaign creators from self-approving their own campaign', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-1',
        ownerUserId: 'user-creator',
        status: MARKETING_CAMPAIGN_STATUS.AWAITING_APPROVAL,
      });

      await expect(
        service.reviewApproval('org-1', 'camp-1', 'user-creator', {
          decision: 'approve',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should require comments when rejecting or requesting changes', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-1',
        ownerUserId: 'user-creator',
        status: MARKETING_CAMPAIGN_STATUS.AWAITING_APPROVAL,
      });

      await expect(
        service.reviewApproval('org-1', 'camp-1', 'user-reviewer', {
          decision: 'reject',
          reviewComments: '',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should approve campaign successfully by authorized reviewer', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-1',
        ownerUserId: 'user-creator',
        status: MARKETING_CAMPAIGN_STATUS.AWAITING_APPROVAL,
      });

      mockPrisma.marketingCampaignApproval.findFirst.mockResolvedValue({
        id: 'appr-1',
        status: 'pending',
      });

      mockPrisma.marketingCampaignApproval.update.mockResolvedValue({
        id: 'appr-1',
        status: 'approved',
      });

      const res = await service.reviewApproval('org-1', 'camp-1', 'user-reviewer', {
        decision: 'approve',
        reviewComments: 'Looks great, proceed with launch',
      });

      expect(res.status).toBe('approved');
      expect(mockPrisma.marketingCampaign.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: MARKETING_CAMPAIGN_STATUS.APPROVED,
            approvalStatus: MARKETING_APPROVAL_STATUS.APPROVED,
          }),
        }),
      );
    });
  });
});
