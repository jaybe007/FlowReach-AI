import { Test, TestingModule } from '@nestjs/testing';
import { CommercialOnboardingService } from './commercial-onboarding.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import {
  CUSTOMER_ONBOARDING_STAGES,
  COMMERCIAL_LIFECYCLE_STATUS,
} from '@flowreach/shared';
import { BadRequestException } from '@nestjs/common';

describe('CommercialOnboardingService', () => {
  let service: CommercialOnboardingService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      organisation: {
        findUnique: jest.fn(),
      },
      commercialCustomerProfile: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      customerLifecycleAudit: {
        create: jest.fn(),
      },
    };

    auditService = {
      log: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommercialOnboardingService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<CommercialOnboardingService>(CommercialOnboardingService);
  });

  it('should return initial onboarding progress for stage 1', async () => {
    prisma.commercialCustomerProfile.findUnique.mockResolvedValue({
      id: 'prof-1',
      organisationId: 'org-1',
      onboardingStage: 1,
      onboardingCompletedAt: null,
    });

    const res = await service.getOnboardingProgress('org-1');

    expect(res.currentStage).toBe(1);
    expect(res.isCompleted).toBe(false);
    expect(res.stageProgress).toHaveLength(9);
    expect(res.stageProgress[0].completed).toBe(true);
    expect(res.stageProgress[1].completed).toBe(false);
  });

  it('should advance onboarding step and update metadata', async () => {
    prisma.commercialCustomerProfile.findUnique.mockResolvedValue({
      id: 'prof-1',
      organisationId: 'org-1',
      onboardingStage: 3,
      metadata: {},
      lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ONBOARDING,
    });

    prisma.commercialCustomerProfile.update.mockResolvedValue({
      id: 'prof-1',
      organisationId: 'org-1',
      onboardingStage: 5,
      metadata: { stage_5_data: { taxId: 'TAX-123' } },
      lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ONBOARDING,
    });

    const res = await service.advanceOnboardingStep('org-1', {
      stage: 5,
      data: { taxId: 'TAX-123' },
    }, 'user-1');

    expect(prisma.commercialCustomerProfile.update).toHaveBeenCalled();
    expect(auditService.log).toHaveBeenCalled();
  });

  it('should transition to ACTIVE when stage 9 is completed', async () => {
    prisma.commercialCustomerProfile.findUnique.mockResolvedValue({
      id: 'prof-1',
      organisationId: 'org-1',
      onboardingStage: 8,
      metadata: {},
      lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ONBOARDING,
    });

    prisma.commercialCustomerProfile.update.mockResolvedValue({
      id: 'prof-1',
      organisationId: 'org-1',
      onboardingStage: 9,
      onboardingCompletedAt: new Date(),
      lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ACTIVE,
    });

    const res = await service.completeOnboarding('org-1', 'user-1');

    expect(prisma.commercialCustomerProfile.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          onboardingStage: 9,
          lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ACTIVE,
        }),
      }),
    );
    expect(prisma.customerLifecycleAudit.create).toHaveBeenCalled();
  });

  it('should throw BadRequestException if stage is invalid', async () => {
    await expect(
      service.advanceOnboardingStep('org-1', {
        stage: 15,
        data: {},
      }, 'user-1'),
    ).rejects.toThrow(BadRequestException);
  });
});
