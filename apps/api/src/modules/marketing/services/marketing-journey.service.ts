import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { MarketingConsentService } from './marketing-consent.service';
import {
  CreateMarketingJourneyDto,
  UpdateMarketingJourneyDto,
  ExecuteJourneyDto,
  JourneyNodeDto,
} from '../dto/marketing.dto';
import {
  MARKETING_JOURNEY_STATUS,
} from '@flowreach/shared';

@Injectable()
export class MarketingJourneyService {
  private readonly logger = new Logger(MarketingJourneyService.name);
  private readonly MAX_JOURNEY_STEPS = 25;

  constructor(
    private readonly prisma: PrismaService,
    private readonly consentService: MarketingConsentService,
  ) {}

  /**
   * Create customer lifecycle marketing journey with structured nodes
   */
  async createJourney(organisationId: string, dto: CreateMarketingJourneyDto) {
    this.validateJourneyGraph(dto.nodes);

    return this.prisma.$transaction(async (tx) => {
      const journey = await tx.marketingJourney.create({
        data: {
          organisationId,
          name: dto.name,
          description: dto.description || null,
          entryTrigger: dto.triggerEvent,
          entryCriteria: {},
          exitCriteria: {},
          status: MARKETING_JOURNEY_STATUS.DRAFT,
        },
      });

      for (let i = 0; i < dto.nodes.length; i++) {
        const node = dto.nodes[i];
        await tx.marketingJourneyNode.create({
          data: {
            journeyId: journey.id,
            nodeType: node.nodeType,
            nodeConfig: {
              label: node.label,
              config: node.config,
              nodeKey: node.nodeKey,
            },
            nextPassNodeId: node.nextNodeKey || null,
            nextFailNodeId: null,
            orderIndex: i,
          },
        });
      }

      this.logger.log(`Created journey ${journey.id} with ${dto.nodes.length} nodes for org ${organisationId}`);
      return journey;
    });
  }

