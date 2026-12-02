// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 13: ENTERPRISE CONTRACTS ADMIN CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PermissionCode } from '@flowreach/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import {
  CountersignActivateContractDto,
  CreateCommercialContractDto,
  CreateProvisioningOrderDto,
  TerminateContractDto,
  UpdateMilestoneStatusDto,
} from '../dto/enterprise-contracts.dto';
import { CommercialContractService } from '../services/commercial-contract.service';
import { EnterpriseProvisioningService } from '../services/enterprise-provisioning.service';

export interface PlatformContractsActor {
  id: string;
  isSuperAdmin?: boolean;
}

@ApiTags('Enterprise Contracts & Provisioning Administration')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('api/v1/admin/contracts')
export class ContractsAdminController {
  constructor(
    private readonly contractService: CommercialContractService,
    private readonly provisioningService: EnterpriseProvisioningService,
  ) {}

  private assertSuperAdmin(user?: PlatformContractsActor): void {
    if (!user || !user.isSuperAdmin) {
      throw new ForbiddenException(
        'Cloud Current platform super-administrator privileges are strictly required for Enterprise Contracts & Provisioning governance.',
      );
    }
  }

  @Get('overview')
  @Permissions(PermissionCode.CONTRACTS_READ)
  @ApiOperation({ summary: 'Get Enterprise Contracts TCV & provisioning KPIs' })
  async getOverview(
    @CurrentUser() user: PlatformContractsActor,
    @Query('currency') currency?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.contractService.getOverview(currency);
  }

  @Get('expiring')
  @Permissions(PermissionCode.CONTRACTS_READ)
  @ApiOperation({ summary: 'List active enterprise contracts nearing termination/renewal' })
  async listExpiring(
    @CurrentUser() user: PlatformContractsActor,
    @Query('days') days?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.contractService.listExpiringContracts(days ? Number(days) : undefined);
  }

  @Get('provisioning-orders')
  @Permissions(PermissionCode.CONTRACTS_READ)
  @ApiOperation({ summary: 'List enterprise provisioning orders across tenants' })
  async listProvisioningOrders(
    @CurrentUser() user: PlatformContractsActor,
    @Query('status') status?: string,
    @Query('organisationId') organisationId?: string,
    @Query('limit') limit?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.provisioningService.listOrders({
      status,
      organisationId,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get()
  @Permissions(PermissionCode.CONTRACTS_READ)
  @ApiOperation({ summary: 'List all enterprise commercial contracts' })
  async listContracts(
    @CurrentUser() user: PlatformContractsActor,
    @Query('status') status?: string,
    @Query('organisationId') organisationId?: string,
    @Query('limit') limit?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.contractService.listContracts({
      status,
      organisationId,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post()
  @Permissions(PermissionCode.CONTRACTS_MANAGE)
  @ApiOperation({ summary: 'Draft a new enterprise commercial contract with optional milestones' })
  async createContract(
    @CurrentUser() user: PlatformContractsActor,
    @Body() dto: CreateCommercialContractDto,
  ) {
    this.assertSuperAdmin(user);
    return this.contractService.createContract(dto, user.id);
  }

  @Post('milestones/:milestoneId/status')
  @Permissions(PermissionCode.CONTRACTS_MANAGE)
  @ApiOperation({ summary: 'Update billing milestone status (INVOICED, PAID, WAIVED)' })
  async updateMilestoneStatus(
    @CurrentUser() user: PlatformContractsActor,
    @Param('milestoneId') milestoneId: string,
    @Body() dto: UpdateMilestoneStatusDto,
  ) {
    this.assertSuperAdmin(user);
    return this.contractService.updateMilestoneStatus(milestoneId, dto);
  }

  @Get(':id')
  @Permissions(PermissionCode.CONTRACTS_READ)
  @ApiOperation({ summary: 'Get detailed contract, milestone & provisioning order record' })
  async getContract(
    @CurrentUser() user: PlatformContractsActor,
    @Param('id') id: string,
  ) {
    this.assertSuperAdmin(user);
    return this.contractService.getContractById(id);
  }

  @Post(':id/countersign')
  @Permissions(PermissionCode.CONTRACTS_ACTIVATE)
  @ApiOperation({ summary: 'Countersign and activate an enterprise contract' })
  async countersign(
    @CurrentUser() user: PlatformContractsActor,
    @Param('id') id: string,
    @Body() dto: CountersignActivateContractDto,
  ) {
    this.assertSuperAdmin(user);
    return this.contractService.countersignAndActivate(id, dto, user.id);
  }

  @Post(':id/terminate')
  @Permissions(PermissionCode.CONTRACTS_MANAGE)
  @ApiOperation({ summary: 'Terminate an enterprise commercial contract with audit reason' })
  async terminate(
    @CurrentUser() user: PlatformContractsActor,
    @Param('id') id: string,
    @Body() dto: TerminateContractDto,
  ) {
    this.assertSuperAdmin(user);
    return this.contractService.terminateContract(id, dto);
  }

  @Post(':id/provision')
  @Permissions(PermissionCode.PROVISIONING_EXECUTE)
  @ApiOperation({ summary: 'Execute automated quota & optional Ed25519 licence provisioning' })
  async provision(
    @CurrentUser() user: PlatformContractsActor,
    @Param('id') id: string,
    @Body() dto: CreateProvisioningOrderDto,
  ) {
    this.assertSuperAdmin(user);
    return this.provisioningService.provisionContract(id, dto, user.id);
  }
}
