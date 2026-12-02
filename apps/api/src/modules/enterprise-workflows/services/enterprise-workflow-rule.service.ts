/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Enterprise Workflow Rule Management Service (BRMS)
 *
 * Implements business rule lifecycle, AST compilation, immutable versioning,
 * rule prioritization, evaluation runtime, rollback, and cache invalidation.
 */

import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowAstExpressionService } from '../rules/ast-expression.service';
import {
  CreateRuleDto,
  UpdateRuleDto,
  PublishRuleDto,
  RollbackRuleDto,
} from '../dto/enterprise-workflow-rule.dto';
import {
  RULE_STATUS,
  CONDITION_TYPE,
  IRuleEvaluationResult,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowRuleService {
  private readonly logger = new Logger(EnterpriseWorkflowRuleService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly astService: EnterpriseWorkflowAstExpressionService,
  ) {}

  /**
   * Creates a new business rule with initial draft version.
   */
  public async createRule(
    organisationId: string,
    userId: string,
    dto: CreateRuleDto,
  ) {
    // 1. Verify uniqueness of ruleKey within organization
    const existing = await this.prisma.enterpriseWorkflowRule.findUnique({
      where: {
        organisationId_ruleKey: {
          organisationId,
          ruleKey: dto.ruleKey,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        `A business rule with key "${dto.ruleKey}" already exists in this organisation`,
      );
    }

    // 2. Compile and validate expression
    const { ast, profiling } = this.astService.compile(dto.expression);

    // 3. Persist rule and initial version in transaction
    const rule = await this.prisma.$transaction(async (tx) => {
      const newRule = await tx.enterpriseWorkflowRule.create({
        data: {
          organisationId,
          ruleKey: dto.ruleKey,
          name: dto.name,
          description: dto.description,
          category: dto.category || 'general',
          priority: dto.priority ?? 100,
          status: RULE_STATUS.DRAFT,
          workflowId: dto.workflowId,
          nodeKey: dto.nodeKey,
          isReusable: dto.isReusable !== undefined ? dto.isReusable : true,
          ruleGroup: dto.ruleGroup,
          currentVersion: 1,
          createdBy: userId,
          updatedBy: userId,
        },
      });

      const initialVersion = await tx.enterpriseWorkflowRuleVersion.create({
        data: {
          ruleId: newRule.id,
          version: 1,
          status: RULE_STATUS.DRAFT,
          expression: dto.expression,
          ast: ast as any,
          actionConfig: (dto.actionConfig as any) || {},
          conditionType: dto.conditionType || CONDITION_TYPE.EXPRESSION,
          decisionTree: (dto.decisionTree as any) || null,
          changeLog: 'Initial draft version created',
        },
      });

      // Audit log
      await tx.enterpriseWorkflowAuditLog.create({
        data: {
          organisationId,
          workflowId: dto.workflowId,
          actorUserId: userId,
          actorType: 'user',
          action: 'rule.created',
          details: {
            ruleId: newRule.id,
            ruleKey: newRule.ruleKey,
            version: 1,
            profiling: { ...profiling },
          },
        },
      });

      return { ...newRule, versions: [initialVersion] };
    });

    this.logger.log(`Created rule ${rule.ruleKey} (ID: ${rule.id}) for org ${organisationId}`);
    return rule;
  }

  /**
   * Retrieves rule by ID with versions scoped to organization.
   */
  public async getRuleById(organisationId: string, ruleId: string) {
    const rule = await this.prisma.enterpriseWorkflowRule.findFirst({
      where: { id: ruleId, organisationId },
      include: {
        versions: {
          orderBy: { version: 'desc' },
        },
      },
    });

    if (!rule) {
      throw new NotFoundException(`Business rule with ID "${ruleId}" not found`);
    }

    return rule;
  }

  /**
   * Retrieves rule by ruleKey scoped to organization.
   */
  public async getRuleByKey(organisationId: string, ruleKey: string) {
    const rule = await this.prisma.enterpriseWorkflowRule.findUnique({
      where: {
        organisationId_ruleKey: {
          organisationId,
          ruleKey,
        },
      },
      include: {
        versions: {
          orderBy: { version: 'desc' },
        },
      },
    });

    if (!rule) {
      throw new NotFoundException(`Business rule with key "${ruleKey}" not found`);
    }

    return rule;
  }

  /**
   * Lists rules with optional category, status, or workflow filtering.
   */
  public async listRules(
    organisationId: string,
    filters?: {
      category?: string;
      status?: string;
      workflowId?: string;
      ruleGroup?: string;
    },
  ) {
    const where: any = { organisationId };

    if (filters?.category) where.category = filters.category;
    if (filters?.status) where.status = filters.status;
    if (filters?.workflowId) where.workflowId = filters.workflowId;
    if (filters?.ruleGroup) where.ruleGroup = filters.ruleGroup;

    return this.prisma.enterpriseWorkflowRule.findMany({
      where,
      orderBy: [{ priority: 'desc' }, { updatedAt: 'desc' }],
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
   * Updates rule metadata or creates a new draft version if modifying expression.
   */
  public async updateRule(
    organisationId: string,
    ruleId: string,
    userId: string,
    dto: UpdateRuleDto,
  ) {
    const rule = await this.getRuleById(organisationId, ruleId);

    // Get current version
    const latestVersion = rule.versions[0];
    const needsNewVersion =
      latestVersion.status === RULE_STATUS.PUBLISHED &&
      (dto.expression !== undefined || dto.actionConfig !== undefined || dto.decisionTree !== undefined);

    let nextVersionNum = rule.currentVersion;
    let compiledAst: any = null;

    if (dto.expression) {
      const { ast } = this.astService.compile(dto.expression);
      compiledAst = ast;
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (needsNewVersion) {
        nextVersionNum = rule.currentVersion + 1;
        await tx.enterpriseWorkflowRuleVersion.create({
          data: {
            ruleId: rule.id,
            version: nextVersionNum,
            status: RULE_STATUS.DRAFT,
            expression: dto.expression || latestVersion.expression,
            ast: compiledAst || latestVersion.ast,
            actionConfig: (dto.actionConfig as any) || latestVersion.actionConfig,
            conditionType: dto.conditionType || latestVersion.conditionType,
            decisionTree: (dto.decisionTree as any) || latestVersion.decisionTree,
            changeLog: 'Draft version created from update',
          },
        });
      } else if (
        latestVersion.status === RULE_STATUS.DRAFT &&
        (dto.expression !== undefined || dto.actionConfig !== undefined || dto.decisionTree !== undefined)
      ) {
        // Update existing draft version in place
        await tx.enterpriseWorkflowRuleVersion.update({
          where: { id: latestVersion.id },
          data: {
            expression: dto.expression !== undefined ? dto.expression : latestVersion.expression,
            ast: compiledAst || latestVersion.ast,
            actionConfig: dto.actionConfig !== undefined ? (dto.actionConfig as any) : latestVersion.actionConfig,
            conditionType: dto.conditionType || latestVersion.conditionType,
            decisionTree: dto.decisionTree !== undefined ? (dto.decisionTree as any) : latestVersion.decisionTree,
          },
        });
      }

      // Update parent rule record
      const parent = await tx.enterpriseWorkflowRule.update({
        where: { id: rule.id },
        data: {
          name: dto.name !== undefined ? dto.name : rule.name,
          description: dto.description !== undefined ? dto.description : rule.description,
          category: dto.category !== undefined ? dto.category : rule.category,
          priority: dto.priority !== undefined ? dto.priority : rule.priority,
          workflowId: dto.workflowId !== undefined ? dto.workflowId : rule.workflowId,
          nodeKey: dto.nodeKey !== undefined ? dto.nodeKey : rule.nodeKey,
          isReusable: dto.isReusable !== undefined ? dto.isReusable : rule.isReusable,
          ruleGroup: dto.ruleGroup !== undefined ? dto.ruleGroup : rule.ruleGroup,
          currentVersion: nextVersionNum,
          updatedBy: userId,
        },
        include: {
          versions: {
            orderBy: { version: 'desc' },
          },
        },
      });

      return parent;
    });

    // Invalidate compiled expression cache for this rule
    this.astService.invalidateCache(`rule_${rule.id}`);

    return updated;
  }

  /**
   * Publishes the current draft version making it immutable.
   */
  public async publishRule(
    organisationId: string,
    ruleId: string,
    userId: string,
    dto: PublishRuleDto,
  ) {
    const rule = await this.getRuleById(organisationId, ruleId);
    const draftVersion = rule.versions.find((v) => v.status === RULE_STATUS.DRAFT);

    if (!draftVersion) {
      throw new BadRequestException(`No draft version available to publish for rule "${rule.ruleKey}"`);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      // 1. Mark draft version as PUBLISHED
      await tx.enterpriseWorkflowRuleVersion.update({
        where: { id: draftVersion.id },
        data: {
          status: RULE_STATUS.PUBLISHED,
          publishedAt: new Date(),
          publishedBy: userId,
          changeLog: dto.changeLog || draftVersion.changeLog,
        },
      });

      // 2. Mark parent rule status as PUBLISHED
      const publishedRule = await tx.enterpriseWorkflowRule.update({
        where: { id: rule.id },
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

      // 3. Record audit log
      await tx.enterpriseWorkflowAuditLog.create({
        data: {
          organisationId,
          workflowId: rule.workflowId,
          actorUserId: userId,
          actorType: 'user',
          action: 'rule.published',
          details: {
            ruleId: rule.id,
            ruleKey: rule.ruleKey,
            version: draftVersion.version,
            changeLog: dto.changeLog,
          },
        },
      });

      return publishedRule;
    });

    this.astService.invalidateCache(`rule_${rule.id}`);
    this.logger.log(`Published rule ${rule.ruleKey} version ${draftVersion.version}`);
    return updated;
  }

  /**
   * Rolls back a rule to a previous version by creating a new version with the previous definition.
   */
  public async rollbackRule(
    organisationId: string,
    ruleId: string,
    userId: string,
    dto: RollbackRuleDto,
  ) {
    const rule = await this.getRuleById(organisationId, ruleId);
    const targetVersion = rule.versions.find((v) => v.version === dto.targetVersion);

    if (!targetVersion) {
      throw new NotFoundException(
        `Version ${dto.targetVersion} not found for rule "${rule.ruleKey}"`,
      );
    }

    const nextVersionNum = rule.currentVersion + 1;

    const rolledBack = await this.prisma.$transaction(async (tx) => {
      // Create new version with target version's contents
      await tx.enterpriseWorkflowRuleVersion.create({
        data: {
          ruleId: rule.id,
          version: nextVersionNum,
          status: RULE_STATUS.PUBLISHED,
          expression: targetVersion.expression,
          ast: (targetVersion.ast as any) || {},
          actionConfig: (targetVersion.actionConfig as any) || {},
          conditionType: targetVersion.conditionType,
          decisionTree: (targetVersion.decisionTree as any) || undefined,
          changeLog: `Rolled back to version ${dto.targetVersion}: ${dto.reason || 'Manual rollback'}`,
          publishedAt: new Date(),
          publishedBy: userId,
        },
      });

      const updatedRule = await tx.enterpriseWorkflowRule.update({
        where: { id: rule.id },
        data: {
          currentVersion: nextVersionNum,
          status: RULE_STATUS.PUBLISHED,
          updatedBy: userId,
        },
        include: {
          versions: {
            orderBy: { version: 'desc' },
          },
        },
      });

      await tx.enterpriseWorkflowAuditLog.create({
        data: {
          organisationId,
          workflowId: rule.workflowId,
          actorUserId: userId,
          actorType: 'user',
          action: 'rule.rollback',
          details: {
            ruleId: rule.id,
            targetVersion: dto.targetVersion,
            newVersion: nextVersionNum,
            reason: dto.reason,
          },
        },
      });

      return updatedRule;
    });

    this.astService.invalidateCache(`rule_${rule.id}`);
    this.logger.log(`Rolled back rule ${rule.ruleKey} to v${dto.targetVersion} as new v${nextVersionNum}`);
    return rolledBack;
  }

  /**
   * Activates or disables a rule.
   */
  public async setRuleStatus(
    organisationId: string,
    ruleId: string,
    userId: string,
    status: string,
  ) {
    const rule = await this.getRuleById(organisationId, ruleId);

    const updated = await this.prisma.enterpriseWorkflowRule.update({
      where: { id: rule.id },
      data: { status, updatedBy: userId },
      include: { versions: { orderBy: { version: 'desc' } } },
    });

    await this.prisma.enterpriseWorkflowAuditLog.create({
      data: {
        organisationId,
        workflowId: rule.workflowId,
        actorUserId: userId,
        actorType: 'user',
        action: `rule.status_${status.toLowerCase()}`,
        details: { ruleId: rule.id, ruleKey: rule.ruleKey, status },
      },
    });

    this.astService.invalidateCache(`rule_${rule.id}`);
    return updated;
  }

  /**
   * Evaluates a rule against a context payload.
   */
  public async evaluateRule(
    organisationId: string,
    ruleIdOrKey: string,
    context: Record<string, any>,
    specificVersion?: number,
  ): Promise<IRuleEvaluationResult> {
    const startTime = Date.now();

    // Find rule by ID or Key
    const rule = await this.prisma.enterpriseWorkflowRule.findFirst({
      where: {
        organisationId,
        OR: [{ id: ruleIdOrKey }, { ruleKey: ruleIdOrKey }],
      },
      include: {
        versions: true,
      },
    });

    if (!rule) {
      throw new NotFoundException(`Rule "${ruleIdOrKey}" not found in organisation "${organisationId}"`);
    }

    if (rule.status === RULE_STATUS.DISABLED || rule.status === RULE_STATUS.ARCHIVED) {
      return {
        ruleId: rule.id,
        ruleKey: rule.ruleKey,
        version: rule.currentVersion,
        matched: false,
        durationMs: Date.now() - startTime,
        explanation: `Rule is currently ${rule.status}`,
      };
    }

    // Select target version
    let targetVer = rule.versions.find((v) =>
      specificVersion ? v.version === specificVersion : v.version === rule.currentVersion,
    );

    if (!targetVer) {
      // Fallback to latest published version
      targetVer = rule.versions
        .filter((v) => v.status === RULE_STATUS.PUBLISHED)
        .sort((a, b) => b.version - a.version)[0];
    }

    if (!targetVer) {
      targetVer = rule.versions[0];
    }

    const cacheKey = `rule_${rule.id}_v${targetVer.version}`;
    const evalOutcome = this.astService.evaluate(
      targetVer.expression,
      context,
      cacheKey,
    );

    const matched = Boolean(evalOutcome.result);
    const actionConfig = (targetVer.actionConfig as any) || {};
    const durationMs = Date.now() - startTime;

    return {
      ruleId: rule.id,
      ruleKey: rule.ruleKey,
      version: targetVer.version,
      matched,
      outcome: matched ? actionConfig.outcome : undefined,
      returnValues: matched ? actionConfig.returnValues : undefined,
      branch: matched ? actionConfig.branch : undefined,
      durationMs,
      explanation: matched
        ? `Rule "${rule.name}" condition evaluated to TRUE (${evalOutcome.result})`
        : `Rule "${rule.name}" condition evaluated to FALSE (${evalOutcome.result})`,
    };
  }

  /**
   * Compares two rule versions and returns a structured difference.
   */
  public async compareVersions(
    organisationId: string,
    ruleId: string,
    v1Num: number,
    v2Num: number,
  ) {
    const rule = await this.getRuleById(organisationId, ruleId);
    const v1 = rule.versions.find((v) => v.version === v1Num);
    const v2 = rule.versions.find((v) => v.version === v2Num);

    if (!v1 || !v2) {
      throw new NotFoundException('One or both specified versions do not exist');
    }

    return {
      ruleId: rule.id,
      ruleKey: rule.ruleKey,
      v1: {
        version: v1.version,
        status: v1.status,
        expression: v1.expression,
        actionConfig: v1.actionConfig,
        publishedAt: v1.publishedAt,
      },
      v2: {
        version: v2.version,
        status: v2.status,
        expression: v2.expression,
        actionConfig: v2.actionConfig,
        publishedAt: v2.publishedAt,
      },
      isExpressionIdentical: v1.expression === v2.expression,
      isActionConfigIdentical: JSON.stringify(v1.actionConfig) === JSON.stringify(v2.actionConfig),
    };
  }
}