  /**
   * Update journey graph
   */
  async updateJourney(
    organisationId: string,
    journeyId: string,
    dto: UpdateMarketingJourneyDto,
  ) {
    const existing = await this.prisma.marketingJourney.findFirst({
      where: { id: journeyId, organisationId },
    });

    if (!existing) {
      throw new NotFoundException(`Journey ${journeyId} not found`);
    }

    if (existing.status === MARKETING_JOURNEY_STATUS.ACTIVE && dto.nodes) {
      throw new BadRequestException('Cannot modify journey graph while journey is active. Pause it first.');
    }

    if (dto.nodes) {
      this.validateJourneyGraph(dto.nodes);
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.nodes) {
        await tx.marketingJourneyNode.deleteMany({
          where: { journeyId },
        });

        for (let i = 0; i < dto.nodes.length; i++) {
          const node = dto.nodes[i];
          await tx.marketingJourneyNode.create({
            data: {
              journeyId,
              nodeType: node.nodeType,
              nodeConfig: {
                label: node.label,
                config: node.config,
                nodeKey: node.nodeKey,
              },
              nextPassNodeId: node.nextNodeKey || null,
              nextFailNodeId: null,
              orderIndex: i,
            },
          });
        }
      }

      return tx.marketingJourney.update({
        where: { id: journeyId },
        data: {
          ...(dto.name ? { name: dto.name } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.triggerEvent ? { entryTrigger: dto.triggerEvent } : {}),
        },
      });
    });
  }

  /**
   * Activate journey for event-driven execution
   */
  async activateJourney(organisationId: string, journeyId: string) {
    const journey = await this.prisma.marketingJourney.findFirst({
      where: { id: journeyId, organisationId },
      include: { nodes: true },
    });

    if (!journey) {
      throw new NotFoundException(`Journey ${journeyId} not found`);
    }

    if (journey.nodes.length === 0) {
      throw new BadRequestException('Cannot activate journey with no nodes');
    }

    return this.prisma.marketingJourney.update({
      where: { id: journeyId },
      data: { status: MARKETING_JOURNEY_STATUS.ACTIVE },
    });
  }

  /**
   * Pause journey with tenant isolation verification
   */
  async pauseJourney(organisationId: string, journeyId: string) {
    const journey = await this.prisma.marketingJourney.findFirst({
      where: { id: journeyId, organisationId },
    });

    if (!journey) {
      throw new NotFoundException(`Journey ${journeyId} not found in this organisation`);
    }

    return this.prisma.marketingJourney.update({
      where: { id: journeyId },
      data: { status: MARKETING_JOURNEY_STATUS.PAUSED },
    });
  }

  /**
   * Execute journey instance for a recipient lead
   */
  async triggerJourneyExecution(
    organisationId: string,
    dto: ExecuteJourneyDto,
  ) {
    const journey = await this.prisma.marketingJourney.findFirst({
      where: { id: dto.journeyId, organisationId },
      include: { nodes: { orderBy: { orderIndex: 'asc' } } },
    });

    if (!journey) {
      throw new NotFoundException(`Journey ${dto.journeyId} not found`);
    }

    if (journey.status !== MARKETING_JOURNEY_STATUS.ACTIVE) {
      throw new BadRequestException(`Journey is not active (current status: ${journey.status})`);
    }

    const firstNode = journey.nodes[0];
    if (!firstNode) {
      throw new BadRequestException('Journey contains no nodes');
    }

    const execution = await this.prisma.marketingJourneyExecution.create({
      data: {
        journeyId: journey.id,
        leadId: dto.leadId || null,
        customerId: dto.customerId || null,
        currentNodeId: firstNode.id,
        status: 'in_progress',
        history: [
          {
            timestamp: new Date().toISOString(),
            nodeId: firstNode.id,
            action: 'entered_journey',
            status: 'success',
          },
        ],
      },
    });

    await this.advanceExecutionStep(journey.id, execution.id);

    return execution;
  }

  /**
   * Advance execution step through nodes with loop protection
   */
  async advanceExecutionStep(journeyId: string, executionId: string) {
    const execution = await this.prisma.marketingJourneyExecution.findUnique({
      where: { id: executionId },
      include: { journey: { include: { nodes: true } } },
    });

    if (!execution || execution.status !== 'in_progress') {
      return;
    }

    const nodeMap = new Map(execution.journey.nodes.map((n) => [n.id, n]));
    let currentNode = execution.currentNodeId ? nodeMap.get(execution.currentNodeId) : undefined;
    let stepCount = 0;
    const history = (execution.history as any[]) || [];

    while (currentNode && stepCount < this.MAX_JOURNEY_STEPS) {
      stepCount++;

      if (currentNode.nodeType === 'delay') {
        const delayHours = 24;
        const resumeAt = new Date(Date.now() + delayHours * 3600 * 1000);

        history.push({
          timestamp: new Date().toISOString(),
          nodeId: currentNode.id,
          action: 'delayed',
          resumeAt: resumeAt.toISOString(),
        });

        await this.prisma.marketingJourneyExecution.update({
          where: { id: executionId },
          data: {
            currentNodeId: currentNode.nextPassNodeId || currentNode.id,
            status: 'delayed',
            resumeAt,
            history,
          },
        });
        return;
      }

      if (currentNode.nodeType === 'goal' || currentNode.nodeType === 'exit') {
        history.push({
          timestamp: new Date().toISOString(),
          nodeId: currentNode.id,
          action: currentNode.nodeType === 'goal' ? 'goal_achieved' : 'exited',
          status: 'completed',
        });

        await this.prisma.marketingJourneyExecution.update({
          where: { id: executionId },
          data: {
            status: 'completed',
            completedAt: new Date(),
            history,
          },
        });
        return;
      }

      const nextNodeId = currentNode.nextPassNodeId;
      if (!nextNodeId) {
        break;
      }
      currentNode = nodeMap.get(nextNodeId);
    }

    await this.prisma.marketingJourneyExecution.update({
      where: { id: executionId },
      data: {
        status: 'completed',
        completedAt: new Date(),
        history,
      },
    });
  }

  /**
   * List journeys for organisation
   */
  async listJourneys(organisationId: string) {
    return this.prisma.marketingJourney.findMany({
      where: { organisationId },
      include: {
        nodes: { orderBy: { orderIndex: 'asc' } },
        _count: { select: { executions: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private validateJourneyGraph(nodes: JourneyNodeDto[]) {
    if (!nodes || nodes.length === 0) {
      throw new BadRequestException('Journey requires at least one node');
    }

    const nodeKeys = new Set(nodes.map((n) => n.nodeKey));
    if (nodeKeys.size !== nodes.length) {
      throw new BadRequestException('Duplicate nodeKeys found in journey nodes');
    }
  }
}
