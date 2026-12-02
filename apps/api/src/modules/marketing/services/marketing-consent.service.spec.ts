import { Test, TestingModule } from '@nestjs/testing';
import { MarketingConsentService } from './marketing-consent.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { MARKETING_CHANNEL } from '@flowreach/shared';

describe('MarketingConsentService', () => {
  let service: MarketingConsentService;

  const mockPrisma = {
    communicationSuppression: {
      findFirst: jest.fn(),
      upsert: jest.fn(),
    },
    communicationConsent: {
      findFirst: jest.fn(),
      upsert: jest.fn(),
    },
    lead: {
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MarketingConsentService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MarketingConsentService>(MarketingConsentService);
  });

  describe('verifyEligibility', () => {
    it('should return ineligible if identifier is empty or missing', async () => {
      const res = await service.verifyEligibility('org-1', MARKETING_CHANNEL.EMAIL, '');
      expect(res.eligible).toBe(false);
      expect(res.reason).toBe('missing_identifier');
    });

    it('should return ineligible if recipient is on suppression list', async () => {
      mockPrisma.communicationSuppression.findFirst.mockResolvedValue({
        id: 'supp-1',
        reason: 'User opted out',
      });

      const res = await service.verifyEligibility('org-1', MARKETING_CHANNEL.EMAIL, 'test@example.com');
      expect(res.eligible).toBe(false);
      expect(res.reason).toBe('suppressed');
    });

    it('should return ineligible if recipient explicitly opted out in consent table', async () => {
      mockPrisma.communicationSuppression.findFirst.mockResolvedValue(null);
      mockPrisma.communicationConsent.findFirst.mockResolvedValue({
        optInStatus: 'opted_out',
      });

      const res = await service.verifyEligibility('org-1', MARKETING_CHANNEL.SMS, '+2348012345678');
      expect(res.eligible).toBe(false);
      expect(res.reason).toBe('opted_out');
    });

    it('should return eligible if clean and unsuppressed', async () => {
      mockPrisma.communicationSuppression.findFirst.mockResolvedValue(null);
      mockPrisma.communicationConsent.findFirst.mockResolvedValue(null);
      mockPrisma.lead.findFirst.mockResolvedValue({ isSuppressed: false });

      const res = await service.verifyEligibility('org-1', MARKETING_CHANNEL.EMAIL, 'clean@enterprise.com', 'lead-1');
      expect(res.eligible).toBe(true);
      expect(res.reason).toBe('eligible');
    });
  });

  describe('hasOptOutIntent', () => {
    it('should detect stop and unsubscribe keywords', () => {
      expect(service.hasOptOutIntent('Please stop sending messages')).toBe(true);
      expect(service.hasOptOutIntent('UNSUBSCRIBE')).toBe(true);
      expect(service.hasOptOutIntent('Can you tell me more about your pricing?')).toBe(false);
    });
  });

  describe('processUnsubscribe', () => {
    it('should upsert both suppression and consent records', async () => {
      mockPrisma.communicationSuppression.upsert.mockResolvedValue({});
      mockPrisma.communicationConsent.upsert.mockResolvedValue({});

      await service.processUnsubscribe('org-1', MARKETING_CHANNEL.EMAIL, 'optout@test.com', 'User clicked opt-out');

      expect(mockPrisma.communicationSuppression.upsert).toHaveBeenCalled();
      expect(mockPrisma.communicationConsent.upsert).toHaveBeenCalled();
    });
  });
});
