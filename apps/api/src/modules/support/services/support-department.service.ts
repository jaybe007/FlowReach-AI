import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateDepartmentDto,
  UpdateDepartmentDto,
  AddDepartmentMemberDto,
  SetAgentAvailabilityDto,
  CreateBusinessHoursDto,
  CreateHolidayCalendarDto,
} from '../dto/support.dto';
import { DEFAULT_SUPPORT_DEPARTMENTS } from '@flowreach/shared';

@Injectable()
export class SupportDepartmentService {
  private readonly logger = new Logger(SupportDepartmentService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Seed default departments if organisation has none configured
   */
  async ensureDefaultDepartments(organisationId: string) {
    const count = await this.prisma.supportDepartment.count({
      where: { organisationId },
    });

    if (count === 0) {
      this.logger.log(`Seeding default support departments for organisation ${organisationId}`);
      for (const dept of DEFAULT_SUPPORT_DEPARTMENTS) {
        await this.prisma.supportDepartment.create({
          data: {
            organisationId,
            name: dept.name,
            code: dept.code,
            description: dept.description,
            isActive: true,
          },
        });
      }
    }
  }

  // ==========================================
  // Department CRUD
  // ==========================================

  async createDepartment(organisationId: string, dto: CreateDepartmentDto) {
    const existing = await this.prisma.supportDepartment.findUnique({
      where: {
        organisationId_code: {
          organisationId,
          code: dto.code.toUpperCase(),
        },
      },
    });

    if (existing) {
      throw new ConflictException(`Support department with code ${dto.code} already exists`);
    }

    return this.prisma.supportDepartment.create({
      data: {
        organisationId,
        name: dto.name,
        code: dto.code.toUpperCase(),
        description: dto.description || null,
        email: dto.email || null,
        managerUserId: dto.managerUserId || null,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
        workingHoursId: dto.workingHoursId || null,
        defaultSlaPolicyId: dto.defaultSlaPolicyId || null,
      },
      include: {
        members: true,
      },
    });
  }

  async listDepartments(organisationId: string, activeOnly = false) {
    await this.ensureDefaultDepartments(organisationId);

    return this.prisma.supportDepartment.findMany({
      where: {
        organisationId,
        ...(activeOnly ? { isActive: true } : {}),
      },
      include: {
        members: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async getDepartmentById(organisationId: string, departmentId: string) {
    const department = await this.prisma.supportDepartment.findFirst({
      where: { id: departmentId, organisationId },
      include: {
        members: true,
      },
    });

    if (!department) {
      throw new NotFoundException(`Department ${departmentId} not found`);
    }

    return department;
  }

  async updateDepartment(organisationId: string, departmentId: string, dto: UpdateDepartmentDto) {
    await this.getDepartmentById(organisationId, departmentId);

    return this.prisma.supportDepartment.update({
      where: { id: departmentId },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        ...(dto.managerUserId !== undefined ? { managerUserId: dto.managerUserId } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.workingHoursId !== undefined ? { workingHoursId: dto.workingHoursId } : {}),
        ...(dto.defaultSlaPolicyId !== undefined ? { defaultSlaPolicyId: dto.defaultSlaPolicyId } : {}),
      },
      include: {
        members: true,
      },
    });
  }

  async deleteDepartment(organisationId: string, departmentId: string) {
    await this.getDepartmentById(organisationId, departmentId);
    return this.prisma.supportDepartment.delete({
      where: { id: departmentId },
    });
  }

  // ==========================================
  // Department Members & Skills
  // ==========================================

  async addMember(organisationId: string, departmentId: string, dto: AddDepartmentMemberDto) {
    await this.getDepartmentById(organisationId, departmentId);

    const existingMember = await this.prisma.supportDepartmentMember.findUnique({
      where: {
        departmentId_userId: {
          departmentId,
          userId: dto.userId,
        },
      },
    });

    if (existingMember) {
      throw new ConflictException(`User ${dto.userId} is already a member of department ${departmentId}`);
    }

    return this.prisma.supportDepartmentMember.create({
      data: {
        departmentId,
        userId: dto.userId,
        role: dto.role || 'agent',
        skills: dto.skills || [],
        maxConcurrentTickets: dto.maxConcurrentTickets || 10,
      },
    });
  }

  async removeMember(organisationId: string, departmentId: string, userId: string) {
    await this.getDepartmentById(organisationId, departmentId);

    const member = await this.prisma.supportDepartmentMember.findUnique({
      where: {
        departmentId_userId: {
          departmentId,
          userId,
        },
      },
    });

    if (!member) {
      throw new NotFoundException(`Member ${userId} not found in department ${departmentId}`);
    }

    return this.prisma.supportDepartmentMember.delete({
      where: { id: member.id },
    });
  }

  async listMembers(organisationId: string, departmentId: string) {
    await this.getDepartmentById(organisationId, departmentId);

    return this.prisma.supportDepartmentMember.findMany({
      where: { departmentId },
      orderBy: { assignedAt: 'asc' },
    });
  }

  // ==========================================
  // Agent Availability & Shifts
  // ==========================================

  async setAgentAvailability(organisationId: string, userId: string, dto: SetAgentAvailabilityDto) {
    return this.prisma.supportAgentAvailability.upsert({
      where: { userId },
      create: {
        userId,
        organisationId,
        status: dto.status,
        activeTicketsCount: 0,
        lastStatusChange: new Date(),
        lastSeenAt: new Date(),
      },
      update: {
        status: dto.status,
        lastStatusChange: new Date(),
        lastSeenAt: new Date(),
      },
    });
  }

  async getAgentAvailability(organisationId: string, userId: string) {
    const availability = await this.prisma.supportAgentAvailability.findUnique({
      where: { userId },
    });

    if (!availability) {
      return {
        userId,
        organisationId,
        status: 'offline',
        activeTicketsCount: 0,
        lastStatusChange: new Date(),
        lastSeenAt: new Date(),
      };
    }

    return availability;
  }

  async listAvailableAgents(organisationId: string) {
    return this.prisma.supportAgentAvailability.findMany({
      where: {
        organisationId,
        status: { in: ['online', 'available'] },
      },
      orderBy: { activeTicketsCount: 'asc' },
    });
  }

  // ==========================================
  // Business Hours & Holiday Calendars
  // ==========================================

  async createBusinessHours(organisationId: string, dto: CreateBusinessHoursDto) {
    return this.prisma.supportBusinessHours.create({
      data: {
        organisationId,
        name: dto.name,
        timezone: dto.timezone || 'UTC',
        schedule: dto.schedule || {
          mon: { start: '09:00', end: '17:00' },
          tue: { start: '09:00', end: '17:00' },
          wed: { start: '09:00', end: '17:00' },
          thu: { start: '09:00', end: '17:00' },
          fri: { start: '09:00', end: '17:00' },
        },
        is24x7: dto.is24x7 !== undefined ? dto.is24x7 : false,
      },
    });
  }

  async listBusinessHours(organisationId: string) {
    return this.prisma.supportBusinessHours.findMany({
      where: { organisationId },
      orderBy: { name: 'asc' },
    });
  }

  async createHolidayCalendar(organisationId: string, dto: CreateHolidayCalendarDto) {
    return this.prisma.supportHolidayCalendar.create({
      data: {
        organisationId,
        name: dto.name,
        countryCode: dto.countryCode.toUpperCase(),
        holidayDates: dto.holidayDates,
      },
    });
  }

  async listHolidayCalendars(organisationId: string) {
    return this.prisma.supportHolidayCalendar.findMany({
      where: { organisationId },
      orderBy: { name: 'asc' },
    });
  }
}
