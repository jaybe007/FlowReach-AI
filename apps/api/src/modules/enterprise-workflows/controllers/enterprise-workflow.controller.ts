// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW CONTROLLER
// REST API endpoints for workflow definition, canvas graph, versioning & publishing.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

// Services
import { EnterpriseWorkflowService } from '../services/enterprise-workflow.service';
import { EnterpriseWorkflowGraphService } from '../services/enterprise-workflow-graph.service';
import { EnterpriseWorkflowVersionService } from '../services/enterprise-workflow-version.service';
import { EnterpriseWorkflowPublishingService } from '../services/enterprise-workflow-publishing.service';
import { EnterpriseWorkflowNodeRegistryService } from '../services/enterprise-workflow-node-registry.service';

// DTOs
import {
  CreateEnterpriseWorkflowDto,
  UpdateEnterpriseWorkflowDto,
  QueryEnterpriseWorkflowDto,
} from '../dto/enterprise-workflow.dto';
import {
  SaveEnterpriseWorkflowGraphDto,
  EnterpriseWorkflowNodeDto,
  EnterpriseWorkflowEdgeDto,
  UpdateEnterpriseWorkflowNodeDto,
  UpdateEnterpriseWorkflowEdgeDto,
} from '../dto/enterprise-workflow-graph.dto';
import {
  CreateDraftVersionDto,
  PublishVersionDto,
  CompareVersionsQueryDto,
} from '../dto/enterprise-workflow-version.dto';

@ApiTags('enterprise-workflows')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller(['enterprise-workflows', 'workflows/enterprise'])
export class EnterpriseWorkflowController {
  constructor(
    private readonly workflowService: EnterpriseWorkflowService,
    private readonly graphService: EnterpriseWorkflowGraphService,
    private readonly versionService: EnterpriseWorkflowVersionService,
    private readonly publishingService: EnterpriseWorkflowPublishingService,
    private readonly nodeRegistry: EnterpriseWorkflowNodeRegistryService,
  ) {}

  // ============================================================================
  // 1. CANONICAL NODE TYPE REGISTRY (Declared first to avoid :id collisions)
  // ============================================================================

  @Get('node-types')
  @ApiOperation({ summary: 'List metadata for all 14 canonical workflow node archetypes' })
  async getNodeTypes() {
    return this.nodeRegistry.getAllNodeTypes();
  }

  @Get('node-types/:type')
  @ApiOperation({ summary: 'Get visual builder specification and schema for specific node archetype' })
  async getNodeTypeDetails(@Param('type') type: string) {
    return this.nodeRegistry.getNodeType(type);
  }

  // ============================================================================
  // 2. WORKFLOW STATISTICS & LISTING
  // ============================================================================

  @Get('stats')
  @ApiOperation({ summary: 'Get enterprise workflow high-level metrics and distribution' })
  async getWorkflowStats(@CurrentTenant() organisationId: string) {
    return this.workflowService.getStats(organisationId);
  }

