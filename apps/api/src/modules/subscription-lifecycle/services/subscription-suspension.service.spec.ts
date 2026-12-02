// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION SUSPENSION SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { SubscriptionSuspensionService } from './subscription-suspension.service';
import { SubscriptionProvisioningService } from './subscription-provisioning.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { SUBSCRIPTION_STATUS } from '@flowreach/shared';
import { BadRequestException } from '@nestjs/common';

describe('SubscriptionSuspensionService', () => {
  let service: SubscriptionSuspensionService;
  let prisma: any;
  let auditService: any;
  let provisioningService: any;

  beforeEach(async () => {
    prisma = {
      saasSubscription: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      saasSubscriptionHistory: {
        create: jest.fn(),
      },
      $transaction: jest.fn((cb) => cb(prisma)),
    };

    auditService = {
      log: jest.fn(),
    };

    provisioningService = {
      provisionSubscription: jest.fn().mockResolvedValue({ success: true }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionSuspensionService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
        { provide: SubscriptionProvisioningService, useValue: provisioningService },
      ],
    }).compile();

    service = module.get<SubscriptionSuspensionService>(SubscriptionSuspensionService);
  });

  describe('suspendSubscription', () => {
    it('should administratively suspend subscription and record mandatory reason', async () => {
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-susp-1',
        organisationId: 'org-1',
        planId: 'plan-1',
        status: SUBSCRIPTION_STATUS.ACTIVE,
      });

      prisma.saasSubscription.update.mockResolvedValue({
        id: 'sub-susp-1',
        status: SUBSCRIPTION_STATUS.SUSPENDED,
      });

      const result = await service.suspendSubscription('sub-susp-1', {
        reason: 'Payment default on recurring commercial agreement',
      }, { userId: 'admin-1' });

      expect(result.success).toBe(true);
      expect(result.status).toBe(SUBSCRIPTION_STATUS.SUSPENDED);
      expect(prisma.saasSubscription.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'sub-susp-1' },
          data: expect.objectContaining({
            status: SUBSCRIPTION_STATUS.SUSPENDED,
            suspensionReason: 'Payment default on recurring commercial agreement',
          }),
        }),
      );
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'subscription.suspended' }),
      );
    });

    it('should throw BadRequestException if already suspended', async () => {
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-already-susp',
        status: SUBSCRIPTION_STATUS.SUSPENDED,
      });

      await expect(
        service.suspendSubscription('sub-already-susp', { reason: 'Test' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('reactivateSubscription', () => {
    it('should reactivate suspended subscription and re-provision workflow quotas', async () => {
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-reactivate-1',
        organisationId: 'org-1',
        planId: 'plan-1',
        status: SUBSCRIPTION_STATUS.SUSPENDED,
      });

      prisma.saasSubscription.update.mockResolvedValue({
        id: 'sub-reactivate-1',
        status: SUBSCRIPTION_STATUS.ACTIVE,
      });

      const result = await service.reactivateSubscription('sub-reactivate-1', {
        reason: 'Payment issue resolved by finance team',
      }, { userId: 'admin-1' });

      expect(result.success).toBe(true);
      expect(result.status).toBe(SUBSCRIPTION_STATUS.ACTIVE);
      expect(provisioningService.provisionSubscription).toHaveBeenCalledWith('sub-reactivate-1', {
        userId: 'admin-1',
        force: true,
      });
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'subscription.reactivated' }),
      );
    });

    it('should throw BadRequestException if subscription is not suspended', async () => {
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-active',
        status: SUBSCRIPTION_STATUS.ACTIVE,
      });

      await expect(
        service.reactivateSubscription('sub-active', { reason: 'Test' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('terminateSubscription', () => {
    it('should permanently terminate subscription', async () => {
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-term-1',
        organisationId: 'org-1',
        planId: 'plan-1',
        status: SUBSCRIPTION_STATUS.ACTIVE,
      });

      prisma.saasSubscription.update.mockResolvedValue({
        id: 'sub-term-1',
        status: SUBSCRIPTION_STATUS.TERMINATED,
      });

      const result = await service.terminateSubscription('sub-term-1', 'Contractual breach', {
        userId: 'admin-1',
      });

      expect(result.success).toBe(true);
      expect(result.status).toBe(SUBSCRIPTION_STATUS.TERMINATED);
      expect(prisma.saasSubscription.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'sub-term-1' },
          data: expect.objectContaining({
            status: SUBSCRIPTION_STATUS.TERMINATED,
            autoRenew: false,
            terminationReason: 'Contractual breach',
          }),
        }),
      );
    });
  });
});
