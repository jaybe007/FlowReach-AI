import { Test, TestingModule } from '@nestjs/testing';
import { CommunicationComplianceService } from './communication-compliance.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { CommunicationChannel } from '@flowreach/shared';

describe('CommunicationComplianceService', () => {
  let service: CommunicationComplianceService;

  const mockPrisma = {
    communicationSuppression: {
      findFirst: jest.fn(),
      create: jest.fn(),
      deleteMany: jest.fn(),
      findMany: jest.fn(),
    },
    communicationConsent: {
      upsert: jest.fn(),
    },
    lead: {
      findMany: jest.fn(),
    },
    communicationCampaignLead: {
      updateMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommunicationComplianceService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CommunicationComplianceService>(CommunicationComplianceService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return true if target is in suppression list', async () => {
    mockPrisma.communicationSuppression.findFirst.mockResolvedValueOnce({
      id: 'sup-1',
      identifier: 'unsub@company.com',
      channel: 'email',
    });

    const suppressed = await service.isSuppressed(
      'org-1',
      CommunicationChannel.EMAIL,
      'unsub@company.com',
    );
    expect(suppressed).toBe(true);
  });

  it('should return false if target is not suppressed', async () => {
    mockPrisma.communicationSuppression.findFirst.mockResolvedValueOnce(null);

    const suppressed = await service.isSuppressed(
      'org-1',
      CommunicationChannel.EMAIL,
      'valid@company.com',
    );
    expect(suppressed).toBe(false);
  });

  it('should detect opt-out keywords correctly', () => {
    expect(service.isOptOutMessage('STOP')).toBe(true);
    expect(service.isOptOutMessage('Please unsubscribe me')).toBe(true);
    expect(service.isOptOutMessage('CANCEL')).toBe(true);
    expect(service.isOptOutMessage('Can you tell me more about pricing?')).toBe(false);
  });

  it('should add suppression and halt active campaigns for address', async () => {
    mockPrisma.communicationSuppression.findFirst.mockResolvedValueOnce(null);
    mockPrisma.communicationSuppression.create.mockResolvedValueOnce({
      id: 'sup-1',
      organisationId: 'org-1',
      identifier: 'stop@company.com',
      channel: 'email',
      reason: 'User opted out',
    });
    mockPrisma.lead.findMany.mockResolvedValueOnce([{ id: 'lead-1' }]);
    mockPrisma.communicationCampaignLead.updateMany.mockResolvedValueOnce({ count: 1 });

    const result = await service.addSuppression('org-1', {
      channel: CommunicationChannel.EMAIL,
      targetAddress: 'stop@company.com',
      reason: 'User opted out',
    });

    expect(result.identifier).toBe('stop@company.com');
    expect(mockPrisma.communicationSuppression.create).toHaveBeenCalled();
    expect(mockPrisma.communicationCampaignLead.updateMany).toHaveBeenCalledWith({
      where: {
        leadId: { in: ['lead-1'] },
        status: { in: ['enrolled', 'in_progress'] },
      },
      data: {
        status: 'unsubscribed',
      },
    });
  });
});