  @Get()
  @ApiOperation({ summary: 'List and search enterprise workflows with pagination and filters' })
  async listWorkflows(
    @CurrentTenant() organisationId: string,
    @Query() query: QueryEnterpriseWorkflowDto,
  ) {
    return this.workflowService.findAll(organisationId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create new enterprise workflow definition with initial draft' })
  async createWorkflow(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateEnterpriseWorkflowDto,
  ) {
    return this.workflowService.create(organisationId, userId, dto);
  }

  // ============================================================================
  // 3. WORKFLOW CRUD & LIFECYCLE
  // ============================================================================

  @Get(':id')
  @ApiOperation({ summary: 'Get workflow details with version history and telemetry counts' })
  async getWorkflow(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
  ) {
    return this.workflowService.findById(organisationId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update workflow metadata (name, description, tags, status)' })
  async updateWorkflow(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateEnterpriseWorkflowDto,
  ) {
    return this.workflowService.update(organisationId, id, userId, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Safely delete an unpublished draft workflow' })
  async deleteDraftWorkflow(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.workflowService.deleteDraft(organisationId, id, userId);
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive a workflow to pause operations while preserving audit history' })
  async archiveWorkflow(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.workflowService.archive(organisationId, id, userId);
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore an archived workflow back to operational state' })
  async restoreWorkflow(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.workflowService.restore(organisationId, id, userId);
  }

  // ============================================================================
  // 4. GRAPH MANAGEMENT (Canvas Visual Builder)
  // ============================================================================

  @Get(':id/graph')
  @ApiOperation({ summary: 'Retrieve full visual graph snapshot for canvas rendering' })
  async getGraph(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
    @Query('version') version?: number,
  ) {
    return this.graphService.getGraph(organisationId, id, version ? Number(version) : undefined);
  }

  @Put(':id/graph')
  @ApiOperation({ summary: 'Save complete visual graph snapshot into current draft version' })
  async saveGraph(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: SaveEnterpriseWorkflowGraphDto,
  ) {
    return this.graphService.saveGraph(organisationId, id, userId, dto);
  }

  @Post(':id/nodes')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a single node to current draft version' })
  async addNode(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: EnterpriseWorkflowNodeDto,
  ) {
    return this.graphService.addNode(organisationId, id, userId, dto);
  }

  @Patch(':id/nodes/:nodeId')
  @ApiOperation({ summary: 'Update node position or configuration in draft version' })
  async updateNode(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Param('nodeId') nodeId: string,
    @Body() dto: UpdateEnterpriseWorkflowNodeDto,
  ) {
    return this.graphService.updateNode(organisationId, id, nodeId, userId, dto);
  }

  @Delete(':id/nodes/:nodeId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a node and its connecting edges from draft version' })
  async removeNode(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Param('nodeId') nodeId: string,
  ) {
    return this.graphService.removeNode(organisationId, id, nodeId, userId);
  }

  @Post(':id/edges')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a directed edge between two nodes in draft version' })
  async addEdge(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: EnterpriseWorkflowEdgeDto,
  ) {
    return this.graphService.addEdge(organisationId, id, userId, dto);
  }

  @Patch(':id/edges/:edgeId')
  @ApiOperation({ summary: 'Update edge ports, condition expression, or label in draft version' })
  async updateEdge(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Param('edgeId') edgeId: string,
    @Body() dto: UpdateEnterpriseWorkflowEdgeDto,
  ) {
    return this.graphService.updateEdge(organisationId, id, edgeId, userId, dto);
  }

  @Delete(':id/edges/:edgeId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a directed edge from draft version' })
  async removeEdge(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Param('edgeId') edgeId: string,
  ) {
    return this.graphService.removeEdge(organisationId, id, edgeId, userId);
  }

  // ============================================================================
  // 5. GRAPH VALIDATION
  // ============================================================================

  @Post(':id/validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Run comprehensive graph integrity and Kahn cycle validation' })
  async validateWorkflowGraph(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
    @Query('version') version?: number,
  ) {
    return this.graphService.validateGraph(
      organisationId,
      id,
      version ? Number(version) : undefined,
    );
  }

  // ============================================================================
  // 6. VERSION MANAGEMENT & PUBLISHING
  // ============================================================================

  @Post(':id/versions')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create or branch a new editable draft version' })
  async createDraftVersion(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: CreateDraftVersionDto,
  ) {
    return this.versionService.createOrGetDraftVersion(
      organisationId,
      id,
      userId,
      dto.changeSummary,
    );
  }

  @Get(':id/versions')
  @ApiOperation({ summary: 'List all historical and draft versions with definition hashes' })
  async listVersions(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
  ) {
    return this.versionService.listVersions(organisationId, id);
  }

  @Get(':id/versions/compare')
  @ApiOperation({ summary: 'Compare two versions and return structured node/edge diff' })
  async compareVersions(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
    @Query('v1', ParseIntPipe) v1: number,
    @Query('v2', ParseIntPipe) v2: number,
  ) {
    return this.versionService.compareVersions(organisationId, id, v1, v2);
  }

  @Get(':id/versions/:versionId')
  @ApiOperation({ summary: 'Get specific version details with complete nodes and edges' })
  async getVersion(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
    @Param('versionId', ParseIntPipe) versionId: number,
  ) {
    return this.versionService.getVersion(organisationId, id, versionId);
  }

  @Post(':id/versions/:versionId/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish validated draft version atomically with immutability guarantees' })
  async publishVersion(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Param('versionId', ParseIntPipe) versionId: number,
    @Body() dto: PublishVersionDto,
  ) {
    return this.publishingService.publishVersion(
      organisationId,
      id,
      versionId,
      userId,
      dto,
    );
  }
}
