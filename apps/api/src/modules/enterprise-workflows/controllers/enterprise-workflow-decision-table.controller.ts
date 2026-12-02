/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Enterprise Workflow Decision Table Controller
 *
 * REST endpoints for decision table management, evaluation, and conflict analysis.
 */

import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { EnterpriseWorkflowDecisionTableService } from '../services/enterprise-workflow-decision-table.service';
import {
  CreateDecisionTableDto,
  UpdateDecisionTableDto,
  PublishDecisionTableDto,
  EvaluateDecisionTableDto,
} from '../dto/enterprise-workflow-decision-table.dto';

@Controller('api/v1/enterprise-workflows/decision-tables')
@UseGuards(JwtAuthGuard, TenantGuard)
export class EnterpriseWorkflowDecisionTableController {
  constructor(private readonly tableService: EnterpriseWorkflowDecisionTableService) {}

  @Post()
  public async createTable(@Request() req: any, @Body() dto: CreateDecisionTableDto) {
    const organisationId = req.user?.organisationId || req.organisationId;
    const userId = req.user?.id || 'system';
    return this.tableService.createTable(organisationId, userId, dto);
  }

  @Get()
  public async listTables(
    @Request() req: any,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('workflowId') workflowId?: string,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.tableService.listTables(organisationId, {
      category,
      status,
      workflowId,
    });
  }

  @Get(':id')
  public async getTableById(@Request() req: any, @Param('id') id: string) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.tableService.getTableById(organisationId, id);
  }

  @Get('by-key/:tableKey')
  public async getTableByKey(@Request() req: any, @Param('tableKey') tableKey: string) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.tableService.getTableByKey(organisationId, tableKey);
  }

  @Put(':id')
  public async updateTable(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateDecisionTableDto,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    const userId = req.user?.id || 'system';
    return this.tableService.updateTable(organisationId, id, userId, dto);
  }

  @Post(':id/publish')
  public async publishTable(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: PublishDecisionTableDto,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    const userId = req.user?.id || 'system';
    return this.tableService.publishTable(organisationId, id, userId, dto);
  }

  @Post(':id/evaluate')
  public async evaluateTable(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: EvaluateDecisionTableDto,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.tableService.evaluateTable(organisationId, id, dto.context, dto.version);
  }

  @Get(':id/conflicts')
  public async detectConflicts(
    @Request() req: any,
    @Param('id') id: string,
    @Query('version') version?: string,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.tableService.detectConflicts(
      organisationId,
      id,
      version ? parseInt(version, 10) : undefined,
    );
  }
}
