import { Test, TestingModule } from '@nestjs/testing';
import { SupportDepartmentService } from './support-department.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConflictException, NotFoundException } from '@nestjs/common';

describe('SupportDepartmentService', () => {
  let service: SupportDepartmentService;

  const mockPrisma = {
    supportDepartment: {
      count: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    supportDepartmentMember: {
      findUnique: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
    },
    supportAgentAvailability: {
      upsert: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    supportBusinessHours: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    supportHolidayCalendar: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SupportDepartmentService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<SupportDepartmentService>(SupportDepartmentService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('ensureDefaultDepartments', () => {
    it('should seed default departments when count is 0', async () => {
      mockPrisma.supportDepartment.count.mockResolvedValue(0);
      mockPrisma.supportDepartment.create.mockResolvedValue({ id: 'dept-1' });

      await service.ensureDefaultDepartments('org-1');
      expect(mockPrisma.supportDepartment.create).toHaveBeenCalled();
    });

    it('should not seed if departments already exist', async () => {
      mockPrisma.supportDepartment.count.mockResolvedValue(4);

      await service.ensureDefaultDepartments('org-1');
      expect(mockPrisma.supportDepartment.create).not.toHaveBeenCalled();
    });
  });

  describe('createDepartment', () => {
    it('should create department successfully', async () => {
      mockPrisma.supportDepartment.findUnique.mockResolvedValue(null);
      mockPrisma.supportDepartment.create.mockResolvedValue({
        id: 'dept-1',
        name: 'Technical Support',
        code: 'TECH_SUPPORT',
      });

      const res = await service.createDepartment('org-1', {
        name: 'Technical Support',
        code: 'TECH_SUPPORT',
      });

      expect(res.code).toBe('TECH_SUPPORT');
    });

    it('should throw ConflictException if department code exists', async () => {
      mockPrisma.supportDepartment.findUnique.mockResolvedValue({ id: 'existing' });

      await expect(
        service.createDepartment('org-1', {
          name: 'Technical Support',
          code: 'TECH_SUPPORT',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('setAgentAvailability', () => {
    it('should upsert agent shift status', async () => {
      mockPrisma.supportAgentAvailability.upsert.mockResolvedValue({
        userId: 'agent-1',
        status: 'online',
      });

      const res = await service.setAgentAvailability('org-1', 'agent-1', { status: 'online' });
      expect(res.status).toBe('online');
    });
  });
});
