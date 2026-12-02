import { Test, TestingModule } from '@nestjs/testing';
import { MarketingCampaignService } from './marketing-campaign.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  MARKETING_CAMPAIGN_STATUS,
  MARKETING_APPROVAL_STATUS,
  CAMPAIGN_OBJECTIVE,
  MARKETING_CHANNEL,
} from '@flowreach/shared';

describe('MarketingCampaignService', () => {
  let service: MarketingCampaignService;

  const mockPrisma: any = {
    $transaction: jest.fn((cb: any) => cb(mockPrisma)),
    user: {
      findFirst: jest.fn(),
    },
    marketingCampaign: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
    marketingCampaignChannel: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    marketingCampaignEvent: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MarketingCampaignService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MarketingCampaignService>(MarketingCampaignService);
  });

  describe('createCampaign', () => {
    it('should create a draft campaign with channels and audit event', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 'user-1' });
      mockPrisma.marketingCampaign.create.mockResolvedValue({
        id: 'camp-1',
        name: 'Q4 Launch',
        objective: CAMPAIGN_OBJECTIVE.PRODUCT_LAUNCH,
        status: MARKETING_CAMPAIGN_STATUS.DRAFT,
      });

      const result = await service.createCampaign('org-1', 'user-1', {
        name: 'Q4 Launch',
        objective: CAMPAIGN_OBJECTIVE.PRODUCT_LAUNCH,
        channels: [MARKETING_CHANNEL.EMAIL, MARKETING_CHANNEL.WHATSAPP],
      });

      expect(result.id).toBe('camp-1');
      expect(mockPrisma.marketingCampaign.create).toHaveBeenCalled();
      expect(mockPrisma.marketingCampaignChannel.create).toHaveBeenCalledTimes(2);
      expect(mockPrisma.marketingCampaignEvent.create).toHaveBeenCalled();
    });

    it('should throw ForbiddenException if user does not belong to organisation', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);

      await expect(
        service.createCampaign('org-1', 'user-unauth', {
          name: 'Unauthorized',
          objective: CAMPAIGN_OBJECTIVE.LEAD_GENERATION,
          channels: [MARKETING_CHANNEL.EMAIL],
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('updateCampaign', () => {
    it('should reject updates to completed or cancelled campaigns', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-1',
        status: MARKETING_CAMPAIGN_STATUS.COMPLETED,
        campaignChannels: [],
      });

      await expect(
        service.updateCampaign('org-1', 'camp-1', { name: 'New Name' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('scheduleCampaign', () => {
    it('should reject scheduling if campaign requires approval and is not approved', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-1',
        requiresApproval: true,
        approvalStatus: MARKETING_APPROVAL_STATUS.PENDING,
        campaignChannels: [],
      });

      const futureDate = new Date(Date.now() + 86400000).toISOString();
      await expect(
        service.scheduleCampaign('org-1', 'camp-1', { scheduledAt: futureDate }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should schedule campaign successfully when approved', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-1',
        requiresApproval: true,
        approvalStatus: MARKETING_APPROVAL_STATUS.APPROVED,
        campaignChannels: [],
      });
      mockPrisma.marketingCampaign.update.mockResolvedValue({
        id: 'camp-1',
        status: MARKETING_CAMPAIGN_STATUS.SCHEDULED,
      });

      const futureDate = new Date(Date.now() + 86400000).toISOString();
      const res = await service.scheduleCampaign('org-1', 'camp-1', { scheduledAt: futureDate });
      expect(res.status).toBe(MARKETING_CAMPAIGN_STATUS.SCHEDULED);
    });
  });

  describe('duplicateCampaign', () => {
    it('should reset telemetry, status to draft, and not carry over stale recipients', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-old',
        name: 'Original',
        objective: CAMPAIGN_OBJECTIVE.LEAD_GENERATION,
        channels: [MARKETING_CHANNEL.EMAIL],
        campaignChannels: [],
        totalRecipientsCount: 500,
        sentCount: 500,
        actualSpend: 1200,
      });

      mockPrisma.marketingCampaign.create.mockImplementation(({ data }: any) => Promise.resolve({ id: 'camp-new', ...data }));

      const cloned = await service.duplicateCampaign('org-1', 'user-1', 'camp-old', {});
      expect(cloned.status).toBe(MARKETING_CAMPAIGN_STATUS.DRAFT);
      expect(cloned.totalRecipientsCount).toBe(0);
      expect(cloned.sentCount).toBe(0);
      expect(cloned.actualSpend).toBe(0);
      expect(cloned.clonedFromId).toBe('camp-old');
    });
  });

  describe('pause & resume & cancel', () => {
    it('should pause a running campaign', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-1',
        status: MARKETING_CAMPAIGN_STATUS.RUNNING,
        campaignChannels: [],
      });
      mockPrisma.marketingCampaign.update.mockResolvedValue({
        id: 'camp-1',
        status: MARKETING_CAMPAIGN_STATUS.PAUSED,
      });

      const res = await service.pauseCampaign('org-1', 'camp-1');
      expect(res.status).toBe(MARKETING_CAMPAIGN_STATUS.PAUSED);
    });

    it('should resume a paused campaign', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-1',
        status: MARKETING_CAMPAIGN_STATUS.PAUSED,
        campaignChannels: [],
      });
      mockPrisma.marketingCampaign.update.mockResolvedValue({
        id: 'camp-1',
        status: MARKETING_CAMPAIGN_STATUS.RUNNING,
      });

      const res = await service.resumeCampaign('org-1', 'camp-1');
      expect(res.status).toBe(MARKETING_CAMPAIGN_STATUS.RUNNING);
    });

    it('should cancel a campaign', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-1',
        status: MARKETING_CAMPAIGN_STATUS.RUNNING,
        campaignChannels: [],
      });
      mockPrisma.marketingCampaign.update.mockResolvedValue({
        id: 'camp-1',
        status: MARKETING_CAMPAIGN_STATUS.CANCELLED,
      });

      const res = await service.cancelCampaign('org-1', 'camp-1', 'Budget cut');
      expect(res.status).toBe(MARKETING_CAMPAIGN_STATUS.CANCELLED);
    });
  });
});
