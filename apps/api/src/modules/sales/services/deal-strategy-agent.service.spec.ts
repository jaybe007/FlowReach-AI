import { Test, TestingModule } from '@nestjs/testing';
import { DealStrategyAgentService } from './deal-strategy-agent.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';

describe('DealStrategyAgentService', () => {
  let service: DealStrategyAgentService;

  const mockPrisma = {
    salesOpportunity: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue(undefined), // No OpenAI key to test deterministic engine
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DealStrategyAgentService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<DealStrategyAgentService>(DealStrategyAgentService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should evaluate grounded deal parameters and calculate viability score', async () => {
    mockPrisma.salesOpportunity.findFirst.mockResolvedValue({
      id: 'opp-100',
      name: 'Global Enterprise Expansion',
      estimatedValue: 50000,
      currency: 'USD',
      budget: 60000,
      requirements: ['Multichannel integration', 'Dedicated tenant SLA', 'Telegram bot assistant'],
      competitors: ['VendorX'],
      expectedCloseDate: new Date(Date.now() + 30 * 24 * 3600 * 1000), // In 30 days
      stage: { name: 'Proposal Sent', winProbability: 70 },
      lead: {
        contacts: [
          { isPrimary: true, fullName: 'Sarah Connor', jobTitle: 'Chief Technology Officer' },
        ],
      },
      quotations: [{ status: 'approved' }],
      negotiations: [],
    });

    mockPrisma.salesOpportunity.update.mockResolvedValue({});

    const assessment = await service.assessOpportunity('org-1', 'opp-100');

    expect(assessment.opportunityId).toBe('opp-100');
    expect(assessment.score).toBeGreaterThan(60);
    expect(assessment.confidence).toBeGreaterThan(60);
    expect(assessment.keyStrengths.length).toBeGreaterThan(0);
    expect(assessment.objectionRisks.some((r) => r.includes('VendorX'))).toBe(true);
    expect(assessment.recommendedWinStrategies.length).toBeGreaterThan(0);

    // Verify opportunity was updated with calculated scores
    expect(mockPrisma.salesOpportunity.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'opp-100' },
        data: expect.objectContaining({
          opportunityScore: assessment.score,
          scoreConfidence: assessment.confidence,
        }),
      }),
    );
  });

  it('should flag missing decision makers and missing budget as deal risks', async () => {
    mockPrisma.salesOpportunity.findFirst.mockResolvedValue({
      id: 'opp-200',
      name: 'Unqualified Deal',
      estimatedValue: 20000,
      currency: 'USD',
      budget: null, // No budget
      requirements: [], // No requirements
      competitors: [],
      expectedCloseDate: null,
      stage: { name: 'New Prospect', winProbability: 5 },
      lead: {
        contacts: [], // No contacts
      },
      quotations: [],
      negotiations: [],
    });

    mockPrisma.salesOpportunity.update.mockResolvedValue({});

    const assessment = await service.assessOpportunity('org-1', 'opp-200');

    expect(assessment.score).toBeLessThan(40);
    expect(assessment.missingInformation.some((m) => m.includes('decision-maker'))).toBe(true);
    expect(assessment.missingInformation.some((m) => m.includes('budget'))).toBe(true);
    expect(assessment.objectionRisks.some((r) => r.includes('budget holder'))).toBe(true);
  });
});
