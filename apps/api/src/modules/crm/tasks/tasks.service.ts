import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateSalesTaskDto } from '../dto/crm.dto';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    organisationId: string,
    filters?: {
      assignedUserId?: string;
      leadId?: string;
      status?: string;
      taskType?: string;
    },
  ) {
    const where: any = { organisationId };

    if (filters?.assignedUserId) where.assignedUserId = filters.assignedUserId;
    if (filters?.leadId) where.leadId = filters.leadId;
    if (filters?.status) where.status = filters.status;
    if (filters?.taskType) where.taskType = filters.taskType;

    return this.prisma.salesTask.findMany({
      where,
      include: {
        lead: { select: { id: true, businessName: true, title: true } },
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        createdByUser: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  async create(organisationId: string, userId: string, dto: CreateSalesTaskDto) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: dto.leadId, organisationId },
    });

    if (!lead) {
      throw new NotFoundException(`Lead '${dto.leadId}' not found`);
    }

    const task = await this.prisma.salesTask.create({
      data: {
        organisationId,
        leadId: dto.leadId,
        assignedUserId: dto.assignedUserId || userId,
        createdById: userId,
        title: dto.title,
        description: dto.description,
        taskType: dto.taskType || 'follow_up',
        priority: dto.priority || 'medium',
        dueDate: new Date(dto.dueDate),
        status: 'pending',
      },
      include: {
        lead: { select: { id: true, businessName: true, title: true } },
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    // Update lead's next follow up date
    await this.prisma.lead.update({
      where: { id: dto.leadId },
      data: { nextFollowUpAt: new Date(dto.dueDate) },
    });

    // Record interaction timeline
    await this.prisma.customerInteraction.create({
      data: {
        organisationId,
        leadId: dto.leadId,
        userId,
        interactionType: 'follow_up',
        summary: `Task scheduled: ${dto.title}`,
        details: { dueDate: dto.dueDate, taskType: dto.taskType, priority: dto.priority },
      },
    });

    return task;
  }

  async update(organisationId: string, taskId: string, data: Partial<CreateSalesTaskDto>) {
    const task = await this.prisma.salesTask.findFirst({
      where: { id: taskId, organisationId },
    });

    if (!task) {
      throw new NotFoundException(`Task '${taskId}' not found`);
    }

    return this.prisma.salesTask.update({
      where: { id: taskId },
      data: {
        title: data.title,
        description: data.description,
        taskType: data.taskType,
        priority: data.priority,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        assignedUserId: data.assignedUserId,
      },
      include: {
        lead: { select: { id: true, businessName: true } },
        assignedUser: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async markCompleted(organisationId: string, userId: string, taskId: string) {
    const task = await this.prisma.salesTask.findFirst({
      where: { id: taskId, organisationId },
    });

    if (!task) {
      throw new NotFoundException(`Task '${taskId}' not found`);
    }

    const updated = await this.prisma.salesTask.update({
      where: { id: taskId },
      data: {
        status: 'completed',
        completedAt: new Date(),
      },
    });

    await this.prisma.customerInteraction.create({
      data: {
        organisationId,
        leadId: task.leadId,
        userId,
        interactionType: 'note',
        summary: `Completed task: ${task.title}`,
      },
    });

    return updated;
  }

  async delete(organisationId: string, taskId: string) {
    const task = await this.prisma.salesTask.findFirst({
      where: { id: taskId, organisationId },
    });

    if (!task) {
      throw new NotFoundException(`Task '${taskId}' not found`);
    }

    return this.prisma.salesTask.delete({
      where: { id: taskId },
    });
  }
}
