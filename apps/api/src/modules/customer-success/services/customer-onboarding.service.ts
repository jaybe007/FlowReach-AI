import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ONBOARDING_DEFAULT_STAGES } from '@flowreach/shared';
import {
  StartOnboardingDto,
  CreateOnboardingTaskDto,
  UpdateOnboardingTaskDto,
} from '../dto/customer-success.dto';

@Injectable()
export class CustomerOnboardingService {
  private readonly logger = new Logger(CustomerOnboardingService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getOrCreateDefaultTemplate(organisationId: string) {
    let template = await this.prisma.customerOnboardingTemplate.findFirst({
      where: { organisationId, isDefault: true },
    });

    if (!template) {
      template = await this.prisma.customerOnboardingTemplate.create({
        data: {
          organisationId,
          name: 'Standard 10-Stage Enterprise Onboarding',
          description: 'Default 10-stage blueprint for new enterprise customers',
          isDefault: true,
          stages: ONBOARDING_DEFAULT_STAGES as any,
        },
      });
      this.logger.log(`Created default onboarding template for organisation ${organisationId}`);
    }

    return template;
  }

  async startOnboarding(organisationId: string, dto: StartOnboardingDto) {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id: dto.customerId, organisationId },
    });

    if (!customer) {
      throw new NotFoundException(`Customer ${dto.customerId} not found`);
    }

    const template = dto.templateId
      ? await this.prisma.customerOnboardingTemplate.findFirst({
          where: { id: dto.templateId, organisationId },
        })
      : await this.getOrCreateDefaultTemplate(organisationId);

    const targetDate = dto.targetCompletionDate
      ? new Date(dto.targetCompletionDate)
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const record = await this.prisma.customerOnboardingRecord.create({
      data: {
        organisationId,
        customerId: dto.customerId,
        templateId: template?.id || null,
        title: dto.title || `Onboarding: ${customer.companyName}`,
        currentStageIndex: 1,
        progressPercent: 0,
        status: 'in_progress',
        targetCompletionDate: targetDate,
      },
    });

    const tasksData = ONBOARDING_DEFAULT_STAGES.map((stage) => ({
      onboardingRecordId: record.id,
      stageIndex: stage.order,
      title: `Execute ${stage.name}`,
      description: `Complete deliverables and acceptance for Stage ${stage.order}: ${stage.name}`,
      status: stage.order === 1 ? 'in_progress' : 'pending',
      isMilestone: stage.milestone,
      assignedUserId: customer.assignedCsmId || customer.assignedAccountManagerId || null,
    }));

    await this.prisma.customerOnboardingTask.createMany({
      data: tasksData,
    });

    await this.prisma.customerAccount.update({
      where: { id: dto.customerId },
      data: {
        customerStatus: 'onboarding',
      },
    });

    return this.getOnboardingRecord(organisationId, record.id);
  }

  async getOnboardingRecord(organisationId: string, recordId: string) {
    const record = await this.prisma.customerOnboardingRecord.findFirst({
      where: { id: recordId, organisationId },
      include: {
        customer: true,
        tasks: {
          orderBy: { stageIndex: 'asc' },
          include: {
            assignedUser: {
              select: { id: true, firstName: true, lastName: true, email: true },
            },
          },
        },
      },
    });

    if (!record) {
      throw new NotFoundException(`Onboarding record ${recordId} not found`);
    }

    return record;
  }

  async getOnboardingByCustomerId(organisationId: string, customerId: string) {
    const record = await this.prisma.customerOnboardingRecord.findFirst({
      where: { customerId, organisationId },
      include: {
        tasks: {
          orderBy: { stageIndex: 'asc' },
          include: {
            assignedUser: {
              select: { id: true, firstName: true, lastName: true, email: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return record;
  }

  async updateTask(
    organisationId: string,
    taskId: string,
    userId: string,
    dto: UpdateOnboardingTaskDto,
  ) {
    const task = await this.prisma.customerOnboardingTask.findUnique({
      where: { id: taskId },
      include: { onboardingRecord: true },
    });

    if (!task || task.onboardingRecord.organisationId !== organisationId) {
      throw new NotFoundException(`Task ${taskId} not found`);
    }

    const isCompleting = dto.status === 'completed' && task.status !== 'completed';

    const updatedTask = await this.prisma.customerOnboardingTask.update({
      where: { id: taskId },
      data: {
        status: dto.status,
        assignedUserId: dto.assignedUserId,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        completedAt: isCompleting ? new Date() : undefined,
      },
    });

    const allTasks = await this.prisma.customerOnboardingTask.findMany({
      where: { onboardingRecordId: task.onboardingRecordId },
      orderBy: { stageIndex: 'asc' },
    });

    const completedCount = allTasks.filter((t) => t.status === 'completed' || t.status === 'skipped').length;
    const progressPercent = Math.round((completedCount / allTasks.length) * 100);
    const hasBlockers = allTasks.some((t) => t.status === 'blocked');
    const nextIncomplete = allTasks.find((t) => t.status !== 'completed' && t.status !== 'skipped');

    let newStatus = task.onboardingRecord.status;
    if (completedCount === allTasks.length) {
      newStatus = 'completed';
    } else if (hasBlockers) {
      newStatus = 'blocked';
    } else {
      newStatus = 'in_progress';
    }

    const updatedRecord = await this.prisma.customerOnboardingRecord.update({
      where: { id: task.onboardingRecordId },
      data: {
        currentStageIndex: nextIncomplete ? nextIncomplete.stageIndex : allTasks.length,
        progressPercent,
        status: newStatus,
        completedAt: newStatus === 'completed' ? new Date() : null,
      },
    });

    if (newStatus === 'completed') {
      await this.prisma.customerAccount.update({
        where: { id: task.onboardingRecord.customerId },
        data: { customerStatus: 'active' },
      });
      this.logger.log(`Customer ${task.onboardingRecord.customerId} completed onboarding.`);
    }

    return { task: updatedTask, record: updatedRecord };
  }

  async addTask(organisationId: string, dto: CreateOnboardingTaskDto) {
    const record = await this.prisma.customerOnboardingRecord.findFirst({
      where: { id: dto.onboardingRecordId, organisationId },
    });

    if (!record) {
      throw new NotFoundException(`Onboarding record ${dto.onboardingRecordId} not found`);
    }

    const task = await this.prisma.customerOnboardingTask.create({
      data: {
        onboardingRecordId: dto.onboardingRecordId,
        stageIndex: dto.stageIndex,
        title: dto.title,
        description: dto.description || null,
        isMilestone: dto.isMilestone ?? false,
        assignedUserId: dto.assignedUserId || null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        status: 'pending',
      },
    });

    return task;
  }
}
