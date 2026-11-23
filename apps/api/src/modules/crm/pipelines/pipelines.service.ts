import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreatePipelineDto, CreateStageDto } from '../dto/crm.dto';
import { DEFAULT_PIPELINE_STAGES } from '@flowreach/shared';

@Injectable()
export class PipelinesService {
  private readonly logger = new Logger(PipelinesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async ensureDefaultPipeline(organisationId: string) {
    let pipeline = await this.prisma.salesPipeline.findFirst({
      where: { organisationId, isDefault: true },
      include: { stages: { orderBy: { orderIndex: 'asc' } } },
    });

    if (!pipeline) {
      this.logger.log(`Creating default Standard B2B Pipeline for organisation: ${organisationId}`);
      pipeline = await this.prisma.salesPipeline.create({
        data: {
          organisationId,
          name: 'Standard B2B Sales Pipeline',
          code: 'standard_b2b',
          isDefault: true,
          isActive: true,
          stages: {
            create: DEFAULT_PIPELINE_STAGES.map((s) => ({
              name: s.name,
              code: s.code,
              orderIndex: s.orderIndex,
              color: s.color,
              winProbability: s.winProbability,
              isWon: s.isWon,
              isLost: s.isLost,
            })),
          },
        },
        include: { stages: { orderBy: { orderIndex: 'asc' } } },
      });
    }

    return pipeline;
  }

  async findAll(organisationId: string) {
    await this.ensureDefaultPipeline(organisationId);

    const pipelines = await this.prisma.salesPipeline.findMany({
      where: { organisationId },
      include: {
        stages: {
          orderBy: { orderIndex: 'asc' },
          include: {
            _count: {
              select: { leads: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return pipelines.map((p) => ({
      ...p,
      stages: p.stages.map((s) => ({
        ...s,
        leadsCount: s._count.leads,
      })),
    }));
  }

  async findById(organisationId: string, pipelineId: string) {
    const pipeline = await this.prisma.salesPipeline.findFirst({
      where: { id: pipelineId, organisationId },
      include: {
        stages: {
          orderBy: { orderIndex: 'asc' },
          include: {
            _count: {
              select: { leads: true },
            },
          },
        },
      },
    });

    if (!pipeline) {
      throw new NotFoundException(`Sales Pipeline '${pipelineId}' not found in this organisation`);
    }

    return {
      ...pipeline,
      stages: pipeline.stages.map((s) => ({
        ...s,
        leadsCount: s._count.leads,
      })),
    };
  }

  async create(organisationId: string, dto: CreatePipelineDto) {
    const code = dto.code || dto.name.toLowerCase().replace(/[^a-z0-9]/g, '_');

    if (dto.isDefault) {
      await this.prisma.salesPipeline.updateMany({
        where: { organisationId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return this.prisma.salesPipeline.create({
      data: {
        organisationId,
        name: dto.name,
        code,
        isDefault: Boolean(dto.isDefault),
        stages: {
          create: DEFAULT_PIPELINE_STAGES.map((s) => ({
            name: s.name,
            code: s.code,
            orderIndex: s.orderIndex,
            color: s.color,
            winProbability: s.winProbability,
            isWon: s.isWon,
            isLost: s.isLost,
          })),
        },
      },
      include: { stages: { orderBy: { orderIndex: 'asc' } } },
    });
  }

  async createStage(organisationId: string, pipelineId: string, dto: CreateStageDto) {
    await this.findById(organisationId, pipelineId);

    const code = dto.code || dto.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const existingCount = await this.prisma.pipelineStage.count({ where: { pipelineId } });

    return this.prisma.pipelineStage.create({
      data: {
        pipelineId,
        name: dto.name,
        code,
        orderIndex: dto.orderIndex ?? existingCount,
        color: dto.color || '#3b82f6',
        winProbability: dto.winProbability ?? 20,
        isWon: Boolean(dto.isWon),
        isLost: Boolean(dto.isLost),
      },
    });
  }

  async updateStage(
    organisationId: string,
    stageId: string,
    data: Partial<CreateStageDto>,
  ) {
    const stage = await this.prisma.pipelineStage.findUnique({
      where: { id: stageId },
      include: { pipeline: true },
    });

    if (!stage || stage.pipeline.organisationId !== organisationId) {
      throw new NotFoundException(`Pipeline Stage '${stageId}' not found`);
    }

    return this.prisma.pipelineStage.update({
      where: { id: stageId },
      data: {
        name: data.name,
        color: data.color,
        orderIndex: data.orderIndex,
        winProbability: data.winProbability,
        isWon: data.isWon,
        isLost: data.isLost,
      },
    });
  }
}
