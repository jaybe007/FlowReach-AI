/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Enterprise Workflow Decision Table Service
 *
 * Manages decision table metadata, immutable versioning, hit policies,
 * rule conflict analysis, and runtime evaluation.
 */

import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowDecisionTableEngine } from '../rules/decision-table.engine';
import {
  CreateDecisionTableDto,
  UpdateDecisionTableDto,
  PublishDecisionTableDto,
} from '../dto/enterprise-workflow-decision-table.dto';
import {
  RULE_STATUS,
  DECISION_TABLE_HIT_POLICY,
  IDecisionTableEvaluationResult,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowDecisionTableService {
  private readonly logger = new Logger(EnterpriseWorkflowDecisionTableService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tableEngine: EnterpriseWorkflowDecisionTableEngine,
  ) {}

  /**
   * Creates a new decision table with initial draft version.
   */
  public async createTable(
    organisationId: string,
    userId: string,
    dto: CreateDecisionTableDto,
  ) {
    const existing = await this.prisma.enterpriseWorkflowDecisionTable.findUnique({
      where: {
        organisationId_tableKey: {
          organisationId,
          tableKey: dto.tableKey,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        `A decision table with key "${dto.tableKey}" already exists in this organisation`,
      );
    }

    const hitPolicy = dto.hitPolicy || DECISION_TABLE_HIT_POLICY.FIRST;

    // Check for conflicts
    const conflictCheck = this.tableEngine.detectConflicts({
      inputColumns: dto.inputColumns,
      outputColumns: dto.outputColumns,
      rules: dto.rules,
    });

    const table = await this.prisma.$transaction(async (tx) => {
      const newTable = await tx.enterpriseWorkflowDecisionTable.create({
        data: {
          organisationId,
          tableKey: dto.tableKey,
          name: dto.name,
          description: dto.description,
          category: dto.category || 'general',
          hitPolicy,
          status: RULE_STATUS.DRAFT,
          workflowId: dto.workflowId,
          nodeKey: dto.nodeKey,
          isReusable: dto.isReusable !== undefined ? dto.isReusable : true,
          currentVersion: 1,
          createdBy: userId,
          updatedBy: userId,
        },
      });

      const initialVersion = await tx.enterpriseWorkflowDecisionTableVersion.create({
        data: {
          tableId: newTable.id,
          version: 1,
          status: RULE_STATUS.DRAFT,
          hitPolicy,
          inputColumns: dto.inputColumns as any,
          outputColumns: dto.outputColumns as any,
          rules: dto.rules as any,
          defaultOutput: (dto.defaultOutput as any) || {},
          changeLog: 'Initial draft version created',
        },
      });

      await tx.enterpriseWorkflowAuditLog.create({
        data: {
          organisationId,
          workflowId: dto.workflowId,
          actorUserId: userId,
          actorType: 'user',
          action: 'decision_table.created',
          details: {
            tableId: newTable.id,
            tableKey: newTable.tableKey,
            version: 1,
            hitPolicy,
            conflictCount: conflictCheck.conflicts.length,
          },
        },
      });

      return { ...newTable, versions: [initialVersion] };
    });

    this.logger.log(`Created decision table ${table.tableKey} (ID: ${table.id})`);
    return table;
  }

  /**
   * Retrieves decision table by ID.
   */
  public async getTableById(organisationId: string, tableId: string) {
    const table = await this.prisma.enterpriseWorkflowDecisionTable.findFirst({
      where: { id: tableId, organisationId },
      include: {
        versions: {
          orderBy: { version: 'desc' },
        },
      },
    });

    if (!table) {
      throw new NotFoundException(`Decision table with ID "${tableId}" not found`);
    }

    return table;
  }

  /**
   * Retrieves decision table by tableKey.
   */
  public async getTableByKey(organisationId: string, tableKey: string) {
    const table = await this.prisma.enterpriseWorkflowDecisionTable.findUnique({
      where: {
        organisationId_tableKey: {
          organisationId,
          tableKey,
        },
      },
      include: {
        versions: {
          orderBy: { version: 'desc' },
        },
      },
    });

    if (!table) {
      throw new NotFoundException(`Decision table with key "${tableKey}" not found`);
    }

    return table;
  }

  /**
   * Lists decision tables.
   */
  public async listTables(
    organisationId: string,
    filters?: {
      category?: string;
      status?: string;
      workflowId?: string;
    },
  ) {
    const where: any = { organisationId };
    if (filters?.category) where.category = filters.category;
    if (filters?.status) where.status = filters.status;
    if (filters?.workflowId) where.workflowId = filters.workflowId;

    return this.prisma.enterpriseWorkflowDecisionTable.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        versions: {
          where: { status: RULE_STATUS.PUBLISHED },
          take: 1,
          orderBy: { version: 'desc' },
        },
      },
    });
  }

  /**
   * Updates decision table.
   */
  public async updateTable(
    organisationId: string,
    tableId: string,
    userId: string,
    dto: UpdateDecisionTableDto,
  ) {
    const table = await this.getTableById(organisationId, tableId);
    const latestVersion = table.versions[0];

    const modifiesStructure =
      dto.inputColumns !== undefined ||
      dto.outputColumns !== undefined ||
      dto.rules !== undefined ||
      dto.defaultOutput !== undefined ||
      dto.hitPolicy !== undefined;

    const needsNewVersion = latestVersion.status === RULE_STATUS.PUBLISHED && modifiesStructure;

    let nextVersionNum = table.currentVersion;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (needsNewVersion) {
        nextVersionNum = table.currentVersion + 1;
        await tx.enterpriseWorkflowDecisionTableVersion.create({
          data: {
            tableId: table.id,
            version: nextVersionNum,
            status: RULE_STATUS.DRAFT,
            hitPolicy: dto.hitPolicy || latestVersion.hitPolicy,
            inputColumns: (dto.inputColumns as any) || latestVersion.inputColumns,
            outputColumns: (dto.outputColumns as any) || latestVersion.outputColumns,
            rules: (dto.rules as any) || latestVersion.rules,
            defaultOutput: (dto.defaultOutput as any) || latestVersion.defaultOutput,
            changeLog: 'Draft version created from update',
          },
        });
      } else if (latestVersion.status === RULE_STATUS.DRAFT && modifiesStructure) {
        await tx.enterpriseWorkflowDecisionTableVersion.update({
          where: { id: latestVersion.id },
          data: {
            hitPolicy: dto.hitPolicy || latestVersion.hitPolicy,
            inputColumns: dto.inputColumns !== undefined ? (dto.inputColumns as any) : latestVersion.inputColumns,
            outputColumns: dto.outputColumns !== undefined ? (dto.outputColumns as any) : latestVersion.outputColumns,
            rules: dto.rules !== undefined ? (dto.rules as any) : latestVersion.rules,
            defaultOutput: dto.defaultOutput !== undefined ? (dto.defaultOutput as any) : latestVersion.defaultOutput,
          },
        });
      }

      return tx.enterpriseWorkflowDecisionTable.update({
        where: { id: table.id },
        data: {
          name: dto.name !== undefined ? dto.name : table.name,
          description: dto.description !== undefined ? dto.description : table.description,
          category: dto.category !== undefined ? dto.category : table.category,
          hitPolicy: dto.hitPolicy !== undefined ? dto.hitPolicy : table.hitPolicy,
          workflowId: dto.workflowId !== undefined ? dto.workflowId : table.workflowId,
          nodeKey: dto.nodeKey !== undefined ? dto.nodeKey : table.nodeKey,
          isReusable: dto.isReusable !== undefined ? dto.isReusable : table.isReusable,
          currentVersion: nextVersionNum,
          updatedBy: userId,
        },
        include: {
          versions: {
            orderBy: { version: 'desc' },
          },
        },
      });
    });

    return updated;
  }

  /**
   * Publishes the draft version of a decision table.
   */
  public async publishTable(
    organisationId: string,
    tableId: string,
    userId: string,
    dto: PublishDecisionTableDto,
  ) {
    const table = await this.getTableById(organisationId, tableId);
    const draftVersion = table.versions.find((v) => v.status === RULE_STATUS.DRAFT);

    if (!draftVersion) {
      throw new BadRequestException(
        `No draft version available to publish for decision table "${table.tableKey}"`,
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.enterpriseWorkflowDecisionTableVersion.update({
        where: { id: draftVersion.id },
        data: {
          status: RULE_STATUS.PUBLISHED,
          publishedAt: new Date(),
          publishedBy: userId,
          changeLog: dto.changeLog || draftVersion.changeLog,
        },
      });

      return tx.enterpriseWorkflowDecisionTable.update({
        where: { id: table.id },
        data: {
          status: RULE_STATUS.PUBLISHED,
          currentVersion: draftVersion.version,
          updatedBy: userId,
        },
        include: {
          versions: {
            orderBy: { version: 'desc' },
          },
        },
      });
    });

    this.logger.log(`Published decision table ${table.tableKey} version ${draftVersion.version}`);
    return updated;
  }

  /**
   * Evaluates a decision table against an execution context.
   */
  public async evaluateTable(
    organisationId: string,
    tableIdOrKey: string,
    context: Record<string, any>,
    specificVersion?: number,
  ): Promise<IDecisionTableEvaluationResult> {
    const table = await this.prisma.enterpriseWorkflowDecisionTable.findFirst({
      where: {
        organisationId,
        OR: [{ id: tableIdOrKey }, { tableKey: tableIdOrKey }],
      },
      include: {
        versions: true,
      },
    });

    if (!table) {
      throw new NotFoundException(
        `Decision table "${tableIdOrKey}" not found in organisation "${organisationId}"`,
      );
    }

    // Select target version
    let targetVer = table.versions.find((v) =>
      specificVersion ? v.version === specificVersion : v.version === table.currentVersion,
    );

    if (!targetVer) {
      targetVer = table.versions
        .filter((v) => v.status === RULE_STATUS.PUBLISHED)
        .sort((a, b) => b.version - a.version)[0];
    }

    if (!targetVer) {
      targetVer = table.versions[0];
    }

    const tableDef = {
      id: table.id,
      tableKey: table.tableKey,
      name: table.name,
      hitPolicy: targetVer.hitPolicy,
      inputColumns: (targetVer.inputColumns as any) || [],
      outputColumns: (targetVer.outputColumns as any) || [],
      rules: (targetVer.rules as any) || [],
      defaultOutput: (targetVer.defaultOutput as any) || {},
    };

    return this.tableEngine.evaluate(tableDef, context, targetVer.version);
  }

  /**
   * Runs conflict detection on a decision table.
   */
  public async detectConflicts(
    organisationId: string,
    tableId: string,
    version?: number,
  ) {
    const table = await this.getTableById(organisationId, tableId);
    const targetVer = version
      ? table.versions.find((v) => v.version === version)
      : table.versions[0];

    if (!targetVer) {
      throw new NotFoundException('Specified decision table version not found');
    }

    return this.tableEngine.detectConflicts({
      inputColumns: targetVer.inputColumns as any,
      outputColumns: targetVer.outputColumns as any,
      rules: targetVer.rules as any,
    });
  }
}
