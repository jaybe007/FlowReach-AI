import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AgentRegistryService } from '../services/agent-registry.service';
import { AiOrchestratorService } from '../services/ai-orchestrator.service';
import { ExecuteGoalDto, UpdateAgentConfigDto } from '../dto/agent.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('agents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('agents')
export class AgentController {
  constructor(
    private readonly agentRegistry: AgentRegistryService,
    private readonly aiOrchestrator: AiOrchestratorService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all available specialized AI agents' })
  async getAllAgents(@CurrentTenant() tenant: { id: string }) {
    const agents = await this.agentRegistry.getAllAgents(tenant.id);
    return { agents, total: agents.length };
  }

  @Get('analytics/usage')
  @ApiOperation({ summary: 'Get AI token usage and estimated provider costs' })
  async getUsageAnalytics(@CurrentTenant() tenant: { id: string }) {
    const analytics = await this.aiOrchestrator.getUsageAnalytics(tenant.id);
    return analytics;
  }

  @Get('executions')
  @ApiOperation({ summary: 'List recent AI agent task executions' })
  async getRecentExecutions(@CurrentTenant() tenant: { id: string }) {
    const executions = await this.aiOrchestrator.getRecentExecutions(tenant.id);
    return { executions, count: executions.length };
  }

  @Get('executions/:id')
  @ApiOperation({ summary: 'Get details of a specific AI execution run' })
  async getExecution(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    const execution = await this.aiOrchestrator.getExecutionById(tenant.id, id);
    return { execution };
  }

  @Get(':key')
  @ApiOperation({ summary: 'Get details of a specific AI agent by key' })
  async getAgent(
    @CurrentTenant() tenant: { id: string },
    @Param('key') key: string,
  ) {
    const agent = await this.agentRegistry.getAgentByKey(key, tenant.id);
    return { agent };
  }

  @Patch(':key/config')
  @ApiOperation({ summary: 'Update configuration or status of an AI agent' })
  async updateConfig(
    @Param('key') key: string,
    @Body() dto: UpdateAgentConfigDto,
  ) {
    const updated = await this.agentRegistry.updateAgentConfig(key, dto);
    return { message: 'Agent configuration updated', agent: updated };
  }

  @Post('execute')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit a natural-language business objective for AI execution' })
  async executeGoal(
    @CurrentTenant() tenant: { id: string },
    @CurrentUser() user: { id: string },
    @Body() dto: ExecuteGoalDto,
  ) {
    const result = await this.aiOrchestrator.executeGoal(tenant.id, user.id, dto);
    return { message: 'Goal execution processed', execution: result };
  }
}
