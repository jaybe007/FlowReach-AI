import { Test, TestingModule } from '@nestjs/testing';
import { ApprovalService } from './approval.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { TelegramNotificationService } from '../../telegram/services/telegram-notification.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('ApprovalService', () => {
  let service: ApprovalService;
  let telegramNotificationService: TelegramNotificationService;

  const mockPrisma = {
    automationApproval: {
      create: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'app-1',
          status: 'pending',
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ),
      findMany: jest.fn().mockResolvedValue([
        { id: 'app-1', actionType: 'send_email', status: 'pending' },
      ]),
      findFirst: jest.fn().mockResolvedValue({
        id: 'app-1',
        actionType: 'send_email',
        targetEntity: 'lead',
        status: 'pending',
      }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    organisationMember: {
      findMany: jest.fn().mockResolvedValue([{ userId: 'admin-1' }]),
    },
  };

  const mockTelegramNotificationService = {
    dispatchNotification: jest.fn().mockResolvedValue({ sent: true }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApprovalService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: TelegramNotificationService, useValue: mockTelegramNotificationService },
      ],
    }).compile();

    service = module.get<ApprovalService>(ApprovalService);
    telegramNotificationService = module.get<TelegramNotificationService>(TelegramNotificationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create an approval request and dispatch Telegram notification', async () => {
    const approval = await service.createApproval('org-1', 'agent-1', {
      actionType: 'send_email',
      targetEntity: 'lead',
      targetEntityId: 'lead-1',
      proposedPayload: { subject: 'Test Email' },
    });

    expect(approval.id).toBe('app-1');
    expect(mockPrisma.automationApproval.create).toHaveBeenCalled();
    expect(telegramNotificationService.dispatchNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        organisationId: 'org-1',
        userId: 'admin-1',
        title: 'Pending Approval Required',
      }),
    );
  });

  it('should list pending approvals', async () => {
    const pendings = await service.getPendingApprovals('org-1');
    expect(pendings.length).toBe(1);
    expect(mockPrisma.automationApproval.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ organisationId: 'org-1', status: 'pending' }),
      }),
    );
  });

  it('should atomically approve a pending request', async () => {
    mockPrisma.automationApproval.updateMany.mockResolvedValueOnce({ count: 1 });
    mockPrisma.automationApproval.findFirst.mockResolvedValueOnce({
      id: 'app-1',
      status: 'approved',
    });

    const result = await service.approve('org-1', 'admin-1', 'app-1', {
      notes: 'Reviewed and confirmed.',
    });

    expect(mockPrisma.automationApproval.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'app-1', organisationId: 'org-1', status: 'pending' },
        data: expect.objectContaining({
          status: 'approved',
          reviewedById: 'admin-1',
        }),
      }),
    );
    expect(result.status).toBe('approved');
  });

  it('should reject duplicate execution if approval is already resolved', async () => {
    mockPrisma.automationApproval.updateMany.mockResolvedValueOnce({ count: 0 });

    await expect(
      service.approve('org-1', 'admin-1', 'app-1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject a pending request', async () => {
    mockPrisma.automationApproval.updateMany.mockResolvedValueOnce({ count: 1 });
    mockPrisma.automationApproval.findFirst.mockResolvedValueOnce({
      id: 'app-1',
      status: 'rejected',
    });

    const result = await service.reject('org-1', 'admin-1', 'app-1', 'Declined budget.');
    expect(result.status).toBe('rejected');
  });
});
