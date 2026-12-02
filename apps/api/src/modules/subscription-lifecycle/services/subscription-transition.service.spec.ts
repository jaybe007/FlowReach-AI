// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION TRANSITION SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { SubscriptionTransitionService } from './subscription-transition.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { BadRequestException } from '@nestjs/common';
import { SUBSCRIPTION_STATUS } from '@flowreach/shared';

describe('SubscriptionTransitionService', () => {
  let service: SubscriptionTransitionService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      saasSubscription: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      saasSubscriptionHistory: {
        create: jest.fn(),
      },
    };

    auditService = {
      log: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionTransitionService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<SubscriptionTransitionService>(SubscriptionTransitionService);
  });

  describe('validateTransition', () => {
    it('should allow valid state transitions', () => {
      expect(service.validateTransition(SUBSCRIPTION_STATUS.PENDING, SUBSCRIPTION_STATUS.ACTIVE)).toBe(true);
      expect(service.validateTransition(SUBSCRIPTION_STATUS.ACTIVE, SUBSCRIPTION_STATUS.SUSPENDED)).toBe(true);
      expect(service.validateTransition(SUBSCRIPTION_STATUS.ACTIVE, SUBSCRIPTION_STATUS.CANCEL_PENDING)).toBe(true);
      expect(service.validateTransition(SUBSCRIPTION_STATUS.SUSPENDED, SUBSCRIPTION_STATUS.ACTIVE)).toBe(true);
      expect(service.validateTransition(SUBSCRIPTION_STATUS.CANCEL_PENDING, SUBSCRIPTION_STATUS.ACTIVE)).toBe(true);
    });

    it('should reject invalid state transitions', () => {
      expect(service.validateTransition(SUBSCRIPTION_STATUS.TERMINATED, SUBSCRIPTION_STATUS.ACTIVE)).toBe(false);
      expect(service.validateTransition(SUBSCRIPTION_STATUS.TERMINATED, SUBSCRIPTION_STATUS.TRIALING)).toBe(false);
      expect(service.validateTransition(SUBSCRIPTION_STATUS.CANCELLED, SUBSCRIPTION_STATUS.SUSPENDED)).toBe(false);
    });
  });

  describe('transitionStatus', () => {
    it('should execute valid transition and record audit and history', async () => {
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-1',
        organisationId: 'org-1',
        planId: 'plan-1',
        status: SUBSCRIPTION_STATUS.ACTIVE,
      });

      prisma.saasSubscription.update.mockResolvedValue({
        id: 'sub-1',
        status: SUBSCRIPTION_STATUS.SUSPENDED,
      });

      const result = await service.transitionStatus('sub-1', SUBSCRIPTION_STATUS.SUSPENDED, {
        reason: 'Administrative suspension test',
        userId: 'admin-1',
      });

      expect(prisma.saasSubscription.update).toHaveBeenCalledWith({
        where: { id: 'sub-1' },
        data: expect.objectContaining({ status: SUBSCRIPTION_STATUS.SUSPENDED }),
      });

      expect(prisma.saasSubscriptionHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          subscriptionId: 'sub-1',
          organisationId: 'org-1',
          previousStatus: SUBSCRIPTION_STATUS.ACTIVE,
          newStatus: SUBSCRIPTION_STATUS.SUSPENDED,
          reason: 'Administrative suspension test',
          performedById: 'admin-1',
        }),
      });

      expect(auditService.log).toHaveBeenCalled();
      expect(result.status).toBe(SUBSCRIPTION_STATUS.SUSPENDED);
    });

    it('should throw BadRequestException on illegal transition', async () => {
      prisma.saasSubscription.findUnique.mockResolvedValue({
        id: 'sub-terminated',
        organisationId: 'org-1',
        planId: 'plan-1',
        status: SUBSCRIPTION_STATUS.TERMINATED,
      });

      await expect(
        service.transitionStatus('sub-terminated', SUBSCRIPTION_STATUS.ACTIVE, {
          reason: 'Attempt invalid restore from terminated state',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
