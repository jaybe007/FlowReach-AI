// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW CONNECTOR CONTROLLER
// REST APIs for Enterprise Connector Registration, Credential Rotation & Testing
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { EnterpriseWorkflowConnectorService } from '../services/enterprise-workflow-connector.service';
import {
  CreateConnectorDto,
  UpdateConnectorDto,
  RotateConnectorCredentialDto,
} from '../dto/enterprise-workflow-connector.dto';

@ApiTags('enterprise-workflow-connectors')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller(['enterprise-workflows/connectors', 'workflows/enterprise/connectors'])
export class EnterpriseWorkflowConnectorController {
  constructor(private readonly connectorService: EnterpriseWorkflowConnectorService) {}

  @Get('catalog')
  @ApiOperation({ summary: 'List supported third-party and custom enterprise connector catalog' })
  getCatalog() {
    const catalog = this.connectorService.getConnectorCatalog();
    return {
      success: true,
      totalCount: catalog.length,
      data: catalog,
    };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new enterprise connector with AES-256-GCM encrypted credentials' })
  async createConnector(
    @CurrentTenant() tenant: { organisationId: string; userId?: string },
    @Body() dto: CreateConnectorDto,
  ) {
    const connector = await this.connectorService.createConnector(
      tenant.organisationId,
      dto,
      tenant.userId,
    );
    return {
      success: true,
      data: connector,
    };
  }

  @Get()
  @ApiOperation({ summary: 'List all connectors configured for the tenant with masked credentials' })
  async listConnectors(
    @CurrentTenant() tenant: { organisationId: string },
    @Query('type') connectorType?: string,
  ) {
    const connectors = await this.connectorService.listConnectors(
      tenant.organisationId,
      connectorType,
    );
    return {
      success: true,
      totalCount: connectors.length,
      data: connectors,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get connector details by ID (with masked credentials)' })
  async getConnector(
    @CurrentTenant() tenant: { organisationId: string },
    @Param('id') connectorId: string,
  ) {
    const connector = await this.connectorService.getConnector(
      tenant.organisationId,
      connectorId,
    );
    return {
      success: true,
      data: connector,
    };
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update connector display name, baseUrl, or status' })
  async updateConnector(
    @CurrentTenant() tenant: { organisationId: string; userId?: string },
    @Param('id') connectorId: string,
    @Body() dto: UpdateConnectorDto,
  ) {
    const updated = await this.connectorService.updateConnector(
      tenant.organisationId,
      connectorId,
      dto,
      tenant.userId,
    );
    return {
      success: true,
      data: updated,
    };
  }

  @Post(':id/rotate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate credentials for an existing connector with re-encryption' })
  async rotateCredentials(
    @CurrentTenant() tenant: { organisationId: string; userId?: string },
    @Param('id') connectorId: string,
    @Body() dto: RotateConnectorCredentialDto,
  ) {
    const updated = await this.connectorService.rotateCredentials(
      tenant.organisationId,
      connectorId,
      dto,
      tenant.userId,
    );
    return {
      success: true,
      message: 'Connector credentials successfully rotated and re-encrypted',
      data: updated,
    };
  }

  @Post(':id/test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Test connectivity and credentials for a connector' })
  async testConnector(
    @CurrentTenant() tenant: { organisationId: string },
    @Param('id') connectorId: string,
  ) {
    const result = await this.connectorService.testConnector(
      tenant.organisationId,
      connectorId,
    );
    return {
      success: result.success,
      message: result.message,
      latencyMs: result.latencyMs,
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate / revoke a connector' })
  async deleteConnector(
    @CurrentTenant() tenant: { organisationId: string; userId?: string },
    @Param('id') connectorId: string,
  ) {
    await this.connectorService.deactivateConnector(
      tenant.organisationId,
      connectorId,
      tenant.userId,
    );
    return {
      success: true,
      message: `Connector ${connectorId} successfully deactivated`,
    };
  }
}
