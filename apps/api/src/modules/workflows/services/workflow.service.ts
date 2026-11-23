import { Injectable, Logger, OnModuleInit, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { WORKFLOW_TEMPLATES } from '@flowreach/shared';
import { CreateWorkflowDto, UpdateWorkflowDto } from '../dto/workflow.dto';

@Injectable()
export class WorkflowService implements OnModuleInit {
  private readonly logger = new Logger(WorkflowService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.seedWorkflowTemplates();
  }

  private async seedWorkflowTemplates() {
    for (const t of WORKFLOW_TEMPLATES) {
      try {
        await this.prisma.automationTemplate.upsert({
          where: { key: t.key },
          update: {
            name: t.name,
            description: t.description,
            category: t.category,
            triggerType: t.triggerType,
            triggerConfig: t.triggerConfig,
            stepsDefinition: t.stepsDefinition as any,
            isRecommended: t.isRecommended,
          },
          create: {
            key: t.key,
            name: t.name,
            description: t.description,
            category: t.category,
            triggerType: t.triggerType,
            triggerConfig: t.triggerConfig,
            stepsDefinition: t.stepsDefinition as any,
            isRecommended: t.isRecommended,
          },
        });
      } catch (err: any) {
        this.logger.warn(`Could not seed workflow template ${t.key}: ${err.message}`);
      }
    }
    this.logger.log('Workflow Service initialized with 12 standard workflow templates.');
  }

  async getAllWorkflows(orgId: string) {
    return this.prisma.automationWorkflow.findMany({
      where: { organisationId: orgId },
      include: {
        _count: { select: { executions: true, versions: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getWorkflowById(orgId: string, id: string) {
    const wf = await this.prisma.automationWorkflow.findFirst({
      where: { id, organisationId: orgId },
      include: {
        versions: { orderBy: { version: 'desc' }, take: 5 },
        executions: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });

    if (!wf) {
      throw new NotFoundException(`Workflow with ID '${id}' not found.`);
    }

    return wf;
  }

  async createWorkflow(orgId: string, dto: CreateWorkflowDto) {
    const wf = await this.prisma.automationWorkflow.create({
      data: {
        organisationId: orgId,
        name: dto.name,
        description: dto.description,
        triggerType: dto.triggerType,
        triggerConfig: dto.triggerConfig || {},
        stepsDefinition: dto.stepsDefinition || [],
        isActive: dto.isActive !== undefined ? dto.isActive : true,
        version: 1,
      },
    });

    // Create version snapshot
    await this.prisma.automationWorkflowVersion.create({
      data: {
        workflowId: wf.id,
        version: 1,
        definitionSnapshot: {
          name: wf.name,
          triggerType: wf.triggerType,
          triggerConfig: wf.triggerConfig,
          stepsDefinition: wf.stepsDefinition,
        },
      },
    });

    return wf;
  }

  async updateWorkflow(orgId: string, id: string, dto: UpdateWorkflowDto, userId?: string) {
    const existing = await this.getWorkflowById(orgId, id);
    const newVersion = existing.version + 1;

    const updated = await this.prisma.automationWorkflow.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.triggerType ? { triggerType: dto.triggerType } : {}),
        ...(dto.triggerConfig ? { triggerConfig: dto.triggerConfig } : {}),
        ...(dto.stepsDefinition ? { stepsDefinition: dto.stepsDefinition } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        version: newVersion,
      },
    });

    // Save immutable version history
    await this.prisma.automationWorkflowVersion.create({
      data: {
        workflowId: updated.id,
        version: newVersion,
        definitionSnapshot: {
          name: updated.name,
          triggerType: updated.triggerType,
          triggerConfig: updated.triggerConfig,
          stepsDefinition: updated.stepsDefinition,
        },
        publishedBy: userId,
      },
    });

    return updated;
  }

  async deleteWorkflow(orgId: string, id: string) {
    await this.getWorkflowById(orgId, id);
    return this.prisma.automationWorkflow.delete({ where: { id } });
  }

  async getTemplates() {
    return this.prisma.automationTemplate.findMany({
      orderBy: [{ isRecommended: 'desc' }, { createdAt: 'asc' }],
    });
  }

  async instantiateTemplate(orgId: string, templateKey: string, customName?: string) {
    const template = await this.prisma.automationTemplate.findUnique({
      where: { key: templateKey },
    });

    if (!template) {
      throw new NotFoundException(`Template '${templateKey}' not found.`);
    }

    return this.createWorkflow(orgId, {
      name: customName || template.name,
      description: template.description,
      triggerType: template.triggerType,
      triggerConfig: template.triggerConfig as any,
      stepsDefinition: template.stepsDefinition as any,
      isActive: true,
    });
  }
}
