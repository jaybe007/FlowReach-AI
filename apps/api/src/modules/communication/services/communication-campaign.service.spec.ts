import { Test, TestingModule } from '@nestjs/testing';
import { CommunicationCampaignService } from './communication-campaign.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { CommunicationSequenceService } from './communication-sequence.service';
import { CommunicationGatewayService } from './communication-gateway.service';
import { ApprovalService } from '../../approvals/services/approval.service';
import { CommunicationChannel } from '@flowreach/shared';

describe('CommunicationCampaignService', () => {
  let service: CommunicationCampaignService;
  let approvalService: ApprovalService;

  const mockPrisma = {
    communicationCampaign: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    communicationCampaignStep: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    communicationCampaignLead: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
    lead: {
      findMany: jest.fn(),
    },
  };

  const mockSequenceService = {
    renderTemplate: jest.fn((tmpl) => tmpl),
  };

  const mockGatewayService = {
    sendMessage: jest.fn(),
  };

  const mockApprovalService = {
    createApproval: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommunicationCampaignService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CommunicationSequenceService, useValue: mockSequenceService },
        { provide: CommunicationGatewayService, useValue: mockGatewayService },
        { provide: ApprovalService, useValue: mockApprovalService },
      ],
    }).compile();

    service = module.get<CommunicationCampaignService>(CommunicationCampaignService);
    approvalService = module.get<ApprovalService>(ApprovalService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create campaign and initialize standard steps', async () => {
    mockPrisma.communicationCampaign.create.mockResolvedValueOnce({
      id: 'camp-1',
      name: 'Q4 Health Tech Drive',
      status: 'draft',
    });
    mockPrisma.communicationCampaignStep.create.mockResolvedValue({ id: 'step-1' });
    mockPrisma.communicationCampaign.findFirst.mockResolvedValueOnce({
      id: 'camp-1',
      name: 'Q4 Health Tech Drive',
      steps: [{ id: 's-1' }, { id: 's-2' }, { id: 's-3' }, { id: 's-4' }, { id: 's-5' }, { id: 's-6' }],
      campaignLeads: [],
      _count: { campaignLeads: 0 },
    });

    const result = await service.createCampaign('org-1', 'user-1', {
      name: 'Q4 Health Tech Drive',
      primaryChannel: CommunicationChannel.EMAIL,
    });

    expect(result.id).toBe('camp-1');
    expect(mockPrisma.communicationCampaignStep.create).toHaveBeenCalledTimes(6);
  });

  it('should require human approval when launching campaign', async () => {
    mockPrisma.communicationCampaign.findFirst.mockResolvedValueOnce({
      id: 'camp-1',
      name: 'Launchable Campaign',
      channels: ['email'],
      steps: [{ id: 's-1', stepNumber: 1 }],
      _count: { campaignLeads: 10 },
    });
    mockApprovalService.createApproval.mockResolvedValueOnce({ id: 'approval-999' });
    mockPrisma.communicationCampaign.update.mockResolvedValueOnce({
      id: 'camp-1',
      status: 'paused',
    });

    const launchResult = await service.launchCampaign('org-1', 'user-1', 'camp-1');

    expect(launchResult.requiresApproval).toBe(true);
    expect(launchResult.approvalId).toBe('approval-999');
    expect(mockApprovalService.createApproval).toHaveBeenCalledWith(
      'org-1',
      'user-1',
      expect.objectContaining({
        actionType: 'launch_outreach_campaign',
        riskCategory: 'category_c_high_impact',
      }),
    );
  });
});
