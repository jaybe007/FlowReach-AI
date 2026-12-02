/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Enterprise Workflow Rule Management Controller
 *
 * REST APIs for business rules, version lifecycle, rollbacks, and evaluations.
 */

import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { EnterpriseWorkflowRuleService } from '../services/enterprise-workflow-rule.service';
import {
  CreateRuleDto,
  UpdateRuleDto,
  PublishRuleDto,
  RollbackRuleDto,
  EvaluateRuleDto,
} from '../dto/enterprise-workflow-rule.dto';

@Controller('api/v1/enterprise-workflows/rules')
@UseGuards(JwtAuthGuard, TenantGuard)
export class EnterpriseWorkflowRuleController {
  constructor(private readonly ruleService: EnterpriseWorkflowRuleService) {}

  @Post()
  public async createRule(@Request() req: any, @Body() dto: CreateRuleDto) {
    const organisationId = req.user?.organisationId || req.organisationId;
    const userId = req.user?.id || 'system';
    return this.ruleService.createRule(organisationId, userId, dto);
  }

  @Get()
  public async listRules(
    @Request() req: any,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('workflowId') workflowId?: string,
    @Query('ruleGroup') ruleGroup?: string,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.ruleService.listRules(organisationId, {
      category,
      status,
      workflowId,
      ruleGroup,
    });
  }

  @Get(':id')
  public async getRuleById(@Request() req: any, @Param('id') id: string) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.ruleService.getRuleById(organisationId, id);
  }

  @Get('by-key/:ruleKey')
  public async getRuleByKey(@Request() req: any, @Param('ruleKey') ruleKey: string) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.ruleService.getRuleByKey(organisationId, ruleKey);
  }

  @Put(':id')
  public async updateRule(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateRuleDto,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    const userId = req.user?.id || 'system';
    return this.ruleService.updateRule(organisationId, id, userId, dto);
  }

  @Post(':id/publish')
  public async publishRule(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: PublishRuleDto,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    const userId = req.user?.id || 'system';
    return this.ruleService.publishRule(organisationId, id, userId, dto);
  }

  @Post(':id/rollback')
  public async rollbackRule(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: RollbackRuleDto,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    const userId = req.user?.id || 'system';
    return this.ruleService.rollbackRule(organisationId, id, userId, dto);
  }

  @Patch(':id/status')
  public async setRuleStatus(
    @Request() req: any,
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    const userId = req.user?.id || 'system';
    return this.ruleService.setRuleStatus(organisationId, id, userId, status);
  }

  @Post(':id/evaluate')
  public async evaluateRule(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: EvaluateRuleDto,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.ruleService.evaluateRule(
      organisationId,
      id,
      dto.context,
      dto.version,
    );
  }

  @Get(':id/compare')
  public async compareVersions(
    @Request() req: any,
    @Param('id') id: string,
    @Query('v1') v1: string,
    @Query('v2') v2: string,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.ruleService.compareVersions(
      organisationId,
      id,
      parseInt(v1, 10),
      parseInt(v2, 10),
    );
  }
}
