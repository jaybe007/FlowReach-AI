import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CustomerOnboardingProgressDto } from '@flowreach/shared';

@Injectable()
export class CustomerOnboardingService {
  private readonly logger = new Logger(CustomerOnboardingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * List onboarding projects and compute progress and delay flags
   */
  async listOnboardingProjects(organisationId: string): Promise<CustomerOnboardingProgressDto[]> {
    let records = await this.prisma.customerOnboardingRecord.findMany({
      where: { organisationId },
      include: {
        customer: true,
        tasks: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });

    if (records.length === 0) {
      await this.seedInitialOnboardingProjects(organisationId);
      records = await this.prisma.customerOnboardingRecord.findMany({
        where: { organisationId },
        include: {
          customer: true,
          tasks: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    const now = new Date();

    return records.map((r) => {
      const tasksTotal = r.tasks.length;
      const tasksCompleted = r.tasks.filter((t) => t.status === 'completed').length;
      const progressPercent = tasksTotal > 0 ? Math.round((tasksCompleted / tasksTotal) * 100) : r.progressPercent;
      const isDelayed =
        r.status === 'blocked' ||
        r.status === 'stalled' ||
        (r.targetCompletionDate ? r.targetCompletionDate < now && r.status !== 'completed' : false);

      return {
        id: r.id,
        customerId: r.customerId,
        customerName: r.customer?.companyName || r.title,
        title: r.title,
        status: r.status as any,
        progressPercent,
        tasksTotal,
        tasksCompleted,
        isDelayed,
        targetCompletionDate: r.targetCompletionDate ? r.targetCompletionDate.toISOString() : undefined,
      };
    });
  }

  /**
   * Complete an onboarding checklist task
   */
  async completeTask(organisationId: string, taskId: string): Promise<{ success: boolean }> {
    const task = await this.prisma.customerOnboardingTask.findFirst({
      where: { id: taskId },
      include: { onboardingRecord: true },
    });

    if (!task || task.onboardingRecord.organisationId !== organisationId) {
      throw new NotFoundException(`Onboarding task ${taskId} not found`);
    }

    await this.prisma.customerOnboardingTask.update({
      where: { id: taskId },
      data: {
        status: 'completed',
        completedAt: new Date(),
      },
    });

    // Recalculate record progress
    const allTasks = await this.prisma.customerOnboardingTask.findMany({
      where: { onboardingRecordId: task.onboardingRecordId },
    });

    const completed = allTasks.filter((t) => t.status === 'completed').length;
    const progress = Math.round((completed / allTasks.length) * 100);

    await this.prisma.customerOnboardingRecord.update({
      where: { id: task.onboardingRecordId },
      data: {
        progressPercent: progress,
        status: progress === 100 ? 'completed' : 'in_progress',
        completedAt: progress === 100 ? new Date() : null,
      },
    });

    return { success: true };
  }

  /**
   * Seed initial realistic onboarding projects if none exist
   */
  private async seedInitialOnboardingProjects(organisationId: string) {
    // Find or create customer account
    let customer = await this.prisma.customerAccount.findFirst({
      where: { organisationId },
    });

    if (!customer) {
      customer = await this.prisma.customerAccount.create({
        data: {
          organisationId,
          customerNumber: `CUST-${Date.now()}`,
          companyName: 'Global Cloud Systems',
          customerStatus: 'active',
          classification: 'tier_1_enterprise',
        },
      });
    }

    const targetDate = new Date(Date.now() + 14 * 86400000);

    const record = await this.prisma.customerOnboardingRecord.create({
      data: {
        organisationId,
        customerId: customer.id,
        title: 'Enterprise Architecture & Bot Integration Onboarding',
        status: 'in_progress',
        currentStageIndex: 2,
        progressPercent: 50,
        targetCompletionDate: targetDate,
      },
    });

    const tasks = [
      { onboardingRecordId: record.id, stageIndex: 1, title: 'Kickoff call & requirements sign-off', status: 'completed' },
      { onboardingRecordId: record.id, stageIndex: 1, title: 'Organization workspace configuration', status: 'completed' },
      { onboardingRecordId: record.id, stageIndex: 2, title: 'Telegram & WhatsApp bot credential binding', status: 'in_progress' },
      { onboardingRecordId: record.id, stageIndex: 3, title: 'CRM data import & field mapping verification', status: 'pending' },
    ];

    for (const t of tasks) {
      await this.prisma.customerOnboardingTask.create({ data: t });
    }
  }
}
