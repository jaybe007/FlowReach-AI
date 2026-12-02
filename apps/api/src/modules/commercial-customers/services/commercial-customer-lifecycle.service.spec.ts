import { Test, TestingModule } from '@nestjs/testing';
import { CommercialCustomerLifecycleService } from './commercial-customer-lifecycle.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import {
  COMMERCIAL_LIFECYCLE_STATUS,
  RoleCode,
} from '@flowreach/shared';
import { BadRequestException, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';

describe('CommercialCustomerLifecycleService', () => {
  let service: CommercialCustomerLifecycleService;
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
        findMany: jest.fn(),
      },
      role: {
        findFirst: jest.fn(),
        create: jest.fn(),
      },
      userRole: {
        findFirst: jest.fn(),
        create: jest.fn(),
        deleteMany: jest.fn(),
      },
      organisationMember: {
        findFirst: jest.fn(),
      },
      $transaction: jest.fn((callback) => callback(prisma)),
    };

    auditService = {
      log: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommercialCustomerLifecycleService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<CommercialCustomerLifecycleService>(CommercialCustomerLifecycleService);
  });

  describe('createProfile', () => {
    it('should create a new commercial customer profile successfully', async () => {
      prisma.organisation.findUnique.mockResolvedValue({ id: 'org-1', name: 'Acme Global', countryCode: 'NG', currency: 'USD' });
      prisma.commercialCustomerProfile.findUnique.mockResolvedValue(null);
      prisma.commercialCustomerProfile.create.mockResolvedValue({
        id: 'prof-1',
        organisationId: 'org-1',
        companyLegalName: 'Acme Global Ltd',
        billingEmail: 'billing@acme.com',
        billingContactName: 'John Doe',
        billingAddressLine1: '12 Marina St',
        city: 'Lagos',
        countryCode: 'NG',
        preferredCurrency: 'USD',
        lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ONBOARDING,
        onboardingStage: 5,
        verificationStatus: 'PENDING',
      });

      const res = await service.createProfile('org-1', {
        companyLegalName: 'Acme Global Ltd',
        billingEmail: 'billing@acme.com',
        billingContactName: 'John Doe',
        billingAddressLine1: '12 Marina St',
        city: 'Lagos',
      }, 'user-1');

      expect(res.companyLegalName).toBe('Acme Global Ltd');
      expect(prisma.customerLifecycleAudit.create).toHaveBeenCalled();
      expect(auditService.log).toHaveBeenCalled();
    });

    it('should throw ConflictException if profile already exists', async () => {
      prisma.organisation.findUnique.mockResolvedValue({ id: 'org-1' });
      prisma.commercialCustomerProfile.findUnique.mockResolvedValue({ id: 'prof-1' });

      await expect(
        service.createProfile('org-1', {
          companyLegalName: 'Acme Global Ltd',
          billingEmail: 'billing@acme.com',
          billingContactName: 'John Doe',
          billingAddressLine1: '12 Marina St',
          city: 'Lagos',
        }, 'user-1'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('transitionState', () => {
    it('should allow valid transition from ONBOARDING to ACTIVE', async () => {
      prisma.commercialCustomerProfile.findUnique.mockResolvedValue({
        id: 'prof-1',
        organisationId: 'org-1',
        lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ONBOARDING,
      });

      prisma.commercialCustomerProfile.update.mockResolvedValue({
        id: 'prof-1',
        organisationId: 'org-1',
        lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ACTIVE,
      });

      const res = await service.transitionState('org-1', {
        toState: COMMERCIAL_LIFECYCLE_STATUS.ACTIVE,
        triggerReason: 'Completed onboarding questionnaire',
      });

      expect(res.lifecycleStatus).toBe(COMMERCIAL_LIFECYCLE_STATUS.ACTIVE);
      expect(prisma.customerLifecycleAudit.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            fromState: COMMERCIAL_LIFECYCLE_STATUS.ONBOARDING,
            toState: COMMERCIAL_LIFECYCLE_STATUS.ACTIVE,
          }),
        }),
      );
    });

    it('should reject invalid lifecycle transition from PENDING_REGISTRATION to ACTIVE', async () => {
      prisma.commercialCustomerProfile.findUnique.mockResolvedValue({
        id: 'prof-1',
        organisationId: 'org-1',
        lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.PENDING_REGISTRATION,
      });

      await expect(
        service.transitionState('org-1', {
          toState: COMMERCIAL_LIFECYCLE_STATUS.ACTIVE,
          triggerReason: 'Illegal jump',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('suspendAccount & reactivateAccount', () => {
    it('should transition ACTIVE to SUSPENDED with reason', async () => {
      prisma.commercialCustomerProfile.findUnique.mockResolvedValue({
        id: 'prof-1',
        organisationId: 'org-1',
        lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ACTIVE,
      });

      prisma.commercialCustomerProfile.update.mockResolvedValue({
        id: 'prof-1',
        organisationId: 'org-1',
        lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.SUSPENDED,
        suspensionReason: 'Overdue commercial balance',
      });

      const res = await service.suspendAccount('org-1', 'Overdue commercial balance', 'admin-1');
      expect(res.lifecycleStatus).toBe(COMMERCIAL_LIFECYCLE_STATUS.SUSPENDED);
    });

    it('should transition SUSPENDED to ACTIVE upon reactivation', async () => {
      prisma.commercialCustomerProfile.findUnique.mockResolvedValue({
        id: 'prof-1',
        organisationId: 'org-1',
        lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.SUSPENDED,
      });

      prisma.commercialCustomerProfile.update.mockResolvedValue({
        id: 'prof-1',
        organisationId: 'org-1',
        lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ACTIVE,
      });

      const res = await service.reactivateAccount('org-1', 'Settled invoice', 'admin-1');
      expect(res.lifecycleStatus).toBe(COMMERCIAL_LIFECYCLE_STATUS.ACTIVE);
    });
  });

  describe('transferOwnership', () => {
    it('should transfer ownership with valid confirmation code and active member', async () => {
      prisma.role.findFirst.mockResolvedValue({ id: 'role-owner', code: RoleCode.ORG_OWNER });
      prisma.userRole.findFirst.mockResolvedValue({ id: 'ur-1', userId: 'owner-1', roleId: 'role-owner' });
      prisma.organisationMember.findFirst.mockResolvedValue({ id: 'mem-2', userId: 'target-user', status: 'active' });

      const res = await service.transferOwnership('org-1', 'owner-1', {
        newOwnerUserId: 'target-user',
        transferReason: 'Executive handover',
        confirmationCode: 'CONFIRM-TRANSFER',
      });

      expect(res.status).toBe('TRANSFERRED');
      expect(res.newOwnerId).toBe('target-user');
      expect(auditService.log).toHaveBeenCalled();
    });

    it('should reject ownership transfer if confirmation code is invalid', async () => {
      prisma.role.findFirst.mockResolvedValue({ id: 'role-owner', code: RoleCode.ORG_OWNER });
      prisma.userRole.findFirst.mockResolvedValue({ id: 'ur-1', userId: 'owner-1', roleId: 'role-owner' });
      prisma.organisationMember.findFirst.mockResolvedValue({ id: 'mem-2', userId: 'target-user', status: 'active' });

      await expect(
        service.transferOwnership('org-1', 'owner-1', {
          newOwnerUserId: 'target-user',
          transferReason: 'Executive handover',
          confirmationCode: 'WRONG-CODE',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject ownership transfer if non-owner attempts it', async () => {
      prisma.role.findFirst.mockResolvedValue({ id: 'role-owner', code: RoleCode.ORG_OWNER });
      prisma.userRole.findFirst.mockResolvedValue(null); // caller is not owner

      await expect(
        service.transferOwnership('org-1', 'impostor-1', {
          newOwnerUserId: 'target-user',
          transferReason: 'Illicit transfer',
          confirmationCode: 'CONFIRM-TRANSFER',
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
