// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION CANCELLATION SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { SubscriptionCancellationService } from './subscription-cancellation.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { SUBSCRIPTION_STATUS, CANCELLATION_TYPE } from '@flowreach/shared';
import { BadRequestException } from '@nestjs/common';

describe('SubscriptionCancellationService', () => {
  let service: SubscriptionCancellationService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      saasSubscription: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      subscriptionCancellationRequest: {
        create: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      saasSubscriptionHistory: {
        create: jest.fn(),
      },
      enterpriseWorkflowQuota: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: jest.fn((cb) => cb(prisma)),
    };

    auditService = {
      log: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionCancellationService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<SubscriptionCancellationService>(SubscriptionCancellationService);
  });

  describe('cancelSubscription', () => {
    it('should schedule end-of-period cancellation and set status to CANCEL_PENDING', async () => {
      const endOfPeriod = new Date(Date.now() + 20 * 86400000);
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-cancel-1',
        organisationId: 'org-1',
        planId: 'plan-pro',
        status: SUBSCRIPTION_STATUS.ACTIVE,
        currentPeriodEnd: endOfPeriod,
        plan: { id: 'plan-pro', name: 'Pro Plan' },
      });

      prisma.subscriptionCancellationRequest.create.mockResolvedValue({ id: 'cancel-req-1' });
      prisma.saasSubscription.update.mockResolvedValue({
        id: 'sub-cancel-1',
        status: SUBSCRIPTION_STATUS.CANCEL_PENDING,
      });

      const result = await service.cancelSubscription('sub-cancel-1', {
        reason: 'Project completed',
        immediate: false,
      });

      expect(result.success).toBe(true);
      expect(result.cancellationType).toBe(CANCELLATION_TYPE.END_OF_PERIOD);
      expect(prisma.subscriptionCancellationRequest.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            cancellationType: CANCELLATION_TYPE.END_OF_PERIOD,
            status: 'PENDING',
          }),
        }),
      );
      expect(prisma.saasSubscription.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: SUBSCRIPTION_STATUS.CANCEL_PENDING,
            autoRenew: false,
          }),
        }),
      );
    });

    it('should immediately cancel when immediate flag is set', async () => {
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-cancel-imm',
        organisationId: 'org-2',
        planId: 'plan-pro',
        status: SUBSCRIPTION_STATUS.ACTIVE,
        plan: { id: 'plan-pro', name: 'Pro Plan' },
      });

      prisma.subscriptionCancellationRequest.create.mockResolvedValue({ id: 'cancel-req-imm' });
      prisma.saasSubscription.update.mockResolvedValue({
        id: 'sub-cancel-imm',
        status: SUBSCRIPTION_STATUS.CANCELLED,
      });

      const result = await service.cancelSubscription('sub-cancel-imm', {
        reason: 'Immediate termination request',
        immediate: true,
      });

      expect(result.success).toBe(true);
      expect(result.isImmediate).toBe(true);
      expect(result.status).toBe(SUBSCRIPTION_STATUS.CANCELLED);
    });
  });

  describe('reverseCancellation', () => {
    it('should restore CANCEL_PENDING subscription to ACTIVE and mark request as REVERSED', async () => {
      const periodEnd = new Date(Date.now() + 10 * 86400000);
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-rev-1',
        organisationId: 'org-1',
        status: SUBSCRIPTION_STATUS.CANCEL_PENDING,
        planId: 'plan-1',
        currentPeriodEnd: periodEnd,
      });

      prisma.saasSubscription.update.mockResolvedValue({
        id: 'sub-rev-1',
        status: SUBSCRIPTION_STATUS.ACTIVE,
      });

      prisma.subscriptionCancellationRequest.findFirst.mockResolvedValue({
        id: 'req-pending-1',
        status: 'PENDING',
      });

      const result = await service.reverseCancellation('sub-rev-1', { userId: 'user-1' });

      expect(result.success).toBe(true);
      expect(result.status).toBe(SUBSCRIPTION_STATUS.ACTIVE);
      expect(prisma.subscriptionCancellationRequest.update).toHaveBeenCalledWith({
        where: { id: 'req-pending-1' },
        data: expect.objectContaining({
          status: 'REVERSED',
          reversedByUserId: 'user-1',
        }),
      });
      expect(prisma.saasSubscription.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: SUBSCRIPTION_STATUS.ACTIVE,
            autoRenew: true,
          }),
        }),
      );
    });

    it('should throw BadRequestException if subscription is not in CANCEL_PENDING status', async () => {
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-active',
        status: SUBSCRIPTION_STATUS.ACTIVE,
      });

      await expect(service.reverseCancellation('sub-active')).rejects.toThrow(BadRequestException);
    });
  });
});
