import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { WorkflowService } from '../services/workflow.service';
import { WorkflowEngineService } from '../services/workflow-engine.service';
import {
  CreateWorkflowDto,
  UpdateWorkflowDto,
  ExecuteWorkflowDto,
  InstantiateTemplateDto,
} from '../dto/workflow.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('workflows')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('workflows')
export class WorkflowController {
  constructor(
    private readonly workflowService: WorkflowService,
    private readonly workflowEngine: WorkflowEngineService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all automation workflows in active organisation' })
  async getAll(@CurrentTenant() tenant: { id: string }) {
    const workflows = await this.workflowService.getAllWorkflows(tenant.id);
    return { workflows, count: workflows.length };
  }

  @Get('templates')
  @ApiOperation({ summary: 'List ready-to-use prebuilt automation templates' })
  async getTemplates() {
    const templates = await this.workflowService.getTemplates();
    return { templates, count: templates.length };
  }

  @Post('templates/instantiate')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Instantiate a workflow from a prebuilt template' })
  async instantiateTemplate(
    @CurrentTenant() tenant: { id: string },
    @Body() dto: InstantiateTemplateDto,
  ) {
    const workflow = await this.workflowService.instantiateTemplate(
      tenant.id,
      dto.templateKey,
      dto.customName,
    );
    return { message: 'Workflow instantiated from template', workflow };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get workflow details with version history and executions' })
  async getOne(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    const workflow = await this.workflowService.getWorkflowById(tenant.id, id);
    return { workflow };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new automated workflow' })
  async create(
    @CurrentTenant() tenant: { id: string },
    @Body() dto: CreateWorkflowDto,
  ) {
    const workflow = await this.workflowService.createWorkflow(tenant.id, dto);
    return { message: 'Workflow created successfully', workflow };
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update workflow definition and publish new version' })
  async update(
    @CurrentTenant() tenant: { id: string },
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateWorkflowDto,
  ) {
    const updated = await this.workflowService.updateWorkflow(tenant.id, id, dto, user.id);
    return { message: 'Workflow updated and version incremented', workflow: updated };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a workflow' })
  async delete(
    @CurrentTenant() tenant: { id: string },
    @Param('id') id: string,
  ) {
    await this.workflowService.deleteWorkflow(tenant.id, id);
  }

  @Post(':id/execute')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Manually trigger execution of an active workflow' })
  async execute(
    @CurrentTenant() tenant: { id: string },
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: ExecuteWorkflowDto,
  ) {
    const execution = await this.workflowEngine.executeWorkflow(
      tenant.id,
      id,
      dto.payload || {},
      user.id,
    );
    return { message: 'Workflow execution processed', execution };
  }
}
