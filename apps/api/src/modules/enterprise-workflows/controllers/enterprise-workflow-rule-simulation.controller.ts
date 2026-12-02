/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Enterprise Workflow Rule Simulation Controller
 *
 * REST APIs for simulating expressions, rules, decision tables,
 * and executing saved test scenarios.
 */

import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { EnterpriseWorkflowRuleSimulationService } from '../services/enterprise-workflow-rule-simulation.service';
import {
  SimulateExpressionDto,
  SimulateRuleDto,
  CreateTestScenarioDto,
} from '../dto/enterprise-workflow-simulation.dto';

@Controller('api/v1/enterprise-workflows/simulation')
@UseGuards(JwtAuthGuard, TenantGuard)
export class EnterpriseWorkflowRuleSimulationController {
  constructor(private readonly simulationService: EnterpriseWorkflowRuleSimulationService) {}

  @Post('expression')
  public simulateExpression(@Body() dto: SimulateExpressionDto) {
    return this.simulationService.simulateExpression(dto);
  }

  @Post('rules/:id')
  public async simulateRule(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: SimulateRuleDto,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.simulationService.simulateRule(organisationId, id, dto.context, dto.version);
  }

  @Post('decision-tables/:id')
  public async simulateDecisionTable(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: SimulateRuleDto,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.simulationService.simulateDecisionTable(organisationId, id, dto.context, dto.version);
  }

  @Post('scenarios')
  public async saveTestScenario(@Request() req: any, @Body() dto: CreateTestScenarioDto) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.simulationService.saveTestScenario(organisationId, dto);
  }

  @Post('scenarios/:id/run')
  public async runTestScenario(@Request() req: any, @Param('id') id: string) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.simulationService.runTestScenario(organisationId, id);
  }

  @Get('scenarios')
  public async listTestScenarios(
    @Request() req: any,
    @Query('targetType') targetType?: string,
    @Query('targetId') targetId?: string,
  ) {
    const organisationId = req.user?.organisationId || req.organisationId;
    return this.simulationService.listTestScenarios(organisationId, targetType, targetId);
  }
}
