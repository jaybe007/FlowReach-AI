import { Test, TestingModule } from '@nestjs/testing';
import { SalesClosingService } from './sales-closing.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { OpportunityStatus, OnboardingStatus } from '@flowreach/shared';
import { BadRequestException } from '@nestjs/common';

describe('SalesClosingService', () => {
  let service: SalesClosingService;

  const mockPrisma = {
    salesOpportunity: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    salesOpportunityHistory: {
      create: jest.fn(),
    },
    lead: {
      update: jest.fn(),
    },
    salesOnboardingRecord: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesClosingService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<SalesClosingService>(SalesClosingService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should successfully close deal as WON and automatically trigger customer onboarding', async () => {
    const opp = {
      id: 'opp-won-1',
      organisationId: 'org-1',
      leadId: 'lead-1',
      name: 'Major Cloud Deployment',
      estimatedValue: 45000,
      currency: 'USD',
      status: OpportunityStatus.OPEN,
      stageId: 'stage-prop-sent',
      assignedUserId: 'rep-1',
      pipeline: {
        stages: [
          { id: 'stage-prop-sent', name: 'Proposal Sent', isWon: false, isLost: false },
          { id: 'stage-won', name: 'Won', isWon: true, isLost: false },
        ],
      },
    };

    mockPrisma.salesOpportunity.findFirst.mockResolvedValue(opp);
    mockPrisma.salesOpportunity.update.mockResolvedValue({ ...opp, status: OpportunityStatus.WON, winProbability: 100 });
    mockPrisma.salesOpportunityHistory.create.mockResolvedValue({});
    mockPrisma.lead.update.mockResolvedValue({});
    mockPrisma.salesOnboardingRecord.create.mockResolvedValue({
      id: 'onb-1',
      status: OnboardingStatus.PENDING_HANDOVER,
    });

    const result = await service.closeDeal('org-1', 'user-1', 'opp-won-1', {
      status: OpportunityStatus.WON,
      notes: 'Customer accepted enterprise quotation QT-2026-0010',
    });

    expect(result.opportunity.status).toBe(OpportunityStatus.WON);
    expect((result as any).onboardingRecord).toBeDefined();

    // Verify lead status updated to customer
    expect(mockPrisma.lead.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'lead-1' },
        data: { status: 'customer' },
      }),
    );

    // Verify onboarding record created
    expect(mockPrisma.salesOnboardingRecord.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          organisationId: 'org-1',
          opportunityId: 'opp-won-1',
          leadId: 'lead-1',
          status: OnboardingStatus.PENDING_HANDOVER,
        }),
      }),
    );
  });

  it('should require a lossReason when closing a deal as LOST', async () => {
    const opp = {
      id: 'opp-lost-1',
      organisationId: 'org-1',
      leadId: 'lead-2',
      status: OpportunityStatus.OPEN,
      pipeline: { stages: [] },
    };

    mockPrisma.salesOpportunity.findFirst.mockResolvedValue(opp);

    await expect(
      service.closeDeal('org-1', 'user-1', 'opp-lost-1', {
        status: OpportunityStatus.LOST,
        lossReason: '', // Empty reason should fail
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should close deal as LOST when valid loss reason is supplied', async () => {
    const opp = {
      id: 'opp-lost-2',
      organisationId: 'org-1',
      leadId: 'lead-3',
      estimatedValue: 12000,
      status: OpportunityStatus.OPEN,
      stageId: 'stage-neg',
      pipeline: {
        stages: [
          { id: 'stage-neg', name: 'Negotiation', isWon: false, isLost: false },
          { id: 'stage-lost', name: 'Lost', isWon: false, isLost: true },
        ],
      },
    };

    mockPrisma.salesOpportunity.findFirst.mockResolvedValue(opp);
    mockPrisma.salesOpportunity.update.mockResolvedValue({ ...opp, status: OpportunityStatus.LOST, winProbability: 0 });
    mockPrisma.salesOpportunityHistory.create.mockResolvedValue({});

    const result = await service.closeDeal('org-1', 'user-1', 'opp-lost-2', {
      status: OpportunityStatus.LOST,
      lossReason: 'pricing_too_high',
      lossCompetitor: 'Legacy Vendor',
      lossFeedback: 'Could not match multi-year discount',
    });

    expect(result.opportunity.status).toBe(OpportunityStatus.LOST);
    expect(mockPrisma.salesOpportunity.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'opp-lost-2' },
        data: expect.objectContaining({
          status: OpportunityStatus.LOST,
          lossReason: 'pricing_too_high',
          lossCompetitor: 'Legacy Vendor',
        }),
      }),
    );
  });
});
