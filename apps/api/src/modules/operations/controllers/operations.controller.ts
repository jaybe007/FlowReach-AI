import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { HealthMonitorService } from '../services/health-monitor.service';
import { DeploymentManagerService } from '../services/deployment-manager.service';
import { AlertIncidentService } from '../services/alert-incident.service';
import { BackupRecoveryService } from '../services/backup-recovery.service';
import { CostResourceService } from '../services/cost-resource.service';
import {
  CreateReleaseDto,
  TriggerDeploymentDto,
  RollbackDeploymentDto,
  CreateIncidentDto,
  UpdateIncidentDto,
  RecordRestoreTestDto,
} from '../dto/operations.dto';

@ApiTags('Platform Operations & DevOps')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('operations')
export class OperationsController {
  constructor(
    private readonly healthMonitor: HealthMonitorService,
    private readonly deploymentManager: DeploymentManagerService,
    private readonly alertIncident: AlertIncidentService,
    private readonly backupRecovery: BackupRecoveryService,
    private readonly costResource: CostResourceService,
  ) {}

  @Get('health-summary')
  @ApiOperation({ summary: 'Real-time diagnostic health summary of all platform components' })
  async getHealthSummary() {
    return this.healthMonitor.getSystemHealthSummary();
  }

  @Get('environments')
  @ApiOperation({ summary: 'List deployment environments (Production, Staging, Dev)' })
  async listEnvironments() {
    return this.deploymentManager.listEnvironments();
  }

  @Get('releases')
  @ApiOperation({ summary: 'List all application releases and approval statuses' })
  async listReleases() {
    return this.deploymentManager.listReleases();
  }

  @Post('releases')
  @ApiOperation({ summary: 'Create a new release draft' })
  async createRelease(@Body() dto: CreateReleaseDto) {
    return this.deploymentManager.createRelease(dto);
  }

  @Post('releases/:id/approve')
  @ApiOperation({ summary: 'Approve a release for production deployment' })
  async approveRelease(@Param('id') id: string, @Req() req: any) {
    const userEmail = req.user?.email || 'AuthorizedAdmin';
    return this.deploymentManager.approveRelease(id, userEmail);
  }

  @Get('deployments')
  @ApiOperation({ summary: 'List deployment history with health check results' })
  async listDeployments(@Query('environment') env?: string) {
    return this.deploymentManager.listDeployments(env);
  }

  @Post('deployments/trigger')
  @ApiOperation({ summary: 'Trigger an automated rolling deployment' })
  async triggerDeployment(@Body() dto: TriggerDeploymentDto, @Req() req: any) {
    const userEmail = req.user?.email || 'AuthorizedAdmin';
    return this.deploymentManager.triggerDeployment(userEmail, dto);
  }

  @Post('deployments/rollback')
  @ApiOperation({ summary: 'Rollback an environment to a previous healthy release' })
  async rollbackDeployment(@Body() dto: RollbackDeploymentDto, @Req() req: any) {
    const userEmail = req.user?.email || 'AuthorizedAdmin';
    return this.deploymentManager.rollbackDeployment(userEmail, dto);
  }

  @Get('alerts')
  @ApiOperation({ summary: 'List active and resolved operational alerts' })
  async listAlerts(@Query('status') status?: string) {
    return this.alertIncident.listAlerts(status);
  }

  @Post('alerts/:id/acknowledge')
  @ApiOperation({ summary: 'Acknowledge an operational alert' })
  async acknowledgeAlert(@Param('id') id: string, @Req() req: any) {
    const userEmail = req.user?.email || 'OnCallEngineer';
    return this.alertIncident.acknowledgeAlert(id, userEmail);
  }

  @Post('alerts/:id/resolve')
  @ApiOperation({ summary: 'Resolve an operational alert' })
  async resolveAlert(@Param('id') id: string) {
    return this.alertIncident.resolveAlert(id);
  }

  @Get('incidents')
  @ApiOperation({ summary: 'List platform incidents and postmortems' })
  async listIncidents(@Query('status') status?: string) {
    return this.alertIncident.listIncidents(status);
  }

  @Post('incidents')
  @ApiOperation({ summary: 'Declare a new platform incident' })
  async createIncident(@Body() dto: CreateIncidentDto) {
    return this.alertIncident.createIncident(dto);
  }

  @Patch('incidents/:id')
  @ApiOperation({ summary: 'Update incident lifecycle status and root-cause notes' })
  async updateIncident(@Param('id') id: string, @Body() dto: UpdateIncidentDto) {
    return this.alertIncident.updateIncident(id, dto);
  }

  @Get('backups')
  @ApiOperation({ summary: 'List automated backups and restoration drill tests' })
  async listBackups() {
    return this.backupRecovery.listBackups();
  }

  @Post('backups/:id/test-restore')
  @ApiOperation({ summary: 'Record an automated or manual backup restoration drill test' })
  async recordRestoreTest(
    @Param('id') id: string,
    @Body() dto: RecordRestoreTestDto,
  ) {
    return this.backupRecovery.recordRestoreTest(id, dto.isSuccess, dto.notes);
  }

  @Get('resources')
  @ApiOperation({ summary: 'List provisioned AWS infrastructure resources and cost overview' })
  async listResources() {
    return this.costResource.listResources();
  }
}
