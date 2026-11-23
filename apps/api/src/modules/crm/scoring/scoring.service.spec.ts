import { Test, TestingModule } from '@nestjs/testing';
import { ScoringService } from './scoring.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { NotFoundException } from '@nestjs/common';

describe('ScoringService', () => {
  let service: ScoringService;
  let prisma: any;

  const mockOrgId = 'org-current-cloud-1';

  const mockIcp = {
    id: 'icp-1',
    organisationId: mockOrgId,
    name: 'Default Enterprise ICP Profile',
    isDefault: true,
    targetIndustries: ['FINANCIAL_SERVICES', 'REAL_ESTATE', 'ENERGY', 'INFORMATION_TECHNOLOGY'],
    targetCountries: ['NG', 'GB', 'US'],
    businessSizes: ['11-50 employees', '51-200 employees'],
    requireWebsite: true,
    requirePhone: true,
    scoringWeights: {
      industryFit: 30,
      geographicFit: 25,
      websiteOnline: 15,
      decisionMakerContact: 15,
      companySize: 15,
    },
  };

  const mockLead = {
    id: 'lead-test-1',
    organisationId: mockOrgId,
    businessName: 'Apex Commercial Bank',
    industry: 'FINANCIAL_SERVICES',
    countryCode: 'NG',
    city: 'Lagos',
    website: 'https://apexbank.com',
    businessPhone: '+2348012345678',
    businessEmail: 'corporate@apexbank.com',
    contacts: [{ id: 'c1', firstName: 'Tunde', lastName: 'Bakare', jobTitle: 'Managing Director' }],
    businessProfile: { employeeCountRange: '51-200 employees' },
  };

  beforeEach(async () => {
    prisma = {
      idealCustomerProfile: {
        findFirst: jest.fn().mockResolvedValue(mockIcp),
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'icp-new', ...data })),
        update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ ...mockIcp, ...data })),
      },
      lead: {
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'lead-test-1' && where.organisationId === mockOrgId) {
            return Promise.resolve(mockLead);
          }
          return Promise.resolve(null);
        }),
        update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ ...mockLead, ...data })),
      },
      leadQualificationAssessment: {
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'assess-1', ...data })),
      },
      customerInteraction: {
        create: jest.fn().mockResolvedValue({ id: 'inter-1' }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScoringService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue(undefined), // Test deterministic fallback
          },
        },
      ],
    }).compile();

    service = module.get<ScoringService>(ScoringService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('calculateLeadScore', () => {
    it('should calculate high lead score when company matches ICP criteria perfectly', async () => {
      const result = await service.calculateLeadScore(mockOrgId, 'lead-test-1');

      expect(result).toBeDefined();
      expect(result.leadScore).toBeGreaterThanOrEqual(70);
      expect(result.scoreClassification).toBe('good');
      expect(prisma.lead.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException if lead does not exist', async () => {
      await expect(service.calculateLeadScore(mockOrgId, 'lead-unknown')).rejects.toThrow(NotFoundException);
    });
  });

  describe('qualifyLeadWithAI', () => {
    it('should generate BANT qualification using deterministic rule assessment when LLM is offline', async () => {
      const assessment = await service.qualifyLeadWithAI(
        mockOrgId,
        'lead-test-1',
        'Introductory qualification discussion',
      );

      expect(assessment).toBeDefined();
      expect(assessment.overallScore).toBeGreaterThan(0);
      expect(prisma.leadQualificationAssessment.create).toHaveBeenCalled();
    });
  });
});
