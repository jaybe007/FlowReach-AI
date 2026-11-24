import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { CustomerOnboardingService } from './customer-onboarding.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('CustomerOnboardingService', () => {
  let service: CustomerOnboardingService;

  const mockPrisma = {
    customerOnboardingRecord: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    customerOnboardingTask: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
    customerAccount: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerOnboardingService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CustomerOnboardingService>(CustomerOnboardingService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('listOnboardingProjects', () => {
    it('should calculate completion progress and detect delayed status correctly', async () => {
      const pastDate = new Date(Date.now() - 5 * 86400000);
      mockPrisma.customerOnboardingRecord.findMany.mockResolvedValue([
        {
          id: 'onb-1',
          organisationId: 'org-1',
          customerId: 'cust-1',
          title: 'Enterprise Onboarding',
          status: 'in_progress',
          progressPercent: 50,
          targetCompletionDate: pastDate, // Overdue -> isDelayed = true
          customer: { companyName: 'Acme Global Corp' },
          tasks: [
            { id: 't-1', status: 'completed' },
            { id: 't-2', status: 'pending' },
          ],
        },
      ]);

      const projects = await service.listOnboardingProjects('org-1');

      expect(projects).toBeDefined();
      expect(projects.length).toBe(1);
      expect(projects[0].customerName).toBe('Acme Global Corp');
      expect(projects[0].tasksTotal).toBe(2);
      expect(projects[0].tasksCompleted).toBe(1);
      expect(projects[0].progressPercent).toBe(50);
      expect(projects[0].isDelayed).toBe(true);
    });
  });

  describe('completeTask', () => {
    it('should update task status to completed', async () => {
      mockPrisma.customerOnboardingTask.findFirst.mockResolvedValue({
        id: 't-1',
        onboardingRecordId: 'onb-1',
        onboardingRecord: {
          id: 'onb-1',
          organisationId: 'org-1',
          tasks: [{ id: 't-1', status: 'pending' }],
        },
      });

      mockPrisma.customerOnboardingTask.findMany.mockResolvedValue([
        { id: 't-1', status: 'completed' },
      ]);

      mockPrisma.customerOnboardingTask.update.mockResolvedValue({
        id: 't-1',
        status: 'completed',
      });
      mockPrisma.customerOnboardingRecord.findFirst.mockResolvedValue({
        id: 'onb-1',
        tasks: [{ id: 't-1', status: 'completed' }],
      });
      mockPrisma.customerOnboardingRecord.update.mockResolvedValue({ id: 'onb-1' });

      const result = await service.completeTask('org-1', 't-1');

      expect(result.success).toBe(true);
      expect(mockPrisma.customerOnboardingTask.update).toHaveBeenCalledWith({
        where: { id: 't-1' },
        data: expect.objectContaining({ status: 'completed' }),
      });
    });

    it('should throw NotFoundException if task does not exist', async () => {
      mockPrisma.customerOnboardingTask.findFirst.mockResolvedValue(null);

      await expect(service.completeTask('org-1', 't-missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
